import type { AuditLog, AuditLogQuery } from '@agency/shared'
import { and, count, desc, eq, gte, lt, type SQL } from 'drizzle-orm'
import { auditLogs, users, type AuditLogRow } from '../db/schema'
import { parseReportRange } from '../lib/report-range'
import type { AppDeps } from './context'

export type AuditInput = {
  actorUserId?: string | null
  action: string
  entityType: string
  entityId?: string | null
  metadata?: Record<string, unknown>
  ip?: string | null
  userAgent?: string | null
}

export async function writeAuditLog(deps: AppDeps, input: AuditInput): Promise<void> {
  await deps.db.insert(auditLogs).values({
    actorUserId: input.actorUserId ?? null,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    metadata: input.metadata ?? {},
    ip: input.ip ?? null,
    userAgent: input.userAgent ?? null,
  })
}

type AuditWithActorRow = {
  log: AuditLogRow
  actorName: string | null
  actorPhone: string | null
}

function toAuditLogDto(row: AuditWithActorRow): AuditLog {
  return {
    id: row.log.id,
    seq: Number(row.log.seq),
    actorUserId: row.log.actorUserId,
    actorName: row.actorName,
    actorPhone: row.actorPhone,
    action: row.log.action,
    entityType: row.log.entityType,
    entityId: row.log.entityId,
    metadata:
      row.log.metadata && typeof row.log.metadata === 'object' && !Array.isArray(row.log.metadata)
        ? row.log.metadata
        : {},
    ip: row.log.ip,
    userAgent: row.log.userAgent,
    createdAt: row.log.createdAt.toISOString(),
  }
}

export async function listAuditLogs(
  deps: AppDeps,
  query: AuditLogQuery,
): Promise<{ items: AuditLog[]; total: number; page: number; pageSize: number }> {
  const conditions: SQL[] = []
  if (query.action) conditions.push(eq(auditLogs.action, query.action))
  if (query.entityType) conditions.push(eq(auditLogs.entityType, query.entityType))
  if (query.actorId) conditions.push(eq(auditLogs.actorUserId, query.actorId))
  const { from, toExclusive } = parseReportRange(query.from, query.to)
  if (from) conditions.push(gte(auditLogs.createdAt, from))
  if (toExclusive) conditions.push(lt(auditLogs.createdAt, toExclusive))
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const [countRow] = await deps.db.select({ value: count() }).from(auditLogs).where(whereClause)
  const rows = await deps.db
    .select({
      log: auditLogs,
      actorName: users.fullName,
      actorPhone: users.phone,
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.actorUserId, users.id))
    .where(whereClause)
    .orderBy(desc(auditLogs.seq))
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize)

  return {
    items: rows.map((row) =>
      toAuditLogDto({
        log: row.log,
        actorName: row.actorName ?? null,
        actorPhone: row.actorPhone ?? null,
      }),
    ),
    total: Number(countRow?.value ?? 0),
    page: query.page,
    pageSize: query.pageSize,
  }
}
