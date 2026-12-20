import { sql } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { buildApp, type BuildAppOptions } from '../app'
import { loadConfig } from '../config/env'
import { users } from '../db/schema'
import { MockSmsProvider } from '../providers/sms'

export const TEST_ADMIN_PHONE = '09120000000'

export async function createTestApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const config = options.config ?? loadConfig(process.env)
  return buildApp({ ...options, config })
}

export async function resetTestState(app: FastifyInstance): Promise<void> {
  await app.deps.db.execute(sql`
    DELETE FROM order_line_items;
    DELETE FROM order_answers;
    DELETE FROM order_milestones;
    DELETE FROM order_messages;
    DELETE FROM order_files;
    DELETE FROM payments;
    DELETE FROM invoices;
    DELETE FROM contracts;
    DELETE FROM orders;
    DELETE FROM estimates;
    DELETE FROM sessions;
    DELETE FROM users;
  `)
  const now = new Date()
  await app.deps.db
    .insert(users)
    .values({ phone: TEST_ADMIN_PHONE, fullName: 'مدیر کل', roleId: 'super-admin' })
    .onConflictDoUpdate({
      target: users.phone,
      set: { roleId: 'super-admin', isActive: true, fullName: 'مدیر کل', updatedAt: now },
    })

  const keys = await app.deps.redis.keys(`${app.deps.config.REDIS_PREFIX}*`)
  if (keys.length > 0) {
    await app.deps.redis.del(...keys)
  }
  if (app.deps.sms instanceof MockSmsProvider) {
    app.deps.sms.clear()
  }
}

export async function requestOtp(app: FastifyInstance, phone: string): Promise<{ devCode?: string }> {
  const response = await app.inject({
    method: 'POST',
    url: `${app.deps.config.API_PREFIX}/auth/otp/request`,
    payload: { phone },
  })
  if (response.statusCode !== 200) {
    throw new Error(`OTP request failed (${response.statusCode}): ${response.body}`)
  }
  return response.json() as { devCode?: string }
}

export type LoggedInUser = {
  token: string
  code: string
  user: {
    id: string
    phone: string
    roleId: string
    permissions: string[]
  }
}

export async function login(app: FastifyInstance, phone: string): Promise<LoggedInUser> {
  const { devCode } = await requestOtp(app, phone)
  const code = devCode ?? (app.deps.sms as MockSmsProvider).lastCodeFor(phone)
  if (!code) throw new Error('No OTP code available in test environment')

  const response = await app.inject({
    method: 'POST',
    url: `${app.deps.config.API_PREFIX}/auth/otp/verify`,
    payload: { phone, code },
  })
  if (response.statusCode !== 200) {
    throw new Error(`OTP verify failed (${response.statusCode}): ${response.body}`)
  }
  const body = response.json() as { token: string; user: LoggedInUser['user'] }
  return { token: body.token, code, user: body.user }
}

export function authHeader(token: string): { authorization: string } {
  return { authorization: `Bearer ${token}` }
}

export function directOrderPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    selected: ['web-design'],
    answers: { 'web-design': { pageCount: 6, complexity: 'پایه' } },
    selectedExtras: ['analytics'],
    plan: 'professional',
    business: {
      name: 'فروشگاه آرام',
      industry: 'خرده‌فروشی',
      audience: 'خریداران آنلاین',
      goal: 'افزایش فروش',
      currentSite: '',
      notes: '',
    },
    budget: '30-80',
    urgency: 'normal',
    ...overrides,
  }
}

export async function createDirectOrder(
  app: FastifyInstance,
  token: string,
  overrides: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  const response = await app.inject({
    method: 'POST',
    url: `${app.deps.config.API_PREFIX}/orders`,
    headers: authHeader(token),
    payload: directOrderPayload(overrides),
  })
  if (response.statusCode !== 201) {
    throw new Error(`Direct order failed (${response.statusCode}): ${response.body}`)
  }
  return (response.json() as { order: Record<string, unknown> }).order
}
