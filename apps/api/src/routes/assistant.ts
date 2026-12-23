import {
  assistantChatRequestSchema,
  assistantChatResponseSchema,
  errorResponseSchema,
  type AssistantChatResponse,
} from '@agency/shared'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import type { ServerResponse } from 'node:http'
import { z } from 'zod'
import { TooManyRequestsError } from '../lib/errors'
import { authenticate, type AuthContext } from '../services/auth.service'
import { collectAssistantReply, prepareAssistant, type PreparedAssistant } from '../services/assistant.service'
import type { AppDeps } from '../services/context'

const assistantQuerySchema = z.object({
  stream: z.enum(['true', 'false', '1', '0']).optional(),
})

async function resolveOptionalAuth(deps: AppDeps, request: FastifyRequest): Promise<AuthContext | null> {
  const header = request.headers.authorization
  if (!header || !header.startsWith('Bearer ')) return null
  return authenticate(deps, header.slice(7).trim())
}

async function enforceAssistantRateLimit(deps: AppDeps, identifier: string): Promise<void> {
  const key = deps.keys.assistantRate(identifier)
  const count = await deps.redis.incr(key)
  if (count === 1) {
    await deps.redis.expire(key, deps.config.AI_RATE_LIMIT_WINDOW_SECONDS)
  }
  if (count > deps.config.AI_RATE_LIMIT_MAX) {
    const ttl = await deps.redis.ttl(key)
    throw new TooManyRequestsError(
      'assistant_rate_limited',
      'تعداد درخواست‌های شما به دستیار بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.',
      { retryAfterSeconds: Math.max(ttl, 0) },
    )
  }
}

function writeSse(raw: ServerResponse, event: string, data: unknown): void {
  if (raw.writableEnded || raw.destroyed) return
  raw.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
}

function prepareSse(reply: { hijack: () => void; raw: ServerResponse }): void {
  reply.hijack()
  reply.raw.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  reply.raw.flushHeaders()
}

function streamFixedReply(raw: ServerResponse, response: AssistantChatResponse): void {
  writeSse(raw, 'meta', { source: response.source })
  writeSse(raw, 'delta', { delta: response.reply })
  writeSse(raw, 'done', response)
  raw.end()
}

async function streamAssistant(
  deps: AppDeps,
  prepared: PreparedAssistant,
  raw: ServerResponse,
  abortController: AbortController,
): Promise<void> {
  if (!prepared.aiConfigured) {
    streamFixedReply(raw, prepared.fallback)
    return
  }

  let reply = ''
  let started = false
  try {
    for await (const chunk of deps.aiProvider.streamChat(prepared.providerMessages, {
      maxTokens: deps.config.AI_MAX_TOKENS,
      temperature: deps.config.AI_TEMPERATURE,
      signal: abortController.signal,
    })) {
      if (!chunk) continue
      if (!started) {
        started = true
        writeSse(raw, 'meta', { source: 'ai' })
      }
      reply += chunk
      writeSse(raw, 'delta', { delta: chunk })
    }
  } catch {
    if (!started) {
      streamFixedReply(raw, prepared.fallback)
      return
    }
    const notice = '\n\nارتباط با سرویس هوش مصنوعی ناگهان قطع شد. لطفاً دوباره تلاش کنید.'
    reply += notice
    writeSse(raw, 'delta', { delta: notice })
  }

  if (!started || !reply.trim()) {
    streamFixedReply(raw, prepared.fallback)
    return
  }
  writeSse(raw, 'done', {
    reply: reply.trim(),
    source: 'ai',
    links: prepared.links,
  } satisfies AssistantChatResponse)
  if (!raw.writableEnded) raw.end()
}

export function registerAssistantRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.post(
    '/chat',
    {
      schema: {
        tags: ['Assistant'],
        summary: 'گفت‌وگو با دستیار هوشمند (پاسخ SSE یا JSON با Accept: application/json)',
        description:
          'به صورت پیش‌فرض پاسخ را با Server-Sent Events (رویدادهای meta، delta و done) برمی‌گرداند. ' +
          'با هدر Accept: application/json یا پارامتر stream=false پاسخ JSON برگردانده می‌شود. ' +
          'در صورت نبود کلید هوش مصنوعی یا خطای سرویس، پاسخ‌های قاعده‌محور جایگزین می‌شوند.',
        querystring: assistantQuerySchema,
        body: assistantChatRequestSchema,
        response: {
          200: assistantChatResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          429: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const auth = await resolveOptionalAuth(app.deps, request)
      await enforceAssistantRateLimit(app.deps, auth ? auth.user.id : `ip:${request.ip}`)
      const prepared = await prepareAssistant(app.deps, auth, request.body.messages)

      const accept = request.headers.accept ?? ''
      const wantsJson =
        accept.includes('application/json') || request.query.stream === 'false' || request.query.stream === '0'
      if (wantsJson) {
        return collectAssistantReply(app.deps, prepared)
      }

      prepareSse(reply)
      const abortController = new AbortController()
      const onClose = () => {
        if (!reply.raw.writableEnded) abortController.abort()
      }
      reply.raw.on('close', onClose)
      try {
        await streamAssistant(app.deps, prepared, reply.raw, abortController)
      } finally {
        reply.raw.off('close', onClose)
      }
      return reply
    },
  )
}
