import {
  type AdminInvoice,
  type FileDownloadResponse,
  type Invoice,
  type InvoiceCreateInput,
  type InvoiceDetail,
  type InvoiceItem,
  type InvoiceListQuery,
  type OrderCustomer,
} from '@agency/shared'
import { and, asc, count, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm'
import type { AppConfig } from '../config/env'
import type { DbExecutor } from '../db/client'
import {
  invoiceItems,
  invoiceSequences,
  invoices,
  orderLineItems,
  orders,
  payments,
  users,
  type InvoiceItemRow,
  type InvoiceRow,
  type OrderRow,
} from '../db/schema'
import { generateStorageKey } from '../lib/crypto'
import { ConflictError, NotFoundError, ServiceUnavailableError, hasDatabaseErrorCode } from '../lib/errors'
import { getJalaliYear } from '../lib/jalali'
import type { AuthContext } from './auth.service'
import { hasPermission } from './auth.service'
import type { AppDeps } from './context'
import { completeDocumentJob, enqueueDocumentJob, scheduleDocumentFailure } from './document-queue.service'
import { renderInvoiceHtml } from './invoiceDocument'
import { notifyOrderCustomer } from './notifications.service'
import { insertOrderEvent, publishOrderEvent, recordOrderEvent } from './order-events.service'
import { getSellerInfo, normalizeSellerSnapshot } from './seller'

export type InvoiceLineInput = {
  description: string
  quantity: number
  unitPrice: number
}

type InvoiceWithOrderRow = {
  invoice: InvoiceRow
  orderId: string
  orderCode: string
  orderTitle: string
  orderTotal: number
  customerId: string | null
  customerPhone: string | null
  customerFullName: string | null
}

function iso(date: Date): string {
  return date.toISOString()
}

function isoNullable(date: Date | null): string | null {
  return date ? date.toISOString() : null
}

export function toInvoiceDto(row: InvoiceRow): Invoice {
  return {
    id: row.id,
    orderId: row.orderId,
    number: row.number,
    amount: Number(row.amount),
    subtotal: Number(row.subtotal),
    taxRate: row.taxRate,
    taxAmount: Number(row.taxAmount),
    status: row.status,
    buyerName: row.buyerName,
    buyerPhone: row.buyerPhone,
    buyerEmail: row.buyerEmail,
    buyerAddress: row.buyerAddress,
    buyerNationalId: row.buyerNationalId,
    buyerEconomicCode: row.buyerEconomicCode,
    pdfAvailable: Boolean(row.pdfKey),
    pdfStatus: row.pdfStatus,
    pdfError: row.pdfError,
    templateVersion: row.templateVersion,
    pdfGeneratedAt: isoNullable(row.pdfGeneratedAt),
    sequenceYear: row.sequenceYear,
    sequenceNumber: row.sequenceNumber,
    issuedAt: isoNullable(row.issuedAt),
    dueAt: isoNullable(row.dueAt),
    paidAt: isoNullable(row.paidAt),
    createdAt: iso(row.createdAt),
  }
}

function toInvoiceItemDto(row: InvoiceItemRow): InvoiceItem {
  return {
    id: row.id,
    description: row.description,
    quantity: row.quantity,
    unitPrice: Number(row.unitPrice),
    amount: Number(row.amount),
    sortOrder: row.sortOrder,
  }
}

function calculateTax(amount: number, taxRate: number): { subtotal: number; taxAmount: number } {
  const safeRate = Number.isFinite(taxRate) && taxRate >= 0 ? taxRate : 0
  const subtotal = Math.round(amount / (1 + safeRate / 100))
  return { subtotal, taxAmount: amount - subtotal }
}

export async function getOrderPaidTotal(db: DbExecutor, orderId: string): Promise<number> {
  const rows = await db
    .select({ amount: payments.amount, refundedAmount: payments.refundedAmount })
    .from(payments)
    .where(and(eq(payments.orderId, orderId), inArray(payments.status, ['paid', 'refunded'])))
  return rows.reduce((sum, row) => sum + Number(row.amount) - Number(row.refundedAmount), 0)
}

async function deriveOrderLineItems(db: DbExecutor, order: OrderRow): Promise<InvoiceLineInput[]> {
  const rows = await db
    .select()
    .from(orderLineItems)
    .where(eq(orderLineItems.orderId, order.id))
    .orderBy(asc(orderLineItems.sortOrder))

  const items: InvoiceLineInput[] =
    rows.length > 0
      ? rows.map((row) => ({
          description: row.label,
          quantity: 1,
          unitPrice: Number(row.amount),
        }))
      : [{ description: order.title, quantity: 1, unitPrice: Number(order.total) }]

  const itemsTotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
  const difference = Number(order.total) - itemsTotal
  if (difference !== 0) {
    items.push({ description: 'تعدیل مبلغ سفارش', quantity: 1, unitPrice: difference })
  }
  return items
}

async function allocateInvoiceNumber(
  tx: DbExecutor,
  config: AppConfig,
  date: Date,
): Promise<{ number: string; year: number; sequence: number }> {
  const year = getJalaliYear(date)
  const [sequenceRow] = await tx
    .insert(invoiceSequences)
    .values({ scope: 'invoice', year, lastNumber: 1, updatedAt: date })
    .onConflictDoUpdate({
      target: [invoiceSequences.scope, invoiceSequences.year],
      set: {
        lastNumber: sql`${invoiceSequences.lastNumber} + 1`,
        updatedAt: date,
      },
    })
    .returning({ lastNumber: invoiceSequences.lastNumber })
  const sequence = sequenceRow?.lastNumber ?? 1
  const number = `${config.INVOICE_NUMBER_PREFIX}-${year}-${String(sequence).padStart(4, '0')}`
  return { number, year, sequence }
}

type BuyerSnapshot = {
  buyerName: string
  buyerPhone: string
  buyerEmail: string | null
  buyerAddress: string
  buyerNationalId: string | null
  buyerEconomicCode: string | null
}

async function loadBuyerSnapshot(db: DbExecutor, order: OrderRow): Promise<BuyerSnapshot> {
  if (!order.userId) {
    return {
      buyerName: order.businessName || 'مشتری',
      buyerPhone: '',
      buyerEmail: null,
      buyerAddress: '',
      buyerNationalId: null,
      buyerEconomicCode: null,
    }
  }
  const [user] = await db.select().from(users).where(eq(users.id, order.userId)).limit(1)
  if (!user) {
    return {
      buyerName: order.businessName || 'مشتری',
      buyerPhone: '',
      buyerEmail: null,
      buyerAddress: '',
      buyerNationalId: null,
      buyerEconomicCode: null,
    }
  }
  return {
    buyerName: user.companyName?.trim() || user.fullName?.trim() || order.businessName || 'مشتری',
    buyerPhone: user.phone,
    buyerEmail: user.email,
    buyerAddress: user.billingAddress ?? '',
    buyerNationalId: user.nationalId,
    buyerEconomicCode: user.economicCode,
  }
}

type CreateInvoiceRecordInput = {
  order: OrderRow
  items: InvoiceLineInput[]
  taxRate: number
  status: InvoiceRow['status']
  issuedAt: Date | null
  paidAt: Date | null
  dueAt: Date | null
}

async function createInvoiceRecordTx(
  tx: DbExecutor,
  deps: AppDeps,
  input: CreateInvoiceRecordInput,
): Promise<InvoiceRow> {
  const now = new Date()
  const amount = input.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
  const { subtotal, taxAmount } = calculateTax(amount, input.taxRate)
  const { number, year, sequence } = await allocateInvoiceNumber(tx, deps.config, input.issuedAt ?? now)
  const buyer = await loadBuyerSnapshot(tx, input.order)
  const seller = getSellerInfo(deps.config)

  const [invoice] = await tx
    .insert(invoices)
    .values({
      orderId: input.order.id,
      number,
      amount,
      subtotal,
      taxRate: input.taxRate,
      taxAmount,
      ...buyer,
      sellerSnapshot: seller as unknown as Record<string, unknown>,
      status: input.status,
      issuedAt: input.issuedAt,
      dueAt: input.dueAt,
      paidAt: input.paidAt,
      sequenceYear: year,
      sequenceNumber: sequence,
    })
    .returning()

  if (input.items.length > 0) {
    await tx.insert(invoiceItems).values(
      input.items.map((item, index) => ({
        invoiceId: invoice.id,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        amount: item.quantity * item.unitPrice,
        sortOrder: index,
      })),
    )
  }

  return invoice
}

export type IssueInvoiceResult = {
  invoice: InvoiceRow
  needsDocument: boolean
  created: boolean
  documentJobId: string | null
}

/**
 * Ensures the order has exactly one active (non-void) invoice and keeps its
 * paid/issued status in sync with the order's paid total. Safe to call inside
 * the payment finalization transaction.
 */
export async function issueInvoiceForOrderTx(
  tx: DbExecutor,
  deps: AppDeps,
  order: OrderRow,
): Promise<IssueInvoiceResult> {
  const now = new Date()
  const paidTotal = await getOrderPaidTotal(tx, order.id)
  const fullyPaid = Number(order.total) > 0 && paidTotal >= Number(order.total)

  const [existing] = await tx
    .select()
    .from(invoices)
    .where(and(eq(invoices.orderId, order.id), sql`${invoices.status} <> 'void'`))
    .limit(1)

  if (existing) {
    const nextStatus: InvoiceRow['status'] = fullyPaid
      ? 'paid'
      : existing.status === 'draft'
        ? 'issued'
        : existing.status
    const updates: Partial<typeof invoices.$inferInsert> = {}
    if (existing.issuedAt === null) updates.issuedAt = now
    if (existing.status !== nextStatus) updates.status = nextStatus
    if (fullyPaid && existing.paidAt === null) updates.paidAt = now
    if (Object.keys(updates).length === 0) {
      const needsDocument = !existing.pdfKey
      const documentJobId = needsDocument
        ? await enqueueDocumentJob(tx, 'invoice', existing.id, deps.config.DOCUMENT_JOB_MAX_ATTEMPTS)
        : null
      return { invoice: existing, needsDocument, created: false, documentJobId }
    }
    const [updated] = await tx.update(invoices).set(updates).where(eq(invoices.id, existing.id)).returning()
    const needsDocument = !updated.pdfKey || updated.status !== existing.status
    const documentJobId = needsDocument
      ? await enqueueDocumentJob(tx, 'invoice', updated.id, deps.config.DOCUMENT_JOB_MAX_ATTEMPTS)
      : null
    return {
      invoice: updated,
      needsDocument,
      created: false,
      documentJobId,
    }
  }

  const items = await deriveOrderLineItems(tx, order)
  const dueAt = new Date(now.getTime() + deps.config.INVOICE_DUE_DAYS * 24 * 60 * 60 * 1000)
  const invoice = await createInvoiceRecordTx(tx, deps, {
    order,
    items,
    taxRate: deps.config.INVOICE_TAX_RATE,
    status: fullyPaid ? 'paid' : 'issued',
    issuedAt: now,
    dueAt,
    paidAt: fullyPaid ? now : null,
  })
  const documentJobId = await enqueueDocumentJob(tx, 'invoice', invoice.id, deps.config.DOCUMENT_JOB_MAX_ATTEMPTS)
  return { invoice, needsDocument: true, created: true, documentJobId }
}

export type InvoiceDocumentInfo = { key: string; format: 'pdf' | 'html' }

export async function ensureInvoiceDocument(
  deps: AppDeps,
  invoice: InvoiceRow,
  options: { force?: boolean } = {},
): Promise<InvoiceDocumentInfo | null> {
  if (!options.force && invoice.pdfKey) {
    if (invoice.pdfStatus !== 'ready' || invoice.pdfError) {
      await deps.db.update(invoices).set({ pdfStatus: 'ready', pdfError: null }).where(eq(invoices.id, invoice.id))
    }
    return { key: invoice.pdfKey, format: invoice.pdfKey.endsWith('.html') ? 'html' : 'pdf' }
  }

  const detail = await loadInvoiceDetailByRow(deps, invoice)
  const html = renderInvoiceHtml(detail)

  let payload: Uint8Array | string = html
  let format: 'pdf' | 'html' = 'html'
  let contentType = 'text/html; charset=utf-8'

  if (deps.pdfRenderer.isAvailable()) {
    try {
      const pdf = await deps.pdfRenderer.render({ html, filename: `invoice-${invoice.number}.pdf` })
      payload = pdf
      format = 'pdf'
      contentType = 'application/pdf'
    } catch {
      // Fall back to the printable HTML version below.
    }
  }

  const key =
    format === 'pdf'
      ? `invoices/${invoice.id}/${generateStorageKey(undefined, `invoice-${invoice.number}.pdf`).split('/').pop()}`
      : `invoices/${invoice.id}/${generateStorageKey(undefined, `invoice-${invoice.number}.html`).split('/').pop()}`
  try {
    await deps.storage.putObject({ key, body: payload, contentType })
  } catch {
    await deps.db
      .update(invoices)
      .set({ pdfStatus: 'unavailable', pdfError: 'storage_unavailable' })
      .where(eq(invoices.id, invoice.id))
    return null
  }

  const now = new Date()
  await deps.db
    .update(invoices)
    .set({ pdfKey: key, pdfGeneratedAt: now, pdfStatus: 'ready', pdfError: null })
    .where(eq(invoices.id, invoice.id))
  return { key, format }
}

/**
 * Runs an immediate document attempt for a queued job; failures leave the job
 * pending with exponential backoff for the background worker.
 */
export async function generateInvoiceDocumentForJob(
  deps: AppDeps,
  invoice: InvoiceRow,
  jobId: string | null,
  options: { force?: boolean } = {},
): Promise<InvoiceDocumentInfo | null> {
  const document = await ensureInvoiceDocument(deps, invoice, options)
  if (document) {
    await completeDocumentJob(deps.db, jobId)
    await recordOrderEvent(deps, {
      orderId: invoice.orderId,
      type: 'document_generated',
      metadata: { entityType: 'invoice', entityId: invoice.id, format: document.format, jobId },
    }).catch(() => null)
    return document
  }
  await scheduleDocumentFailure(deps.db, {
    jobId,
    entityType: 'invoice',
    entityId: invoice.id,
    error: 'document_generation_unavailable',
    backoffSeconds: deps.config.DOCUMENT_JOB_BACKOFF_SECONDS,
  })
  return null
}

async function loadInvoiceDetailByRow(deps: AppDeps, row: InvoiceRow): Promise<InvoiceDetail> {
  const items = await deps.db
    .select()
    .from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, row.id))
    .orderBy(asc(invoiceItems.sortOrder))
  return {
    ...toInvoiceDto(row),
    items: items.map(toInvoiceItemDto),
    seller: normalizeSellerSnapshot(row.sellerSnapshot, deps.config),
  }
}

export async function findInvoiceById(deps: AppDeps, id: string): Promise<InvoiceRow> {
  const [row] = await deps.db.select().from(invoices).where(eq(invoices.id, id)).limit(1)
  if (!row) throw new NotFoundError('فاکتور موردنظر پیدا نشد.')
  return row
}

export async function loadInvoiceDetail(deps: AppDeps, row: InvoiceRow): Promise<InvoiceDetail> {
  return loadInvoiceDetailByRow(deps, row)
}

async function findInvoiceWithOrder(deps: AppDeps, id: string): Promise<{ invoice: InvoiceRow; order: OrderRow }> {
  const [row] = await deps.db
    .select({ invoice: invoices, order: orders })
    .from(invoices)
    .innerJoin(orders, eq(invoices.orderId, orders.id))
    .where(eq(invoices.id, id))
    .limit(1)
  if (!row) throw new NotFoundError('فاکتور موردنظر پیدا نشد.')
  return row
}

export async function getInvoiceForAuth(deps: AppDeps, auth: AuthContext, id: string): Promise<InvoiceDetail> {
  const { invoice, order } = await findInvoiceWithOrder(deps, id)
  const canManage = hasPermission(auth, 'invoices')
  if (!canManage && order.userId !== auth.user.id) {
    throw new NotFoundError('فاکتور موردنظر پیدا نشد.')
  }
  return loadInvoiceDetailByRow(deps, invoice)
}

async function downloadInvoice(
  deps: AppDeps,
  invoice: InvoiceRow,
  options: { force?: boolean } = {},
): Promise<FileDownloadResponse> {
  const document = await ensureInvoiceDocument(deps, invoice, options)
  if (!document) {
    throw new ServiceUnavailableError(
      'invoice_document_unavailable',
      'تولید و ذخیره فایل فاکتور در حال حاضر ممکن نیست. لطفاً کمی بعد دوباره تلاش کنید.',
    )
  }
  const expiresInSeconds = 600
  const extension = document.format === 'pdf' ? 'pdf' : 'html'
  const filename = `invoice-${invoice.number}.${extension}`
  const url = await deps.storage.createDownloadUrl(document.key, expiresInSeconds, {
    contentDisposition: `attachment; filename="${filename}"`,
    contentType: document.format === 'pdf' ? 'application/pdf' : 'text/html; charset=utf-8',
  })
  return { url, expiresInSeconds, filename, format: document.format }
}

export async function downloadInvoiceForAuth(
  deps: AppDeps,
  auth: AuthContext,
  id: string,
): Promise<FileDownloadResponse> {
  const { invoice, order } = await findInvoiceWithOrder(deps, id)
  const canManage = hasPermission(auth, 'invoices')
  if (!canManage && order.userId !== auth.user.id) {
    throw new NotFoundError('فاکتور موردنظر پیدا نشد.')
  }
  return downloadInvoice(deps, invoice)
}

function toAdminInvoice(row: InvoiceWithOrderRow): AdminInvoice {
  const customer: OrderCustomer = {
    id: row.customerId ?? '',
    phone: row.customerPhone ?? '',
    fullName: row.customerFullName,
  }
  return {
    ...toInvoiceDto(row.invoice),
    order: {
      id: row.orderId,
      code: row.orderCode,
      title: row.orderTitle,
      total: row.orderTotal,
      customer,
    },
  }
}

async function queryInvoiceList(
  deps: AppDeps,
  filters: InvoiceListQuery,
  scopeUserId?: string,
): Promise<{ items: AdminInvoice[]; total: number; page: number; pageSize: number }> {
  const conditions = []
  if (scopeUserId) conditions.push(eq(orders.userId, scopeUserId))
  if (filters.status) conditions.push(eq(invoices.status, filters.status))
  if (filters.pdfStatus) conditions.push(eq(invoices.pdfStatus, filters.pdfStatus))
  if (filters.orderId) conditions.push(eq(invoices.orderId, filters.orderId))
  if (filters.query) {
    const pattern = `%${filters.query}%`
    conditions.push(
      or(
        ilike(invoices.number, pattern),
        ilike(invoices.buyerName, pattern),
        ilike(invoices.buyerPhone, pattern),
        ilike(orders.code, pattern),
        ilike(orders.title, pattern),
      ),
    )
  }
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const [countRow] = await deps.db
    .select({ value: count() })
    .from(invoices)
    .innerJoin(orders, eq(invoices.orderId, orders.id))
    .leftJoin(users, eq(orders.userId, users.id))
    .where(whereClause)

  const rows = await deps.db
    .select({
      invoice: invoices,
      orderId: orders.id,
      orderCode: orders.code,
      orderTitle: orders.title,
      orderTotal: orders.total,
      customerId: users.id,
      customerPhone: users.phone,
      customerFullName: users.fullName,
    })
    .from(invoices)
    .innerJoin(orders, eq(invoices.orderId, orders.id))
    .leftJoin(users, eq(orders.userId, users.id))
    .where(whereClause)
    .orderBy(desc(invoices.createdAt))
    .limit(filters.pageSize)
    .offset((filters.page - 1) * filters.pageSize)

  return {
    items: rows.map((row) =>
      toAdminInvoice({
        invoice: row.invoice,
        orderId: row.orderId,
        orderCode: row.orderCode,
        orderTitle: row.orderTitle,
        orderTotal: Number(row.orderTotal),
        customerId: row.customerId,
        customerPhone: row.customerPhone,
        customerFullName: row.customerFullName,
      }),
    ),
    total: Number(countRow?.value ?? 0),
    page: filters.page,
    pageSize: filters.pageSize,
  }
}

export async function listInvoicesForCustomer(
  deps: AppDeps,
  auth: AuthContext,
  filters: InvoiceListQuery,
): Promise<{ items: AdminInvoice[]; total: number; page: number; pageSize: number }> {
  return queryInvoiceList(deps, filters, auth.user.id)
}

export async function listInvoicesForAdmin(
  deps: AppDeps,
  filters: InvoiceListQuery,
): Promise<{ items: AdminInvoice[]; total: number; page: number; pageSize: number }> {
  return queryInvoiceList(deps, filters)
}

export async function createInvoiceByAdmin(
  deps: AppDeps,
  input: InvoiceCreateInput,
  auth?: AuthContext,
): Promise<InvoiceDetail> {
  const [order] = await deps.db.select().from(orders).where(eq(orders.id, input.orderId)).limit(1)
  if (!order) throw new NotFoundError('سفارش موردنظر پیدا نشد.')
  if (order.status === 'cancelled') {
    throw new ConflictError('order_cancelled', 'برای سفارش لغوشده امکان صدور فاکتور وجود ندارد.')
  }
  const [existing] = await deps.db
    .select({ id: invoices.id })
    .from(invoices)
    .where(and(eq(invoices.orderId, order.id), sql`${invoices.status} <> 'void'`))
    .limit(1)
  if (existing) {
    throw new ConflictError('invoice_already_exists', 'برای این سفارش یک فاکتور فعال وجود دارد.')
  }

  const now = new Date()
  const items: InvoiceLineInput[] = input.items
    ? input.items.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      }))
    : await deriveOrderLineItems(deps.db, order)
  const taxRate = input.taxRate ?? deps.config.INVOICE_TAX_RATE
  const dueAt = input.dueAt
    ? new Date(input.dueAt)
    : new Date(now.getTime() + deps.config.INVOICE_DUE_DAYS * 24 * 60 * 60 * 1000)
  const amount = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
  const paidTotal = await getOrderPaidTotal(deps.db, order.id)
  const fullyPaid = amount > 0 && paidTotal >= amount

  let result: { invoice: InvoiceRow; jobId: string | null; eventRow: Awaited<ReturnType<typeof insertOrderEvent>> }
  try {
    result = await deps.db.transaction(async (tx) => {
      const invoice = await createInvoiceRecordTx(tx, deps, {
        order,
        items,
        taxRate,
        status: fullyPaid ? 'paid' : 'issued',
        issuedAt: now,
        dueAt,
        paidAt: fullyPaid ? now : null,
      })
      const jobId = await enqueueDocumentJob(tx, 'invoice', invoice.id, deps.config.DOCUMENT_JOB_MAX_ATTEMPTS)
      const eventRow = await insertOrderEvent(tx, {
        orderId: order.id,
        type: 'invoice_issued',
        actorUserId: auth?.user.id ?? null,
        metadata: {
          invoiceId: invoice.id,
          number: invoice.number,
          amount: Number(invoice.amount),
          manual: true,
        },
      })
      return { invoice, jobId, eventRow }
    })
  } catch (error) {
    if (hasDatabaseErrorCode(error, '23505')) {
      throw new ConflictError('invoice_already_exists', 'برای این سفارش یک فاکتور فعال وجود دارد.')
    }
    throw error
  }

  await publishOrderEvent(deps, result.eventRow)
  await notifyOrderCustomer(deps, order.id, {
    type: 'invoice',
    title: 'فاکتور جدید صادر شد',
    body: `فاکتور ${result.invoice.number} برای سفارش ${order.code} صادر شد.`,
    href: `/account/orders/${order.id}`,
    metadata: { invoiceId: result.invoice.id, orderId: order.id, number: result.invoice.number },
  }).catch(() => null)
  await generateInvoiceDocumentForJob(deps, result.invoice, result.jobId).catch(() => null)
  const [reloaded] = await deps.db.select().from(invoices).where(eq(invoices.id, result.invoice.id)).limit(1)
  return loadInvoiceDetailByRow(deps, reloaded ?? result.invoice)
}

export async function getInvoiceDetailForAdmin(deps: AppDeps, id: string): Promise<InvoiceDetail> {
  return loadInvoiceDetailByRow(deps, await findInvoiceById(deps, id))
}

export async function downloadInvoiceForAdmin(deps: AppDeps, id: string): Promise<FileDownloadResponse> {
  return downloadInvoice(deps, await findInvoiceById(deps, id))
}

export async function regenerateInvoiceDocument(deps: AppDeps, id: string): Promise<InvoiceDetail> {
  const invoice = await findInvoiceById(deps, id)
  const document = await ensureInvoiceDocument(deps, invoice, { force: true })
  if (!document) {
    throw new ServiceUnavailableError(
      'invoice_document_unavailable',
      'تولید و ذخیره فایل فاکتور در حال حاضر ممکن نیست. لطفاً کمی بعد دوباره تلاش کنید.',
    )
  }
  const [reloaded] = await deps.db.select().from(invoices).where(eq(invoices.id, id)).limit(1)
  return loadInvoiceDetailByRow(deps, reloaded ?? invoice)
}

export async function voidInvoice(deps: AppDeps, id: string, auth?: AuthContext): Promise<InvoiceDetail> {
  const invoice = await findInvoiceById(deps, id)
  if (invoice.status === 'paid') {
    throw new ConflictError('invoice_paid_locked', 'فاکتور پرداخت‌شده قابل ابطال نیست.')
  }
  if (invoice.status !== 'void') {
    const eventRow = await deps.db.transaction(async (tx) => {
      await tx.update(invoices).set({ status: 'void' }).where(eq(invoices.id, invoice.id))
      return insertOrderEvent(tx, {
        orderId: invoice.orderId,
        type: 'invoice_voided',
        actorUserId: auth?.user.id ?? null,
        metadata: { invoiceId: invoice.id, number: invoice.number },
      })
    })
    await publishOrderEvent(deps, eventRow)
    await notifyOrderCustomer(deps, invoice.orderId, {
      type: 'invoice',
      title: 'فاکتور باطل شد',
      body: `فاکتور ${invoice.number} باطل شد.`,
      href: `/account/orders/${invoice.orderId}`,
      metadata: { invoiceId: invoice.id, number: invoice.number },
    }).catch(() => null)
  }
  const [reloaded] = await deps.db.select().from(invoices).where(eq(invoices.id, id)).limit(1)
  return loadInvoiceDetailByRow(deps, reloaded ?? invoice)
}
