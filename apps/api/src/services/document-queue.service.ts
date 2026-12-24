import { and, eq, inArray } from 'drizzle-orm'
import type { DbExecutor } from '../db/client'
import { contracts, documentJobs, invoices } from '../db/schema'

export type DocumentEntityType = 'invoice' | 'contract'

async function setEntityPdfStatus(
  db: DbExecutor,
  entityType: DocumentEntityType,
  entityId: string,
  status: 'pending' | 'ready' | 'failed' | 'unavailable',
  error: string | null,
): Promise<void> {
  if (entityType === 'invoice') {
    await db.update(invoices).set({ pdfStatus: status, pdfError: error }).where(eq(invoices.id, entityId))
  } else {
    await db.update(contracts).set({ pdfStatus: status, pdfError: error }).where(eq(contracts.id, entityId))
  }
}

/**
 * Adds a durable document generation job. A partial unique index guarantees at
 * most one active (pending/processing) job per document entity.
 */
export async function enqueueDocumentJob(
  db: DbExecutor,
  entityType: DocumentEntityType,
  entityId: string,
  maxAttempts = 5,
): Promise<string | null> {
  const now = new Date()
  const [job] = await db
    .insert(documentJobs)
    .values({
      entityType,
      entityId,
      status: 'pending',
      maxAttempts,
      runAfter: now,
      updatedAt: now,
    })
    .onConflictDoNothing()
    .returning({ id: documentJobs.id })

  await setEntityPdfStatus(db, entityType, entityId, 'pending', null)
  return job?.id ?? null
}

export async function completeDocumentJob(db: DbExecutor, jobId: string | null): Promise<void> {
  if (!jobId) return
  const now = new Date()
  await db
    .update(documentJobs)
    .set({ status: 'done', lastError: null, lockedAt: null, updatedAt: now })
    .where(eq(documentJobs.id, jobId))
}

/**
 * Records a failed inline attempt and schedules a delayed retry. Once
 * maxAttempts is exhausted the job and document are marked as failed.
 */
export async function scheduleDocumentFailure(
  db: DbExecutor,
  input: {
    jobId: string | null
    entityType: DocumentEntityType
    entityId: string
    error: string
    backoffSeconds: number
  },
): Promise<'pending' | 'failed'> {
  if (!input.jobId) return 'failed'
  const [job] = await db.select().from(documentJobs).where(eq(documentJobs.id, input.jobId)).limit(1)
  if (!job) return 'failed'
  const now = new Date()
  const attempts = job.attempts + 1
  const message = input.error.slice(0, 500)
  if (attempts >= job.maxAttempts) {
    await db
      .update(documentJobs)
      .set({ status: 'failed', attempts, lastError: message, lockedAt: null, updatedAt: now })
      .where(eq(documentJobs.id, job.id))
    await setEntityPdfStatus(db, input.entityType, input.entityId, 'failed', message)
    return 'failed'
  }
  const delaySeconds = input.backoffSeconds * 2 ** Math.max(0, attempts - 1)
  await db
    .update(documentJobs)
    .set({
      status: 'pending',
      attempts,
      lastError: message,
      runAfter: new Date(now.getTime() + delaySeconds * 1000),
      lockedAt: null,
      updatedAt: now,
    })
    .where(eq(documentJobs.id, job.id))
  return 'pending'
}

export async function hasActiveDocumentJob(
  db: DbExecutor,
  entityType: DocumentEntityType,
  entityId: string,
): Promise<boolean> {
  const [row] = await db
    .select({ id: documentJobs.id })
    .from(documentJobs)
    .where(
      and(
        eq(documentJobs.entityType, entityType),
        eq(documentJobs.entityId, entityId),
        inArray(documentJobs.status, ['pending', 'processing']),
      ),
    )
    .limit(1)
  return Boolean(row)
}
