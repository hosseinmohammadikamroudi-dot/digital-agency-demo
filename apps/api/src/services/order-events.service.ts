import type { OrderEvent, OrderEventType } from '@agency/shared'
import { and, asc, eq, gt, max } from 'drizzle-orm'
import type { DbExecutor } from '../db/client'
import { orderEvents, type OrderEventRow } from '../db/schema'
import type { AppDeps } from './context'

export type OrderEventInput = {
  orderId: string
  type: OrderEventType
  actorUserId?: string | null
  metadata?: Record<string, unknown>
  createdAt?: Date
}

function iso(date: Date): string {
  return date.toISOString()
}

export function toOrderEventDto(row: OrderEventRow): OrderEvent {
  return {
    id: row.id,
    seq: Number(row.seq),
    orderId: row.orderId,
    type: row.type,
    actorUserId: row.actorUserId,
    metadata: row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata) ? row.metadata : {},
    createdAt: iso(row.createdAt),
  }
}

export async function insertOrderEvent(db: DbExecutor, input: OrderEventInput): Promise<OrderEventRow> {
  const [row] = await db
    .insert(orderEvents)
    .values({
      orderId: input.orderId,
      type: input.type,
      actorUserId: input.actorUserId ?? null,
      metadata: input.metadata ?? {},
      ...(input.createdAt ? { createdAt: input.createdAt } : {}),
    })
    .returning()
  return row
}

export async function publishOrderEvent(deps: AppDeps, row: OrderEventRow): Promise<void> {
  const dto = toOrderEventDto(row)
  await deps.events.publish({
    target: 'order',
    orderId: row.orderId,
    event: 'order_event',
    data: { event: dto },
    id: dto.seq,
  })
}

export async function recordOrderEvent(deps: AppDeps, input: OrderEventInput): Promise<OrderEvent> {
  const row = await insertOrderEvent(deps.db, input)
  await publishOrderEvent(deps, row)
  return toOrderEventDto(row)
}

export async function listOrderEventsAfterSeq(deps: AppDeps, orderId: string, afterSeq: number): Promise<OrderEvent[]> {
  const rows = await deps.db
    .select()
    .from(orderEvents)
    .where(and(eq(orderEvents.orderId, orderId), gt(orderEvents.seq, afterSeq)))
    .orderBy(asc(orderEvents.seq))
    .limit(1000)
  return rows.map(toOrderEventDto)
}

export async function getLatestOrderEventSeq(deps: AppDeps, orderId: string): Promise<number> {
  const [row] = await deps.db
    .select({ value: max(orderEvents.seq) })
    .from(orderEvents)
    .where(eq(orderEvents.orderId, orderId))
  return row?.value ? Number(row.value) : 0
}
