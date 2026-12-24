import { and, asc, eq, lte } from 'drizzle-orm'
import type { DbExecutor } from '../db/client'
import { contracts, documentJobs, invoices, type DocumentJobRow } from '../db/schema'
import type { AppDeps } from './context'
import { ensureContractDocument } from './contract.service'
import type { DocumentEntityType } from './document-queue.service'
import { ensureInvoiceDocument } from './invoice.service'
import { recordOrderEvent } from './order-events.service'

export type DocumentJobSummary = {
  processed: number
  succeeded: number
  failed: number
  retried: number
}

function entityTypeOf(value: string): DocumentEntityType | null {
  return value === 'invoice' || value === 'contract' ? value : null
}

function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  return message.slice(0, 500)
}

async function claimNextDocumentJob(deps: AppDeps, now: Date): Promise<DocumentJobRow | null> {
  return deps.db.transaction(async (tx) => {
    const [candidate] = await tx
      .select()
      .from(documentJobs)
      .where(and(eq(documentJobs.status, 'pending'), lte(documentJobs.runAfter, now)))
      .orderBy(asc(documentJobs.runAfter), asc(documentJobs.createdAt))
      .limit(1)
      .for('update', { skipLocked: true })
    if (!candidate) return null
    const [claimed] = await tx
      .update(documentJobs)
      .set({
        status: 'processing',
        attempts: candidate.attempts + 1,
        lockedAt: now,
        updatedAt: now,
      })
      .where(eq(documentJobs.id, candidate.id))
      .returning()
    return claimed ?? null
  })
}

async function updateEntityStatus(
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

async function resolveEntityOrderId(
  deps: AppDeps,
  entityType: DocumentEntityType,
  entityId: string,
): Promise<string | null> {
  if (entityType === 'invoice') {
    const [row] = await deps.db
      .select({ orderId: invoices.orderId })
      .from(invoices)
      .where(eq(invoices.id, entityId))
      .limit(1)
    return row?.orderId ?? null
  }
  const [row] = await deps.db
    .select({ orderId: contracts.orderId })
    .from(contracts)
    .where(eq(contracts.id, entityId))
    .limit(1)
  return row?.orderId ?? null
}

async function processDocumentJob(deps: AppDeps, job: DocumentJobRow): Promise<'succeeded' | 'retried' | 'failed'> {
  const entityType = entityTypeOf(job.entityType)
  const now = new Date()
  if (!entityType) {
    await deps.db
      .update(documentJobs)
      .set({ status: 'failed', lastError: 'unsupported_entity_type', lockedAt: null, updatedAt: now })
      .where(eq(documentJobs.id, job.id))
    return 'failed'
  }

  try {
    let format: 'pdf' | 'html' = 'html'
    if (entityType === 'invoice') {
      const [invoice] = await deps.db.select().from(invoices).where(eq(invoices.id, job.entityId)).limit(1)
      if (!invoice) throw new Error('invoice_not_found')
      const document = await ensureInvoiceDocument(deps, invoice, { force: false })
      if (!document) throw new Error('document_generation_unavailable')
      format = document.format
    } else {
      const [contract] = await deps.db.select().from(contracts).where(eq(contracts.id, job.entityId)).limit(1)
      if (!contract) throw new Error('contract_not_found')
      const document = await ensureContractDocument(deps, contract, { force: contract.status === 'signed' })
      if (!document) throw new Error('document_generation_unavailable')
      format = document.format
    }

    await deps.db
      .update(documentJobs)
      .set({ status: 'done', lastError: null, lockedAt: null, updatedAt: new Date() })
      .where(eq(documentJobs.id, job.id))
    const orderId = await resolveEntityOrderId(deps, entityType, job.entityId)
    if (orderId) {
      await recordOrderEvent(deps, {
        orderId,
        type: 'document_generated',
        metadata: { entityType, entityId: job.entityId, format, jobId: job.id },
      }).catch(() => null)
    }
    return 'succeeded'
  } catch (error) {
    const message = errorMessage(error)
    const finalFailure = job.attempts >= job.maxAttempts
    if (finalFailure) {
      await deps.db
        .update(documentJobs)
        .set({ status: 'failed', lastError: message, lockedAt: null, updatedAt: now })
        .where(eq(documentJobs.id, job.id))
      await updateEntityStatus(deps.db, entityType, job.entityId, 'failed', message).catch(() => null)
      const orderId = await resolveEntityOrderId(deps, entityType, job.entityId)
      if (orderId) {
        await recordOrderEvent(deps, {
          orderId,
          type: 'document_failed',
          metadata: { entityType, entityId: job.entityId, error: message, jobId: job.id },
        }).catch(() => null)
      }
      return 'failed'
    }
    const backoffSeconds = deps.config.DOCUMENT_JOB_BACKOFF_SECONDS * 2 ** Math.max(0, job.attempts - 1)
    const runAfter = new Date(now.getTime() + backoffSeconds * 1000)
    await deps.db
      .update(documentJobs)
      .set({ status: 'pending', lastError: message, runAfter, lockedAt: null, updatedAt: now })
      .where(eq(documentJobs.id, job.id))
    await updateEntityStatus(deps.db, entityType, job.entityId, 'unavailable', message).catch(() => null)
    return 'retried'
  }
}

export async function processDueDocumentJobs(
  deps: AppDeps,
  options: { limit?: number } = {},
): Promise<DocumentJobSummary> {
  const limit = options.limit ?? 20
  const summary: DocumentJobSummary = { processed: 0, succeeded: 0, failed: 0, retried: 0 }
  for (let index = 0; index < limit; index += 1) {
    const job = await claimNextDocumentJob(deps, new Date())
    if (!job) break
    const outcome = await processDocumentJob(deps, job)
    summary.processed += 1
    if (outcome === 'succeeded') summary.succeeded += 1
    else if (outcome === 'failed') summary.failed += 1
    else summary.retried += 1
  }
  return summary
}

export function startDocumentJobWorker(
  deps: AppDeps,
  log: { error: (obj: unknown, msg?: string) => void },
): { stop: () => void } {
  let stopped = false
  let running = false
  const tick = async () => {
    if (stopped || running) return
    running = true
    try {
      await processDueDocumentJobs(deps)
    } catch (error) {
      log.error({ err: error }, 'Document job worker error')
    } finally {
      running = false
    }
  }
  const timer = setInterval(() => {
    void tick()
  }, deps.config.DOCUMENT_JOB_POLL_MS)
  timer.unref?.()
  void tick()
  return {
    stop: () => {
      stopped = true
      clearInterval(timer)
    },
  }
}
