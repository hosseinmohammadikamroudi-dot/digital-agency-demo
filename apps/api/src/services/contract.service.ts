import {
  type Contract,
  type ContractCreateInput,
  type ContractDetail,
  type ContractEvent,
  type ContractListItem,
  type ContractListQuery,
  type ContractSignOtpRequestInput,
  type ContractSignOtpResponse,
  type ContractUpdateInput,
  type FileDownloadResponse,
  type OrderCustomer,
} from '@agency/shared'
import { createHash } from 'node:crypto'
import { and, asc, count, desc, eq, ilike, or, type SQL } from 'drizzle-orm'
import {
  contractEvents,
  contracts,
  orderLineItems,
  orders,
  users,
  type ContractEventRow,
  type ContractRow,
  type OrderRow,
} from '../db/schema'
import { generateOtpCode, generateStorageKey, hashOtpCode, safeCompareHex } from '../lib/crypto'
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  ServiceUnavailableError,
  TooManyRequestsError,
} from '../lib/errors'
import { formatToman } from '../lib/jalali'
import type { AuthContext, RequestMeta } from './auth.service'
import { hasPermission } from './auth.service'
import type { AppDeps } from './context'
import { renderContractHtml } from './contractDocument'
import { completeDocumentJob, enqueueDocumentJob, scheduleDocumentFailure } from './document-queue.service'
import { notifyAdmins, notifyOrderCustomer } from './notifications.service'
import { insertOrderEvent, publishOrderEvent, recordOrderEvent } from './order-events.service'

function iso(date: Date): string {
  return date.toISOString()
}

function isoNullable(date: Date | null): string | null {
  return date ? date.toISOString() : null
}

export function toContractDto(row: ContractRow): Contract {
  return {
    id: row.id,
    orderId: row.orderId,
    title: row.title,
    status: row.status,
    body: row.body,
    contentHash: row.contentHash,
    signatureMethod: row.signatureMethod,
    signerName: row.signerName,
    signerPhone: row.signerPhone,
    pdfAvailable: Boolean(row.pdfKey),
    pdfStatus: row.pdfStatus,
    pdfError: row.pdfError,
    templateVersion: row.templateVersion,
    pdfGeneratedAt: isoNullable(row.pdfGeneratedAt),
    signedAt: isoNullable(row.signedAt),
    sentAt: isoNullable(row.sentAt),
    cancelledAt: isoNullable(row.cancelledAt),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  }
}

function toContractEventDto(row: ContractEventRow): ContractEvent {
  return {
    id: row.id,
    type: row.type,
    actorUserId: row.actorUserId,
    ip: row.ip,
    userAgent: row.userAgent,
    metadata: row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata) ? row.metadata : {},
    createdAt: iso(row.createdAt),
  }
}

function normalizeSnapshot(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
}

function toContractDetail(row: ContractRow, eventRows: ContractEventRow[]): ContractDetail {
  return {
    ...toContractDto(row),
    snapshot: normalizeSnapshot(row.snapshot),
    signerIp: row.signerIp,
    signerUserAgent: row.signerUserAgent,
    events: eventRows.map(toContractEventDto),
  }
}

export function computeContractHash(input: {
  title: string
  body: string | null
  snapshot: Record<string, unknown>
}): string {
  const payload = JSON.stringify({
    title: input.title,
    body: input.body ?? '',
    snapshot: input.snapshot,
  })
  return createHash('sha256').update(payload).digest('hex')
}

type ContractSnapshot = {
  order: {
    id: string
    code: string
    title: string
    total: number
    monthly: number
    services: string[]
    planLabel: string
    createdAt: string
  }
  customer: { name: string; phone: string }
  business: {
    name: string
    industry: string
    audience: string
    goal: string
    notes: string
  }
  lineItems: { label: string; amount: number }[]
  createdAt: string
}

async function loadOrderSnapshot(deps: AppDeps, order: OrderRow): Promise<ContractSnapshot> {
  const lineRows = await deps.db
    .select()
    .from(orderLineItems)
    .where(eq(orderLineItems.orderId, order.id))
    .orderBy(asc(orderLineItems.sortOrder))
  let customerName = order.businessName || 'مشتری'
  let customerPhone = ''
  if (order.userId) {
    const [user] = await deps.db.select().from(users).where(eq(users.id, order.userId)).limit(1)
    if (user) {
      customerName = user.companyName?.trim() || user.fullName?.trim() || order.businessName || 'مشتری'
      customerPhone = user.phone
    }
  }
  return {
    order: {
      id: order.id,
      code: order.code,
      title: order.title,
      total: Number(order.total),
      monthly: Number(order.monthly),
      services: Array.isArray(order.services) ? order.services : [],
      planLabel: order.planLabel,
      createdAt: iso(order.createdAt),
    },
    customer: { name: customerName, phone: customerPhone },
    business: {
      name: order.businessName,
      industry: order.businessIndustry,
      audience: order.businessAudience,
      goal: order.businessGoal,
      notes: order.businessNotes,
    },
    lineItems: lineRows.map((row) => ({ label: row.label, amount: Number(row.amount) })),
    createdAt: new Date().toISOString(),
  }
}

export function buildDefaultContractBody(snapshot: Record<string, unknown>): string {
  const data = snapshot as Partial<ContractSnapshot>
  const customerName = data.customer?.name || 'کارفرما'
  const orderTitle = data.order?.title || 'خدمات فناوری اطلاعات'
  const total = Number(data.order?.total ?? 0)
  const monthly = Number(data.order?.monthly ?? 0)
  const lines = (data.lineItems ?? []).map((item) => `• ${item.label}: ${formatToman(Number(item.amount))}`).join('\n')

  return `این قرارداد بین آژانس دیجیتال (مجری) و ${customerName} (کارفرما) به شرح زیر منعقد می‌شود.

ماده ۱ — موضوع قرارداد
موضوع این قرارداد ارائه خدمات «${orderTitle}» بر اساس سفارش ثبت‌شده در پلتفرم است. دامنه خدمات:
${lines || `• ${orderTitle}`}

ماده ۲ — مدت اجرا و تحویل
مدت اجرای پروژه بر اساس زمان‌بندی مورد توافق طرفین و پس از تأمین محتوا و دسترسی‌های لازم توسط کارفرما محاسبه می‌شود. تغییرات در دامنه خدمات که خارج از شرح خدمات این قرارداد باشد، نیازمند توافق کتبی و برآورد جداگانه است.

ماده ۳ — مبلغ قرارداد و پرداخت
مبلغ کل این قرارداد ${formatToman(total)}${monthly > 0 ? ` و هزینه ماهانه پشتیبانی ${formatToman(monthly)}` : ''} است. پرداخت‌ها از طریق درگاه‌های پشتیبانی‌شده پلتفرم یا تسویه‌های تأییدشده انجام می‌شود و رسید پرداخت مبنای تسویه است.

ماده ۴ — تعهدات مجری
مجری متعهد می‌شود خدمات را با رعایت اصول حرفه‌ای، کیفیت متعارف و طبق شرح خدمات ارائه کند و اطلاعات محرمانه کارفرما را جز در موارد قانونی افشا نکند.

ماده ۵ — تعهدات کارفرما
کارفرما متعهد است محتوا، دسترسی‌ها، هویت بصری و اطلاعات لازم برای اجرای پروژه را در زمان مقرر در اختیار مجری قرار دهد و بازخوردهای خود را در بازه‌های توافقی اعلام کند.

ماده ۶ — مالکیت معنوی و منابع
پس از تسویه کامل مبلغ قرارداد، حقوق بهره‌برداری از خروجی‌های اختصاصی پروژه به کارفرما منتقل می‌شود. لایسنس‌ها، ابزارها و کتابخانه‌های شخص ثالث مشمول شرایط مجوز خود هستند.

ماده ۷ — فسخ و لغو
هر یک از طرفین در صورت نقض اساسی تعهدات طرف دیگر و عدم رفع آن در مهلت معقول متعارف می‌تواند قرارداد را فسخ کند. آثار مالی خدمات انجام‌شده تا تاریخ فسخ بر عهده کارفرما است.

ماده ۸ — حل اختلاف
اختلافات ناشی از این قرارداد ابتدا از طریق مذاکره حل می‌شود و در صورت عدم توافق، مطابق قوانین جمهوری اسلامی ایران و از طریق مراجع صالح رسیدگی می‌شود.

ماده ۹ — امضای الکترونیکی
این قرارداد به صورت الکترونیکی و از طریق پلتفرم قابل امضا است. امضای این سند با کد یکبارمصرف پیامکی (SMS OTP) انجام می‌شود و از نوع امضای الکترونیکی ساده است. طرفین با آگاهی کامل از ماهیت این امضا، آن را معتبر و قابل استناد می‌دانند. نسخه امضاشده و اثر انگشت محتوای قرارداد در پلتفرم ثبت و نگهداری می‌شود.`
}

async function logContractEvent(
  deps: AppDeps,
  contractId: string,
  type: string,
  options: {
    actorUserId?: string | null
    ip?: string | null
    userAgent?: string | null
    metadata?: Record<string, unknown>
  } = {},
): Promise<void> {
  await deps.db.insert(contractEvents).values({
    contractId,
    type,
    actorUserId: options.actorUserId ?? null,
    ip: options.ip ?? null,
    userAgent: options.userAgent ?? null,
    metadata: options.metadata ?? {},
  })
}

export async function findContractById(deps: AppDeps, id: string): Promise<ContractRow> {
  const [row] = await deps.db.select().from(contracts).where(eq(contracts.id, id)).limit(1)
  if (!row) throw new NotFoundError('قرارداد موردنظر پیدا نشد.')
  return row
}

async function loadContractEvents(deps: AppDeps, contractId: string): Promise<ContractEventRow[]> {
  return deps.db
    .select()
    .from(contractEvents)
    .where(eq(contractEvents.contractId, contractId))
    .orderBy(asc(contractEvents.createdAt))
}

async function loadContractDetail(deps: AppDeps, row: ContractRow): Promise<ContractDetail> {
  const events = await loadContractEvents(deps, row.id)
  return toContractDetail(row, events)
}

async function findContractWithOrder(deps: AppDeps, id: string): Promise<{ contract: ContractRow; order: OrderRow }> {
  const [row] = await deps.db
    .select({ contract: contracts, order: orders })
    .from(contracts)
    .innerJoin(orders, eq(contracts.orderId, orders.id))
    .where(eq(contracts.id, id))
    .limit(1)
  if (!row) throw new NotFoundError('قرارداد موردنظر پیدا نشد.')
  return row
}

function assertContractAccess(auth: AuthContext, order: OrderRow): void {
  if (hasPermission(auth, 'contracts')) return
  if (order.userId !== auth.user.id) {
    throw new NotFoundError('قرارداد موردنظر پیدا نشد.')
  }
}

export async function getContractForAuth(deps: AppDeps, auth: AuthContext, id: string): Promise<ContractDetail> {
  const { contract, order } = await findContractWithOrder(deps, id)
  assertContractAccess(auth, order)
  return loadContractDetail(deps, contract)
}

export type ContractDocumentInfo = { key: string; format: 'pdf' | 'html' }

export async function ensureContractDocument(
  deps: AppDeps,
  contract: ContractRow,
  options: { force?: boolean; actorUserId?: string | null } = {},
): Promise<ContractDocumentInfo | null> {
  const staleSignedPreview = contract.status === 'signed' && contract.pdfStatus !== 'ready'
  if (!options.force && contract.pdfKey && !staleSignedPreview) {
    if (contract.pdfStatus !== 'ready' || contract.pdfError) {
      await deps.db.update(contracts).set({ pdfStatus: 'ready', pdfError: null }).where(eq(contracts.id, contract.id))
    }
    return { key: contract.pdfKey, format: contract.pdfKey.endsWith('.html') ? 'html' : 'pdf' }
  }
  const detail = await loadContractDetail(deps, contract)
  const html = renderContractHtml(detail)
  const slug = contract.id.slice(0, 8)

  let payload: Uint8Array | string = html
  let format: 'pdf' | 'html' = 'html'
  let contentType = 'text/html; charset=utf-8'
  if (deps.pdfRenderer.isAvailable()) {
    try {
      const pdf = await deps.pdfRenderer.render({ html, filename: `contract-${slug}.pdf` })
      payload = pdf
      format = 'pdf'
      contentType = 'application/pdf'
    } catch {
      // Fallback to printable HTML below.
    }
  }

  const extension = format === 'pdf' ? 'pdf' : 'html'
  const fileName = `contract-${slug}.${extension}`
  const key = `contracts/${contract.id}/${generateStorageKey(undefined, fileName).split('/').pop()}`
  try {
    await deps.storage.putObject({ key, body: payload, contentType })
  } catch {
    await deps.db
      .update(contracts)
      .set({ pdfStatus: 'unavailable', pdfError: 'storage_unavailable', updatedAt: new Date() })
      .where(eq(contracts.id, contract.id))
    return null
  }
  const now = new Date()
  await deps.db
    .update(contracts)
    .set({ pdfKey: key, pdfGeneratedAt: now, pdfStatus: 'ready', pdfError: null, updatedAt: now })
    .where(eq(contracts.id, contract.id))
  await logContractEvent(deps, contract.id, 'pdf_generated', {
    actorUserId: options.actorUserId ?? null,
    metadata: { format },
  })
  return { key, format }
}

export async function generateContractDocumentForJob(
  deps: AppDeps,
  contract: ContractRow,
  jobId: string | null,
  options: { force?: boolean; actorUserId?: string | null } = {},
): Promise<ContractDocumentInfo | null> {
  const force = options.force ?? contract.status === 'signed'
  const document = await ensureContractDocument(deps, contract, { ...options, force })
  if (document) {
    await completeDocumentJob(deps.db, jobId)
    await recordOrderEvent(deps, {
      orderId: contract.orderId,
      type: 'document_generated',
      metadata: { entityType: 'contract', entityId: contract.id, format: document.format, jobId },
    }).catch(() => null)
    return document
  }
  await scheduleDocumentFailure(deps.db, {
    jobId,
    entityType: 'contract',
    entityId: contract.id,
    error: 'document_generation_unavailable',
    backoffSeconds: deps.config.DOCUMENT_JOB_BACKOFF_SECONDS,
  })
  return null
}

async function downloadContract(
  deps: AppDeps,
  contract: ContractRow,
  options: { force?: boolean; actorUserId?: string | null } = {},
): Promise<FileDownloadResponse> {
  const document = await ensureContractDocument(deps, contract, options)
  if (!document) {
    throw new ServiceUnavailableError(
      'contract_document_unavailable',
      'تولید و ذخیره فایل قرارداد در حال حاضر ممکن نیست. لطفاً کمی بعد دوباره تلاش کنید.',
    )
  }
  const expiresInSeconds = 600
  const extension = document.format === 'pdf' ? 'pdf' : 'html'
  const filename = `contract-${contract.id.slice(0, 8)}.${extension}`
  const url = await deps.storage.createDownloadUrl(document.key, expiresInSeconds, {
    contentDisposition: `attachment; filename="${filename}"`,
    contentType: document.format === 'pdf' ? 'application/pdf' : 'text/html; charset=utf-8',
  })
  return { url, expiresInSeconds, filename, format: document.format }
}

export async function downloadContractForAuth(
  deps: AppDeps,
  auth: AuthContext,
  id: string,
): Promise<FileDownloadResponse> {
  const { contract, order } = await findContractWithOrder(deps, id)
  assertContractAccess(auth, order)
  return downloadContract(deps, contract)
}

type ContractWithOrderRow = {
  contract: ContractRow
  orderId: string
  orderCode: string
  orderTitle: string
  orderTotal: number
  customerId: string | null
  customerPhone: string | null
  customerFullName: string | null
}

function toContractListItem(row: ContractWithOrderRow): ContractListItem {
  const customer: OrderCustomer = {
    id: row.customerId ?? '',
    phone: row.customerPhone ?? '',
    fullName: row.customerFullName,
  }
  return {
    ...toContractDto(row.contract),
    order: {
      id: row.orderId,
      code: row.orderCode,
      title: row.orderTitle,
      total: row.orderTotal,
      customer,
    },
  }
}

async function queryContractList(
  deps: AppDeps,
  filters: ContractListQuery,
  scopeUserId?: string,
): Promise<{ items: ContractListItem[]; total: number; page: number; pageSize: number }> {
  const conditions: SQL[] = []
  if (scopeUserId) conditions.push(eq(orders.userId, scopeUserId))
  if (filters.status) conditions.push(eq(contracts.status, filters.status))
  if (filters.pdfStatus) conditions.push(eq(contracts.pdfStatus, filters.pdfStatus))
  if (filters.orderId) conditions.push(eq(contracts.orderId, filters.orderId))
  if (filters.query) {
    const pattern = `%${filters.query}%`
    const search = or(ilike(contracts.title, pattern), ilike(orders.code, pattern), ilike(orders.title, pattern))
    if (search) conditions.push(search)
  }
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const [countRow] = await deps.db
    .select({ value: count() })
    .from(contracts)
    .innerJoin(orders, eq(contracts.orderId, orders.id))
    .where(whereClause)

  const rows = await deps.db
    .select({
      contract: contracts,
      orderId: orders.id,
      orderCode: orders.code,
      orderTitle: orders.title,
      orderTotal: orders.total,
      customerId: users.id,
      customerPhone: users.phone,
      customerFullName: users.fullName,
    })
    .from(contracts)
    .innerJoin(orders, eq(contracts.orderId, orders.id))
    .leftJoin(users, eq(orders.userId, users.id))
    .where(whereClause)
    .orderBy(desc(contracts.createdAt))
    .limit(filters.pageSize)
    .offset((filters.page - 1) * filters.pageSize)

  return {
    items: rows.map((row) =>
      toContractListItem({
        contract: row.contract,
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

export async function listContractsForCustomer(
  deps: AppDeps,
  auth: AuthContext,
  filters: ContractListQuery,
): Promise<{ items: ContractListItem[]; total: number; page: number; pageSize: number }> {
  return queryContractList(deps, filters, auth.user.id)
}

export async function listContractsForAdmin(
  deps: AppDeps,
  filters: ContractListQuery,
): Promise<{ items: ContractListItem[]; total: number; page: number; pageSize: number }> {
  return queryContractList(deps, filters)
}

export async function createContract(
  deps: AppDeps,
  auth: AuthContext,
  input: ContractCreateInput,
  meta: RequestMeta = {},
): Promise<ContractDetail> {
  const [order] = await deps.db.select().from(orders).where(eq(orders.id, input.orderId)).limit(1)
  if (!order) throw new NotFoundError('سفارش موردنظر پیدا نشد.')
  if (order.status === 'cancelled') {
    throw new ConflictError('order_cancelled', 'برای سفارش لغوشده امکان تنظیم قرارداد وجود ندارد.')
  }
  const snapshot = (await loadOrderSnapshot(deps, order)) as unknown as Record<string, unknown>
  const body = input.body?.trim() || buildDefaultContractBody(snapshot)
  const contentHash = computeContractHash({ title: input.title, body, snapshot })
  const now = new Date()

  const { contract, eventRow } = await deps.db.transaction(async (tx) => {
    const [created] = await tx
      .insert(contracts)
      .values({
        orderId: order.id,
        title: input.title,
        status: 'draft',
        body,
        contentHash,
        snapshot,
        createdBy: auth.user.id,
        updatedAt: now,
      })
      .returning()
    await tx.insert(contractEvents).values({
      contractId: created.id,
      type: 'created',
      actorUserId: auth.user.id,
      ip: meta.ip ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: { contentHash },
    })
    const orderEvent = await insertOrderEvent(tx, {
      orderId: order.id,
      type: 'contract_created',
      actorUserId: auth.user.id,
      metadata: { contractId: created.id, title: created.title, contentHash },
    })
    return { contract: created, eventRow: orderEvent }
  })

  await publishOrderEvent(deps, eventRow)
  return loadContractDetail(deps, contract)
}

export async function updateContract(
  deps: AppDeps,
  auth: AuthContext,
  id: string,
  input: ContractUpdateInput,
  meta: RequestMeta = {},
): Promise<ContractDetail> {
  const contract = await findContractById(deps, id)
  if (contract.status !== 'draft') {
    throw new ConflictError('contract_locked', 'تنها قراردادهای پیش‌نویس قابل ویرایش هستند.')
  }
  const title = input.title ?? contract.title
  const body = input.body ?? contract.body
  const snapshot = normalizeSnapshot(contract.snapshot)
  const contentHash = computeContractHash({ title, body, snapshot })
  const [updated] = await deps.db
    .update(contracts)
    .set({
      title,
      body,
      contentHash,
      pdfKey: null,
      pdfGeneratedAt: null,
      pdfStatus: 'none',
      pdfError: null,
      updatedAt: new Date(),
    })
    .where(eq(contracts.id, contract.id))
    .returning()
  await logContractEvent(deps, contract.id, 'updated', {
    actorUserId: auth.user.id,
    ip: meta.ip ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { contentHash },
  })
  return loadContractDetail(deps, updated)
}

export async function sendContract(
  deps: AppDeps,
  auth: AuthContext,
  id: string,
  meta: RequestMeta = {},
): Promise<ContractDetail> {
  const contract = await findContractById(deps, id)
  if (contract.status === 'signed') {
    throw new ConflictError('contract_signed_locked', 'قرارداد امضاشده قابل تغییر نیست.')
  }
  if (contract.status === 'cancelled') {
    throw new ConflictError('contract_cancelled', 'قرارداد لغوشده قابل ارسال نیست.')
  }
  if (contract.status === 'pending_signature') {
    return loadContractDetail(deps, contract)
  }
  const now = new Date()
  const { updated, eventRow, jobId } = await deps.db.transaction(async (tx) => {
    const [row] = await tx
      .update(contracts)
      .set({ status: 'pending_signature', sentAt: now, updatedAt: now })
      .where(eq(contracts.id, contract.id))
      .returning()
    await tx.insert(contractEvents).values({
      contractId: contract.id,
      type: 'sent',
      actorUserId: auth.user.id,
      ip: meta.ip ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: { contentHash: contract.contentHash },
    })
    const orderEvent = await insertOrderEvent(tx, {
      orderId: contract.orderId,
      type: 'contract_sent',
      actorUserId: auth.user.id,
      metadata: { contractId: contract.id, title: contract.title },
    })
    const documentJobId = await enqueueDocumentJob(tx, 'contract', contract.id, deps.config.DOCUMENT_JOB_MAX_ATTEMPTS)
    return { updated: row, eventRow: orderEvent, jobId: documentJobId }
  })
  await publishOrderEvent(deps, eventRow)
  await notifyOrderCustomer(deps, contract.orderId, {
    type: 'contract',
    title: 'قرارداد آماده امضا است',
    body: `قرارداد «${contract.title}» برای امضای الکترونیکی ارسال شد.`,
    href: '/account/contracts',
    metadata: { contractId: contract.id, orderId: contract.orderId },
  }).catch(() => null)
  await generateContractDocumentForJob(deps, updated, jobId, { actorUserId: auth.user.id }).catch(() => null)
  return loadContractDetail(deps, updated)
}

export async function cancelContract(
  deps: AppDeps,
  auth: AuthContext,
  id: string,
  meta: RequestMeta = {},
): Promise<ContractDetail> {
  const contract = await findContractById(deps, id)
  if (contract.status === 'signed') {
    throw new ConflictError('contract_signed_locked', 'قرارداد امضاشده قابل لغو نیست.')
  }
  if (contract.status === 'cancelled') {
    return loadContractDetail(deps, contract)
  }
  const now = new Date()
  const { updated, eventRow } = await deps.db.transaction(async (tx) => {
    const [row] = await tx
      .update(contracts)
      .set({ status: 'cancelled', cancelledAt: now, updatedAt: now })
      .where(eq(contracts.id, contract.id))
      .returning()
    await tx.insert(contractEvents).values({
      contractId: contract.id,
      type: 'cancelled',
      actorUserId: auth.user.id,
      ip: meta.ip ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: {},
    })
    const orderEvent = await insertOrderEvent(tx, {
      orderId: contract.orderId,
      type: 'contract_cancelled',
      actorUserId: auth.user.id,
      metadata: { contractId: contract.id, title: contract.title },
    })
    return { updated: row, eventRow: orderEvent }
  })
  await publishOrderEvent(deps, eventRow)
  await notifyOrderCustomer(deps, contract.orderId, {
    type: 'contract',
    title: 'قرارداد لغو شد',
    body: `قرارداد «${contract.title}» لغو شد.`,
    href: '/account/contracts',
    metadata: { contractId: contract.id, orderId: contract.orderId },
  }).catch(() => null)
  return loadContractDetail(deps, updated)
}

type StoredSignOtp = {
  codeHash: string
  attempts: number
  signerName: string
}

function parseStoredOtp(raw: string | null): StoredSignOtp | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<StoredSignOtp>
    if (typeof parsed.codeHash !== 'string' || typeof parsed.attempts !== 'number') return null
    return {
      codeHash: parsed.codeHash,
      attempts: parsed.attempts,
      signerName: typeof parsed.signerName === 'string' ? parsed.signerName : '',
    }
  } catch {
    return null
  }
}

async function loadSignableContract(
  deps: AppDeps,
  auth: AuthContext,
  id: string,
): Promise<{ contract: ContractRow; order: OrderRow }> {
  const { contract, order } = await findContractWithOrder(deps, id)
  if (order.userId !== auth.user.id) {
    throw new NotFoundError('قرارداد موردنظر پیدا نشد.')
  }
  return { contract, order }
}

export async function requestContractSignOtp(
  deps: AppDeps,
  auth: AuthContext,
  id: string,
  input: ContractSignOtpRequestInput,
  meta: RequestMeta = {},
): Promise<ContractSignOtpResponse> {
  const { contract } = await loadSignableContract(deps, auth, id)
  if (contract.status === 'signed') {
    throw new ConflictError('contract_signed_locked', 'این قرارداد قبلاً امضا شده است.')
  }
  if (contract.status !== 'pending_signature') {
    throw new ConflictError('contract_not_pending', 'این قرارداد در وضعیت انتظار امضا نیست.')
  }
  const { config, redis, keys } = deps
  const cooldownKey = keys.contractSignCooldown(contract.id, auth.user.id)
  const existingCooldown = await redis.ttl(cooldownKey)
  if (existingCooldown > 0) {
    throw new TooManyRequestsError('otp_cooldown', 'کد تأیید قبلاً ارسال شده است. لطفاً کمی صبر کنید.', {
      retryAfterSeconds: existingCooldown,
    })
  }
  const cooldownResult = await redis.set(cooldownKey, '1', 'EX', config.OTP_RESEND_COOLDOWN_SECONDS, 'NX')
  if (cooldownResult !== 'OK') {
    const ttl = await redis.ttl(cooldownKey)
    throw new TooManyRequestsError('otp_cooldown', 'کد تأیید قبلاً ارسال شده است. لطفاً کمی صبر کنید.', {
      retryAfterSeconds: Math.max(ttl, 0),
    })
  }

  const code = generateOtpCode()
  const scope = `${contract.id}:${auth.user.id}`
  const signerName = input.fullName?.trim() || auth.user.fullName?.trim() || 'امضاکننده'
  const stored: StoredSignOtp = { codeHash: hashOtpCode(scope, code), attempts: 0, signerName }
  const codeKey = keys.contractSignOtp(contract.id, auth.user.id)
  await redis.set(codeKey, JSON.stringify(stored), 'EX', config.OTP_TTL_SECONDS)

  const minutes = Math.max(1, Math.round(config.OTP_TTL_SECONDS / 60))
  try {
    await deps.sms.sendOtp({
      phone: auth.user.phone,
      code,
      text: `کد تأیید امضای قرارداد «${contract.title}»: ${code}\nاین کد تا ${minutes} دقیقه معتبر است.`,
      ttlSeconds: config.OTP_TTL_SECONDS,
    })
  } catch (error) {
    await redis.del(codeKey, cooldownKey)
    throw error
  }

  await logContractEvent(deps, contract.id, 'otp_requested', {
    actorUserId: auth.user.id,
    ip: meta.ip ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { channel: 'sms' },
  })

  return {
    ok: true,
    expiresInSeconds: config.OTP_TTL_SECONDS,
    resendAfterSeconds: config.OTP_RESEND_COOLDOWN_SECONDS,
    ...(config.EXPOSE_OTP_IN_DEV ? { devCode: code } : {}),
  }
}

export async function confirmContractSign(
  deps: AppDeps,
  auth: AuthContext,
  id: string,
  input: { code: string },
  meta: RequestMeta = {},
): Promise<ContractDetail> {
  const { contract } = await loadSignableContract(deps, auth, id)
  if (contract.status === 'signed') {
    throw new ConflictError('contract_signed_locked', 'این قرارداد قبلاً امضا شده است.')
  }
  if (contract.status !== 'pending_signature') {
    throw new ConflictError('contract_not_pending', 'این قرارداد در وضعیت انتظار امضا نیست.')
  }
  const { config, redis, keys } = deps
  const codeKey = keys.contractSignOtp(contract.id, auth.user.id)
  const stored = parseStoredOtp(await redis.get(codeKey))
  if (!stored) {
    throw new BadRequestError('otp_expired', 'کد تأیید منقضی شده است. لطفاً کد جدید دریافت کنید.')
  }
  if (stored.attempts >= config.OTP_MAX_ATTEMPTS) {
    await redis.del(codeKey)
    throw new TooManyRequestsError(
      'otp_too_many_attempts',
      'تعداد تلاش‌های نادرست بیش از حد مجاز است. لطفاً کد جدید دریافت کنید.',
    )
  }
  const scope = `${contract.id}:${auth.user.id}`
  const providedHash = hashOtpCode(scope, input.code)
  if (!safeCompareHex(providedHash, stored.codeHash)) {
    const attempts = stored.attempts + 1
    if (attempts >= config.OTP_MAX_ATTEMPTS) {
      await redis.del(codeKey)
      throw new TooManyRequestsError(
        'otp_too_many_attempts',
        'تعداد تلاش‌های نادرست بیش از حد مجاز است. لطفاً کد جدید دریافت کنید.',
      )
    }
    const ttl = await redis.ttl(codeKey)
    await redis.set(codeKey, JSON.stringify({ ...stored, attempts }), 'EX', Math.max(ttl, 1))
    throw new BadRequestError('otp_invalid', 'کد تأیید نادرست است.', {
      remainingAttempts: config.OTP_MAX_ATTEMPTS - attempts,
    })
  }

  await redis.del(codeKey, keys.contractSignCooldown(contract.id, auth.user.id))
  const now = new Date()
  const snapshot = normalizeSnapshot(contract.snapshot)
  const contentHash = computeContractHash({ title: contract.title, body: contract.body, snapshot })
  const { signed, eventRow, jobId } = await deps.db.transaction(async (tx) => {
    const [updated] = await tx
      .update(contracts)
      .set({
        status: 'signed',
        signedAt: now,
        signatureMethod: 'sms_otp',
        signerName: stored.signerName || auth.user.fullName || 'امضاکننده',
        signerPhone: auth.user.phone,
        signerIp: meta.ip ?? null,
        signerUserAgent: meta.userAgent ?? null,
        contentHash,
        updatedAt: now,
      })
      .where(eq(contracts.id, contract.id))
      .returning()
    await tx.insert(contractEvents).values({
      contractId: contract.id,
      type: 'signed',
      actorUserId: auth.user.id,
      ip: meta.ip ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: {
        method: 'sms_otp',
        contentHash,
        signerName: stored.signerName || auth.user.fullName || 'امضاکننده',
      },
    })
    const orderEvent = await insertOrderEvent(tx, {
      orderId: contract.orderId,
      type: 'contract_signed',
      actorUserId: auth.user.id,
      metadata: {
        contractId: contract.id,
        title: contract.title,
        contentHash,
        signerName: stored.signerName || auth.user.fullName || 'امضاکننده',
      },
    })
    const documentJobId = await enqueueDocumentJob(tx, 'contract', contract.id, deps.config.DOCUMENT_JOB_MAX_ATTEMPTS)
    return { signed: updated, eventRow: orderEvent, jobId: documentJobId }
  })

  await publishOrderEvent(deps, eventRow)
  await notifyOrderCustomer(deps, contract.orderId, {
    type: 'contract',
    title: 'قرارداد امضا شد',
    body: `قرارداد «${contract.title}» با موفقیت امضا شد.`,
    href: '/account/contracts',
    metadata: { contractId: contract.id, orderId: contract.orderId },
  }).catch(() => null)
  await notifyAdmins(deps, 'contracts', {
    type: 'contract',
    title: 'قرارداد امضا شد',
    body: `قرارداد «${contract.title}» توسط مشتری امضا شد.`,
    href: '/admin/contracts',
    metadata: { contractId: contract.id, orderId: contract.orderId },
  }).catch(() => null)
  await generateContractDocumentForJob(deps, signed, jobId, {
    force: true,
    actorUserId: auth.user.id,
  }).catch(() => null)
  const fresh = await findContractById(deps, contract.id)
  return loadContractDetail(deps, fresh)
}

export async function downloadContractForAdmin(
  deps: AppDeps,
  auth: AuthContext,
  id: string,
): Promise<FileDownloadResponse> {
  const contract = await findContractById(deps, id)
  return downloadContract(deps, contract, { actorUserId: auth.user.id })
}

export async function regenerateContractDocument(
  deps: AppDeps,
  auth: AuthContext,
  id: string,
): Promise<ContractDetail> {
  const contract = await findContractById(deps, id)
  const document = await ensureContractDocument(deps, contract, { force: true, actorUserId: auth.user.id })
  if (!document) {
    throw new ServiceUnavailableError(
      'contract_document_unavailable',
      'تولید و ذخیره فایل قرارداد در حال حاضر ممکن نیست. لطفاً کمی بعد دوباره تلاش کنید.',
    )
  }
  return loadContractDetail(deps, await findContractById(deps, contract.id))
}

export async function getContractDetailForAdmin(deps: AppDeps, id: string): Promise<ContractDetail> {
  return loadContractDetail(deps, await findContractById(deps, id))
}

export async function verifyContractByHash(
  deps: AppDeps,
  hash: string,
): Promise<{
  valid: boolean
  contract: {
    id: string
    title: string
    status: ContractRow['status']
    contentHash: string
    signedAt: string | null
    signerName: string | null
    createdAt: string
  } | null
}> {
  const normalized = hash.trim().toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(normalized)) {
    return { valid: false, contract: null }
  }
  const [row] = await deps.db
    .select()
    .from(contracts)
    .where(and(eq(contracts.contentHash, normalized), eq(contracts.status, 'signed')))
    .limit(1)
  if (!row || !row.contentHash) {
    return { valid: false, contract: null }
  }
  return {
    valid: true,
    contract: {
      id: row.id,
      title: row.title,
      status: row.status,
      contentHash: row.contentHash,
      signedAt: isoNullable(row.signedAt),
      signerName: row.signerName,
      createdAt: iso(row.createdAt),
    },
  }
}
