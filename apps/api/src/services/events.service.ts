import { randomUUID } from 'node:crypto'
import type { Redis } from 'ioredis'

export type RealtimeTarget = 'user' | 'order'

export type RealtimeEvent = {
  target: RealtimeTarget
  userId?: string
  orderId?: string
  event: string
  data: unknown
  id?: number
}

export type RealtimeHandler = (event: RealtimeEvent) => void

export interface EventBus {
  publish(event: RealtimeEvent): Promise<void>
  subscribeUser(userId: string, handler: RealtimeHandler): () => void
  subscribeOrder(orderId: string, handler: RealtimeHandler): () => void
  close(): Promise<void>
}

function destinationKey(event: Pick<RealtimeEvent, 'target' | 'userId' | 'orderId'>): string | null {
  if (event.target === 'user' && event.userId) return `user:${event.userId}`
  if (event.target === 'order' && event.orderId) return `order:${event.orderId}`
  return null
}

abstract class BaseEventBus implements EventBus {
  protected readonly handlers = new Map<string, Set<RealtimeHandler>>()

  protected dispatch(event: RealtimeEvent): void {
    const key = destinationKey(event)
    if (!key) return
    const subscribers = this.handlers.get(key)
    if (!subscribers) return
    for (const handler of subscribers) {
      try {
        handler(event)
      } catch {
        // One broken subscriber must not block other stream subscribers.
      }
    }
  }

  subscribeUser(userId: string, handler: RealtimeHandler): () => void {
    return this.addHandler(`user:${userId}`, handler)
  }

  subscribeOrder(orderId: string, handler: RealtimeHandler): () => void {
    return this.addHandler(`order:${orderId}`, handler)
  }

  protected addHandler(key: string, handler: RealtimeHandler): () => void {
    const set = this.handlers.get(key) ?? new Set<RealtimeHandler>()
    set.add(handler)
    this.handlers.set(key, set)
    return () => {
      set.delete(handler)
      if (set.size === 0) this.handlers.delete(key)
    }
  }

  abstract publish(event: RealtimeEvent): Promise<void>
  async close(): Promise<void> {
    this.handlers.clear()
  }
}

export class InMemoryEventBus extends BaseEventBus {
  async publish(event: RealtimeEvent): Promise<void> {
    this.dispatch(event)
  }
}

type RedisEnvelope = RealtimeEvent & { origin: string }

export class RedisEventBus extends BaseEventBus {
  private readonly channel: string
  private readonly origin = randomUUID()
  private readonly subscriber: Redis
  private closed = false

  constructor(
    private readonly publisher: Redis,
    prefix: string,
    private readonly onError?: (error: unknown) => void,
  ) {
    super()
    this.channel = `${prefix}realtime`
    this.subscriber = publisher.duplicate()
    this.subscriber.on('error', (error) => this.onError?.(error))
    this.subscriber.on('message', (channel, message) => {
      if (channel !== this.channel) return
      try {
        const parsed = JSON.parse(message) as RedisEnvelope
        if (!parsed || parsed.origin === this.origin) return
        this.dispatch(parsed)
      } catch {
        // Ignore malformed realtime payloads from other instances.
      }
    })
    void this.subscriber.subscribe(this.channel).catch((error) => this.onError?.(error))
  }

  async publish(event: RealtimeEvent): Promise<void> {
    // Deliver locally first so single-instance deployments remain functional even if Redis pub/sub is flaky.
    this.dispatch(event)
    try {
      const envelope: RedisEnvelope = { ...event, origin: this.origin }
      await this.publisher.publish(this.channel, JSON.stringify(envelope))
    } catch (error) {
      this.onError?.(error)
    }
  }

  override async close(): Promise<void> {
    this.closed = true
    await super.close()
    try {
      await this.subscriber.unsubscribe(this.channel)
    } catch {
      // ignore cleanup errors
    }
    this.subscriber.disconnect()
  }

  isClosed(): boolean {
    return this.closed
  }
}
