import {
  NOTIFICATION_TYPES,
  type Notification,
  type NotificationListQuery,
  type NotificationType,
  type Permission,
} from '@agency/shared'
import { and, count, desc, eq, gt, isNull, max } from 'drizzle-orm'
import { notifications, orders, rolePermissions, users, type NotificationRow } from '../db/schema'
import { NotFoundError } from '../lib/errors'
import type { AppDeps } from './context'

type NotificationInput = {
  userId: string
  type: NotificationType
  title: string
  body?: string
  href?: string
  metadata?: Record<string, unknown>
}

function iso(date: Date): string {
  return date.toISOString()
}

function normalizeMetadata(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
}

export function toNotificationDto(row: NotificationRow): Notification {
  const type = NOTIFICATION_TYPES.includes(row.type) ? row.type : 'system'
  return {
    id: row.id,
    seq: Number(row.seq),
    type,
    title: row.title,
    body: row.body,
    href: row.href,
    metadata: normalizeMetadata(row.metadata),
    readAt: row.readAt ? iso(row.readAt) : null,
    createdAt: iso(row.createdAt),
  }
}

export async function createNotification(deps: AppDeps, input: NotificationInput): Promise<Notification> {
  const [row] = await deps.db
    .insert(notifications)
    .values({
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body ?? '',
      href: input.href ?? '',
      metadata: input.metadata ?? {},
    })
    .returning()
  const dto = toNotificationDto(row)
  await deps.events.publish({
    target: 'user',
    userId: input.userId,
    event: 'notification',
    data: { notification: dto },
    id: dto.seq,
  })
  return dto
}

export async function notifyOrderCustomer(
  deps: AppDeps,
  orderId: string,
  input: Omit<NotificationInput, 'userId'>,
): Promise<void> {
  const userId = await findOrderOwnerId(deps, orderId)
  if (!userId) return
  await createNotification(deps, { ...input, userId })
}

async function findOrderOwnerId(deps: AppDeps, orderId: string): Promise<string | null> {
  const [row] = await deps.db.select({ userId: orders.userId }).from(orders).where(eq(orders.id, orderId)).limit(1)
  return row?.userId ?? null
}

export async function notifyAdmins(
  deps: AppDeps,
  permission: Permission,
  input: Omit<NotificationInput, 'userId'>,
): Promise<void> {
  const rows = await deps.db
    .select({
      id: users.id,
      roleId: users.roleId,
      permission: rolePermissions.permission,
    })
    .from(users)
    .leftJoin(
      rolePermissions,
      and(eq(rolePermissions.roleId, users.roleId), eq(rolePermissions.permission, permission)),
    )
    .where(eq(users.isActive, true))

  const userIds = new Set<string>()
  for (const row of rows) {
    if (row.roleId === 'super-admin' || row.permission === permission) {
      userIds.add(row.id)
    }
  }
  for (const userId of userIds) {
    await createNotification(deps, { ...input, userId })
  }
}

export async function listNotifications(
  deps: AppDeps,
  userId: string,
  query: NotificationListQuery,
): Promise<{
  items: Notification[]
  total: number
  unreadCount: number
  page: number
  pageSize: number
  latestSeq: number | null
}> {
  const unreadOnly = Boolean(query.unreadOnly)
  const baseConditions = [eq(notifications.userId, userId)]
  if (unreadOnly) baseConditions.push(isNull(notifications.readAt))
  const whereClause = and(...baseConditions)

  const [countRow, unreadRow, latestRow, rows] = await Promise.all([
    deps.db.select({ value: count() }).from(notifications).where(whereClause),
    deps.db
      .select({ value: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt))),
    deps.db
      .select({ value: max(notifications.seq) })
      .from(notifications)
      .where(eq(notifications.userId, userId)),
    deps.db
      .select()
      .from(notifications)
      .where(whereClause)
      .orderBy(desc(notifications.seq))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
  ])

  const latest = latestRow[0]?.value
  return {
    items: rows.map(toNotificationDto),
    total: Number(countRow[0]?.value ?? 0),
    unreadCount: Number(unreadRow[0]?.value ?? 0),
    page: query.page,
    pageSize: query.pageSize,
    latestSeq: latest === null || latest === undefined ? null : Number(latest),
  }
}

export async function listNotificationsAfterSeq(
  deps: AppDeps,
  userId: string,
  afterSeq: number,
): Promise<Notification[]> {
  const rows = await deps.db
    .select()
    .from(notifications)
    .where(and(eq(notifications.userId, userId), gt(notifications.seq, afterSeq)))
    .orderBy(notifications.seq)
    .limit(500)
  return rows.map(toNotificationDto)
}

export async function markNotificationRead(deps: AppDeps, userId: string, id: string): Promise<Notification> {
  const [existing] = await deps.db
    .select()
    .from(notifications)
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
    .limit(1)
  if (!existing) {
    throw new NotFoundError('اعلان موردنظر پیدا نشد.')
  }
  if (existing.readAt) return toNotificationDto(existing)
  const [updated] = await deps.db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
    .returning()
  return toNotificationDto(updated ?? existing)
}

export async function markAllNotificationsRead(deps: AppDeps, userId: string): Promise<number> {
  const updated = await deps.db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
    .returning({ id: notifications.id })
  return updated.length
}

export async function getLatestNotificationSeq(deps: AppDeps, userId: string): Promise<number> {
  const [row] = await deps.db
    .select({ value: max(notifications.seq) })
    .from(notifications)
    .where(eq(notifications.userId, userId))
  return row?.value ? Number(row.value) : 0
}
