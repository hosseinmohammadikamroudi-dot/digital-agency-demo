import type { ServerResponse } from 'node:http'

export function writeSseEvent(raw: ServerResponse, event: string, data: unknown, id?: number | string): void {
  if (raw.writableEnded || raw.destroyed) return
  if (id !== undefined && id !== null) raw.write(`id: ${id}\n`)
  raw.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
}

export function writeSseComment(raw: ServerResponse, comment: string): void {
  if (raw.writableEnded || raw.destroyed) return
  raw.write(`: ${comment}\n\n`)
}

export function prepareSse(reply: { hijack: () => void; raw: ServerResponse }): void {
  reply.hijack()
  reply.raw.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  reply.raw.flushHeaders()
}

export function parseLastEventId(headerValue: string | string[] | undefined, queryValue?: string): number | null {
  let raw: string | undefined
  if (Array.isArray(headerValue)) raw = headerValue[0]
  else if (headerValue) raw = headerValue
  else raw = queryValue
  if (!raw) return null
  const parsed = Number(raw)
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null
}

export class SseConnectionLimiter {
  private readonly counts = new Map<string, number>()

  acquire(userId: string, maxConnections: number): boolean {
    const current = this.counts.get(userId) ?? 0
    if (current >= maxConnections) return false
    this.counts.set(userId, current + 1)
    return true
  }

  release(userId: string): void {
    const current = this.counts.get(userId) ?? 0
    if (current <= 1) {
      this.counts.delete(userId)
    } else {
      this.counts.set(userId, current - 1)
    }
  }

  countFor(userId: string): number {
    return this.counts.get(userId) ?? 0
  }
}
