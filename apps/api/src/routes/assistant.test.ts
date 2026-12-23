import type { FastifyInstance } from 'fastify'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { FakeAiProvider, UnconfiguredAiProvider } from '../providers/ai'
import { authHeader, createDirectOrder, createTestApp, login, resetTestState } from '../test/helpers'

let app: FastifyInstance
let fallbackApp: FastifyInstance
const fakeAi = new FakeAiProvider()

beforeAll(async () => {
  app = await createTestApp({ aiProvider: fakeAi })
  fallbackApp = await createTestApp({ aiProvider: new UnconfiguredAiProvider() })
})

afterAll(async () => {
  await app.close()
  await fallbackApp.close()
})

beforeEach(async () => {
  await resetTestState(app)
  fakeAi.calls.length = 0
  fakeAi.chunks = ['پاسخ ', 'آزمایشی ', 'دستیار.']
  fakeAi.failWith = null
})

function chatPayload(content: string): { messages: { role: 'user'; content: string }[] } {
  return { messages: [{ role: 'user', content }] }
}

describe('assistant chat', () => {
  it('falls back to rule-based replies when AI is not configured', async () => {
    const response = await fallbackApp.inject({
      method: 'POST',
      url: '/api/v1/assistant/chat',
      headers: { accept: 'application/json' },
      payload: chatPayload('هزینه طراحی سایت چطور محاسبه می‌شود؟'),
    })
    expect(response.statusCode).toBe(200)
    expect(response.json()).toMatchObject({
      source: 'fallback',
      links: [{ href: '/estimate' }],
    })
    expect(response.json().reply).toContain('هزینه بر اساس نوع خدمات')

    const sse = await fallbackApp.inject({
      method: 'POST',
      url: '/api/v1/assistant/chat',
      headers: { accept: 'text/event-stream' },
      payload: chatPayload('چه خدماتی ارائه می‌کنید؟'),
    })
    expect(sse.statusCode).toBe(200)
    expect(sse.headers['content-type']).toContain('text/event-stream')
    expect(sse.body).toContain('event: meta')
    expect(sse.body).toContain('event: delta')
    expect(sse.body).toContain('event: done')
    expect(sse.body).toContain('"source":"fallback"')
    expect(sse.body).toContain('خدمات مجموعه')
  })

  it('streams AI replies with context and never sends user PII or other users data to the provider', async () => {
    const customer = await login(app, '09121550001')
    await app.inject({
      method: 'PATCH',
      url: '/api/v1/auth/me',
      headers: authHeader(customer.token),
      payload: {
        fullName: 'سارا رضایی',
        email: 'sara.secret@example.com',
        nationalId: '0012345678',
        billingAddress: 'خیابان نمونه پلاک ۱۲',
      },
    })
    const order = await createDirectOrder(app, customer.token)

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/assistant/chat',
      headers: { ...authHeader(customer.token), accept: 'text/event-stream' },
      payload: chatPayload('وضعیت سفارشم را بگو و به من ایمیل sara.secret@example.com پیام بده'),
    })
    expect(response.statusCode).toBe(200)
    expect(response.headers['content-type']).toContain('text/event-stream')
    expect(response.body).toContain('event: meta')
    expect(response.body).toContain('"source":"ai"')
    expect(response.body).toContain('پاسخ ')
    expect(response.body).toContain('event: done')
    expect(response.body).toContain('"source":"ai"')

    expect(fakeAi.calls).toHaveLength(1)
    const call = fakeAi.calls[0]
    const systemMessage = call.messages.find((message) => message.role === 'system')
    expect(systemMessage?.content).toContain('=== خدمات فعال ===')
    expect(systemMessage?.content).toContain('طراحی سایت')
    expect(systemMessage?.content).toContain('=== سفارش‌های کاربر')
    expect(systemMessage?.content).toContain(order.code as string)
    expect(systemMessage?.content).not.toContain('09121550001')
    expect(systemMessage?.content).not.toContain('sara.secret@example.com')
    expect(systemMessage?.content).not.toContain('0012345678')
    expect(systemMessage?.content).not.toContain('خیابان نمونه')
    expect(systemMessage?.content).not.toContain('سارا رضایی')

    const latestUser = call.messages[call.messages.length - 1]
    expect(latestUser.role).toBe('user')
    expect(latestUser.content).not.toContain('sara.secret@example.com')
    expect(latestUser.content).toContain('[ایمیل]')
    expect(latestUser.content).toContain('وضعیت سفارشم')

    const anonymous = await app.inject({
      method: 'POST',
      url: '/api/v1/assistant/chat',
      headers: { accept: 'application/json' },
      payload: chatPayload('سفارش‌های من چه وضعیتی دارند؟'),
    })
    expect(anonymous.statusCode).toBe(200)
    expect(anonymous.json().source).toBe('ai')
    const anonymousSystem = fakeAi.calls[1].messages.find((message) => message.role === 'system')
    expect(anonymousSystem?.content).toContain('کاربر مهمان')
    expect(anonymousSystem?.content).not.toContain(order.code as string)
  })

  it('falls back if the AI provider fails and enforces rate limits', async () => {
    fakeAi.failWith = new Error('upstream unavailable')
    const failed = await app.inject({
      method: 'POST',
      url: '/api/v1/assistant/chat',
      headers: { accept: 'application/json' },
      payload: chatPayload('راهنمایی می‌خواهم'),
    })
    expect(failed.statusCode).toBe(200)
    expect(failed.json().source).toBe('fallback')

    const failedSse = await app.inject({
      method: 'POST',
      url: '/api/v1/assistant/chat',
      headers: { accept: 'text/event-stream' },
      payload: chatPayload('راهنمایی می‌خواهم'),
    })
    expect(failedSse.statusCode).toBe(200)
    expect(failedSse.body).toContain('"source":"fallback"')

    const originalMax = app.deps.config.AI_RATE_LIMIT_MAX
    app.deps.config.AI_RATE_LIMIT_MAX = 2
    const rateKeys = await app.deps.redis.keys(`${app.deps.config.REDIS_PREFIX}assistant:rate:*`)
    if (rateKeys.length > 0) await app.deps.redis.del(...rateKeys)
    try {
      fakeAi.failWith = null
      await app.inject({
        method: 'POST',
        url: '/api/v1/assistant/chat',
        headers: { accept: 'application/json' },
        payload: chatPayload('خدمات چیست؟'),
      })
      const allowed = await app.inject({
        method: 'POST',
        url: '/api/v1/assistant/chat',
        headers: { accept: 'application/json' },
        payload: chatPayload('خدمات چیست؟'),
      })
      expect(allowed.statusCode).toBe(200)
      const limited = await app.inject({
        method: 'POST',
        url: '/api/v1/assistant/chat',
        headers: { accept: 'application/json' },
        payload: chatPayload('خدمات چیست؟'),
      })
      expect(limited.statusCode).toBe(429)
      expect(limited.json().error.code).toBe('assistant_rate_limited')
    } finally {
      app.deps.config.AI_RATE_LIMIT_MAX = originalMax
    }
  })
})
