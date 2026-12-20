import type { FastifyInstance } from 'fastify'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { MockSmsProvider } from '../providers/sms'
import { TEST_ADMIN_PHONE, authHeader, createTestApp, login, requestOtp, resetTestState } from '../test/helpers'

let app: FastifyInstance

beforeAll(async () => {
  app = await createTestApp()
})

afterAll(async () => {
  await app.close()
})

beforeEach(async () => {
  await resetTestState(app)
})

function wrongCodeFor(code: string): string {
  return code === '000000' ? '111111' : '000000'
}

describe('OTP request', () => {
  it('normalizes phone numbers, sends the code and exposes it in dev mode', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/otp/request',
      payload: { phone: '+98 ۹۱۲ ۱۲۳ ۴۵۶۷' },
    })
    expect(response.statusCode).toBe(200)
    const body = response.json()
    expect(body.ok).toBe(true)
    expect(body.devCode).toMatch(/^\d{6}$/)
    expect(body.expiresInSeconds).toBe(120)
    expect(body.resendAfterSeconds).toBe(60)

    const sms = app.deps.sms as MockSmsProvider
    const entry = sms.outbox.at(-1)
    expect(entry?.phone).toBe('09121234567')
    expect(entry?.code).toBe(body.devCode)
    expect(entry?.text).toContain(body.devCode)
  })

  it('enforces the resend cooldown', async () => {
    await requestOtp(app, '09121230001')
    const second = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/otp/request',
      payload: { phone: '09121230001' },
    })
    expect(second.statusCode).toBe(429)
    const error = second.json().error
    expect(error.code).toBe('otp_cooldown')
    expect(error.details.retryAfterSeconds).toBeGreaterThan(0)
    expect(error.details.retryAfterSeconds).toBeLessThanOrEqual(60)
  })

  it('limits the number of OTP requests per phone in the rate window', async () => {
    const phone = '09121230002'
    const cooldownKey = app.deps.keys.otpCooldown(phone)
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/otp/request',
        payload: { phone },
      })
      expect(response.statusCode).toBe(200)
      await app.deps.redis.del(cooldownKey)
    }

    const limited = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/otp/request',
      payload: { phone },
    })
    expect(limited.statusCode).toBe(429)
    expect(limited.json().error.code).toBe('otp_rate_limited')
    expect(limited.json().error.details.retryAfterSeconds).toBeGreaterThan(0)
  })
})

describe('OTP verification and session', () => {
  it('rejects wrong codes and signs in with the correct code', async () => {
    const phone = '09121230003'
    const { devCode } = await requestOtp(app, phone)
    const code = devCode as string

    const wrong = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/otp/verify',
      payload: { phone, code: wrongCodeFor(code) },
    })
    expect(wrong.statusCode).toBe(400)
    expect(wrong.json().error).toMatchObject({
      code: 'otp_invalid',
      details: { remainingAttempts: 4 },
    })

    const verified = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/otp/verify',
      payload: { phone, code },
    })
    expect(verified.statusCode).toBe(200)
    const body = verified.json()
    expect(body.token).toHaveLength(43)
    expect(new Date(body.expiresAt).getTime()).toBeGreaterThan(Date.now())
    expect(body.user).toMatchObject({
      phone,
      roleId: 'customer',
      permissions: [],
      fullName: null,
      email: null,
    })
    expect(body.user.createdAt).toBeTruthy()
    expect(body.user.lastLoginAt).toBeTruthy()

    const me = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: authHeader(body.token) })
    expect(me.statusCode).toBe(200)
    expect(me.json().user.id).toBe(body.user.id)

    const patched = await app.inject({
      method: 'PATCH',
      url: '/api/v1/auth/me',
      headers: authHeader(body.token),
      payload: { fullName: 'سارا محمدی', email: 'sara@example.com' },
    })
    expect(patched.statusCode).toBe(200)
    expect(patched.json().user).toMatchObject({ fullName: 'سارا محمدی', email: 'sara@example.com' })

    const cleared = await app.inject({
      method: 'PATCH',
      url: '/api/v1/auth/me',
      headers: authHeader(body.token),
      payload: { email: '' },
    })
    expect(cleared.statusCode).toBe(200)
    expect(cleared.json().user.email).toBeNull()

    const logout = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: authHeader(body.token),
    })
    expect(logout.statusCode).toBe(200)
    expect(logout.json()).toEqual({ ok: true })

    const afterLogout = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: authHeader(body.token) })
    expect(afterLogout.statusCode).toBe(401)
    expect(afterLogout.json().error.code).toBe('unauthorized')
  })

  it('locks the code after the maximum number of wrong attempts', async () => {
    const phone = '09121230004'
    const { devCode } = await requestOtp(app, phone)
    const code = devCode as string
    const wrongCode = wrongCodeFor(code)

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/otp/verify',
        payload: { phone, code: wrongCode },
      })
      expect(response.statusCode).toBe(400)
      expect(response.json().error.details.remainingAttempts).toBe(5 - attempt)
    }

    const fifth = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/otp/verify',
      payload: { phone, code: wrongCode },
    })
    expect(fifth.statusCode).toBe(429)
    expect(fifth.json().error.code).toBe('otp_too_many_attempts')

    const afterLock = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/otp/verify',
      payload: { phone, code },
    })
    expect(afterLock.statusCode).toBe(400)
    expect(afterLock.json().error.code).toBe('otp_expired')
  })

  it('rejects verification without a requested code', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/otp/verify',
      payload: { phone: '09121230005', code: '123456' },
    })
    expect(response.statusCode).toBe(400)
    expect(response.json().error.code).toBe('otp_expired')
  })

  it('rejects protected routes without a valid token', async () => {
    const missing = await app.inject({ method: 'GET', url: '/api/v1/auth/me' })
    expect(missing.statusCode).toBe(401)
    expect(missing.json().error.code).toBe('unauthorized')

    const invalid = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: authHeader('not-a-real-token'),
    })
    expect(invalid.statusCode).toBe(401)
  })

  it('signs in the seeded admin with full permissions', async () => {
    const admin = await login(app, TEST_ADMIN_PHONE)
    expect(admin.user.roleId).toBe('super-admin')
    expect(admin.user.permissions).toEqual(expect.arrayContaining(['orders', 'customers', 'settings', 'roles']))
  })
})
