import { sql } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { buildApp, type BuildAppOptions } from '../app'
import { loadConfig } from '../config/env'
import { seedDatabase } from '../db/seed'
import { FakePdfRenderer } from '../providers/pdf'
import { createStorageProvider, type StorageProvider, type PutObjectInput } from '../providers/storage'
import { MockSmsProvider } from '../providers/sms'
import { InMemoryEventBus } from '../services/events.service'

export const TEST_ADMIN_PHONE = '09120000000'

export class MemoryStorageProvider implements StorageProvider {
  readonly bucket: string
  readonly objects = new Map<string, { body: Uint8Array | string; contentType: string }>()
  private readonly delegate: StorageProvider

  constructor(config: Parameters<typeof createStorageProvider>[0]) {
    this.delegate = createStorageProvider(config)
    this.bucket = this.delegate.bucket
  }

  createUploadUrl(input: Parameters<StorageProvider['createUploadUrl']>[0]) {
    return this.delegate.createUploadUrl(input)
  }

  createDownloadUrl(
    key: string,
    expiresInSeconds?: number,
    options?: Parameters<StorageProvider['createDownloadUrl']>[2],
  ) {
    return this.delegate.createDownloadUrl(key, expiresInSeconds, options)
  }

  async putObject(input: PutObjectInput): Promise<void> {
    this.objects.set(input.key, { body: input.body, contentType: input.contentType })
  }
}

export async function createTestApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const config = options.config ?? loadConfig(process.env)
  return buildApp({
    storage: options.storage ?? new MemoryStorageProvider(config),
    pdfRenderer: options.pdfRenderer ?? new FakePdfRenderer(),
    events: options.events ?? new InMemoryEventBus(),
    ...options,
    config,
  })
}

export async function resetTestState(app: FastifyInstance): Promise<void> {
  await app.deps.db.execute(sql`
    DELETE FROM contract_events;
    DELETE FROM invoice_items;
    DELETE FROM invoice_sequences;
    DELETE FROM order_line_items;
    DELETE FROM order_answers;
    DELETE FROM order_milestones;
    DELETE FROM order_messages;
    DELETE FROM order_files;
    DELETE FROM payment_refunds;
    DELETE FROM payments;
    DELETE FROM document_jobs;
    DELETE FROM audit_logs;
    DELETE FROM notifications;
    DELETE FROM order_events;
    DELETE FROM invoices;
    DELETE FROM contracts;
    DELETE FROM orders;
    DELETE FROM estimates;
    DELETE FROM sessions;
    DELETE FROM users;
    DELETE FROM articles;
    DELETE FROM service_questions;
    DELETE FROM services;
    DELETE FROM plans;
    DELETE FROM role_permissions;
    DELETE FROM roles;
  `)
  await seedDatabase(app.deps.db, { adminPhone: TEST_ADMIN_PHONE })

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
