import type { FastifyReply, FastifyRequest } from 'fastify'
import { ServiceUnavailableError, TooManyRequestsError } from '../lib/errors'
import { parseLastEventId, prepareSse, writeSseComment, writeSseEvent } from '../lib/sse'
import type { AppDeps } from './context'
import type { RealtimeEvent, RealtimeHandler } from './events.service'

export type StreamItem = {
  id?: number
  event: string
  data: unknown
}

export type OpenStreamOptions = {
  userId: string
  subscribe: (handler: RealtimeHandler) => () => void
  replay: (afterSeq: number) => Promise<StreamItem[]>
  getLatestSeq: () => Promise<number>
  mapEvent?: (event: RealtimeEvent) => StreamItem | null
}

export async function openRealtimeStream(
  deps: AppDeps,
  request: FastifyRequest,
  reply: FastifyReply,
  options: OpenStreamOptions,
): Promise<void> {
  if (!deps.config.REALTIME_ENABLED) {
    throw new ServiceUnavailableError('realtime_disabled', 'سرویس رویدادهای زنده در حال حاضر غیرفعال است.')
  }
  if (!deps.sseLimiter.acquire(options.userId, deps.config.SSE_MAX_CONNECTIONS_PER_USER)) {
    throw new TooManyRequestsError(
      'sse_connection_limit',
      'تعداد اتصال‌های زنده هم‌زمان شما بیش از حد مجاز است. لطفاً پنجره‌های دیگر را ببندید.',
    )
  }

  const rawLastEventId = request.headers['last-event-id']
  const queryLastEventId = (request.query as { lastEventId?: string | number } | undefined)?.lastEventId
  const replayFrom = parseLastEventId(
    rawLastEventId,
    queryLastEventId !== undefined ? String(queryLastEventId) : undefined,
  )

  prepareSse(reply)
  writeSseComment(reply.raw, 'connected')
  reply.raw.write('retry: 3000\n\n')

  let released = false
  let ready = false
  let cursor = replayFrom ?? 0
  let heartbeat: ReturnType<typeof setInterval> | null = null
  const pending: RealtimeEvent[] = []

  const cleanup = () => {
    if (released) return
    released = true
    if (heartbeat) clearInterval(heartbeat)
    unsubscribe()
    deps.sseLimiter.release(options.userId)
  }

  let unsubscribe: () => void = () => undefined

  const deliver = (item: StreamItem) => {
    if (isStreamClosed(reply)) return
    if (typeof item.id === 'number') {
      if (item.id <= cursor) return
      cursor = item.id
    }
    writeSseEvent(reply.raw, item.event, item.data, item.id)
  }

  const onLiveEvent = (event: RealtimeEvent) => {
    if (!ready) {
      pending.push(event)
      return
    }
    const mapped = options.mapEvent
      ? options.mapEvent(event)
      : ({ event: event.event, data: event.data, id: event.id } satisfies StreamItem)
    if (mapped) deliver(mapped)
  }

  unsubscribe = options.subscribe(onLiveEvent)
  reply.raw.on('close', cleanup)
  reply.raw.on('error', cleanup)

  try {
    if (replayFrom !== null) {
      const items = await options.replay(replayFrom)
      for (const item of items) deliver(item)
    } else {
      cursor = await options.getLatestSeq()
    }
    ready = true
    for (const event of pending) onLiveEvent(event)
    pending.length = 0
    writeSseEvent(reply.raw, 'connected', { latestSeq: cursor }, cursor > 0 ? cursor : undefined)
  } catch {
    cleanup()
    if (!reply.raw.writableEnded) reply.raw.end()
    return
  }

  heartbeat = setInterval(() => {
    writeSseComment(reply.raw, 'ping')
  }, deps.config.SSE_HEARTBEAT_SECONDS * 1000)
  heartbeat.unref?.()
}

function isStreamClosed(reply: FastifyReply): boolean {
  return reply.raw.writableEnded || reply.raw.destroyed
}
