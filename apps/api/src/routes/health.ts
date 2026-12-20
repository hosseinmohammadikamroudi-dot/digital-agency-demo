import { healthResponseSchema, livenessResponseSchema } from '@agency/shared'
import { sql } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { API_VERSION } from '../lib/http'
import type { AppDeps } from '../services/context'

type CheckResult = { ok: boolean; latencyMs: number | null }

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), timeoutMs)
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

async function measureCheck(run: () => Promise<unknown>): Promise<CheckResult> {
  const startedAt = performance.now()
  try {
    await withTimeout(run(), 1500)
    return { ok: true, latencyMs: Math.round((performance.now() - startedAt) * 100) / 100 }
  } catch {
    return { ok: false, latencyMs: null }
  }
}

async function buildHealthPayload(deps: AppDeps) {
  const [database, redis] = await Promise.all([
    measureCheck(() => deps.db.execute(sql`select 1`)),
    measureCheck(() => deps.redis.ping()),
  ])
  return {
    status: database.ok && redis.ok ? ('ok' as const) : ('degraded' as const),
    version: API_VERSION,
    uptimeSeconds: Math.round(process.uptime()),
    checks: { database, redis },
  }
}

export function registerHealthRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/health',
    {
      schema: {
        tags: ['Health'],
        summary: 'وضعیت کلی سرویس و وابستگی‌ها',
        response: { 200: healthResponseSchema },
      },
    },
    async () => buildHealthPayload(app.deps),
  )

  server.get(
    '/health/live',
    {
      schema: {
        tags: ['Health'],
        summary: 'بررسی زنده‌بودن سرویس',
        response: { 200: livenessResponseSchema },
      },
    },
    async () => ({ status: 'ok' as const }),
  )

  server.get(
    '/health/ready',
    {
      schema: {
        tags: ['Health'],
        summary: 'آمادگی سرویس برای دریافت ترافیک',
        response: { 200: healthResponseSchema, 503: healthResponseSchema },
      },
    },
    async (_request, reply) => {
      const payload = await buildHealthPayload(app.deps)
      if (payload.status !== 'ok') {
        return reply.code(503).send(payload)
      }
      return payload
    },
  )
}
