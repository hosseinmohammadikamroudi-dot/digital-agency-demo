import {
  EMPTY_BUSINESS,
  ORDER_STATUS_LABELS,
  quoteToLineItems,
  type AnswerMap,
  type Budget,
  type BusinessInfo,
  type FileDownloadResponse,
  type Order,
  type OrderCreateInput,
  type OrderCustomer,
  type OrderFile,
  type OrderMessage,
  type OrderStatusUpdate,
  type OrderSummary,
  type PresignUploadInput,
  type PresignUploadResponse,
  type Question,
  type Quote,
  type ServiceId,
  type Urgency,
} from '@agency/shared'
import { and, asc, count, desc, eq, inArray } from 'drizzle-orm'
import type { Database } from '../db/client'
import {
  contracts,
  estimates,
  invoices,
  orderAnswers,
  orderFiles,
  orderLineItems,
  orderMessages,
  orderMilestones,
  orders,
  payments,
  users,
  type OrderRow,
} from '../db/schema'
import { generatePublicCode, generateStorageKey } from '../lib/crypto'
import { ConflictError, NotFoundError } from '../lib/errors'
import { hasPermission, type AuthContext } from './auth.service'
import { calculateQuoteFromCatalog, getCatalog, resolveAnswerRows } from './catalog.service'
import type { AppDeps } from './context'
import { findEstimate } from './estimates.service'

const DEFAULT_NEXT_ACTION = 'کارشناس ما تا یک روز کاری برای هماهنگی جلسه اولیه با شما تماس می‌گیرد.'

function iso(date: Date): string {
  return date.toISOString()
}

function isoNullable(date: Date | null): string | null {
  return date ? date.toISOString() : null
}

function defaultMilestones(): {
  title: string
  detail: string
  status: 'pending' | 'active' | 'done'
  dateLabel: string
  sortOrder: number
}[] {
  return [
    {
      title: 'ثبت سفارش و بررسی اولیه',
      detail: 'درخواست شما ثبت شد و توسط تیم فروش بررسی می‌شود.',
      status: 'done',
      dateLabel: 'امروز',
      sortOrder: 0,
    },
    {
      title: 'جلسه کشف و تحلیل نیازها',
      detail: 'جزئیات پروژه در جلسه با کارشناس مشخص می‌شود.',
      status: 'active',
      dateLabel: '۱ تا ۳ روز آینده',
      sortOrder: 1,
    },
    {
      title: 'طراحی، اجرا و بازبینی',
      detail: 'مراحل اجرایی طبق زمان‌بندی توافقی پیش می‌رود.',
      status: 'pending',
      dateLabel: 'طبق قرارداد',
      sortOrder: 2,
    },
    {
      title: 'تحویل، آموزش و شروع پشتیبانی',
      detail: 'نسخه نهایی تحویل و مستندات ارائه می‌شود.',
      status: 'pending',
      dateLabel: 'پایان پروژه',
      sortOrder: 3,
    },
  ]
}

function toSummary(row: OrderRow, customer: OrderCustomer): OrderSummary {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    status: row.status,
    progress: row.progress,
    planSlug: row.planSlug,
    planLabel: row.planLabel,
    budget: row.budget as Budget,
    urgency: row.urgency,
    services: Array.isArray(row.services) ? row.services : [],
    customer,
    total: Number(row.total),
    monthly: Number(row.monthly),
    paidTotal: 0,
    dueTotal: Number(row.total),
    nextAction: row.nextAction,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
    completedAt: isoNullable(row.completedAt),
  }
}

function toMessage(row: typeof orderMessages.$inferSelect): OrderMessage {
  return {
    id: row.id,
    sender: row.sender,
    body: row.body,
    authorUserId: row.authorUserId,
    createdAt: iso(row.createdAt),
  }
}

function toFile(row: typeof orderFiles.$inferSelect): OrderFile {
  return {
    id: row.id,
    name: row.name,
    mimeType: row.mimeType,
    size: row.size,
    storageKey: row.storageKey,
    status: row.status,
    createdAt: iso(row.createdAt),
  }
}

function toOrderDto(
  row: OrderRow,
  customer: OrderCustomer,
  details: {
    lineItems: (typeof orderLineItems.$inferSelect)[]
    answers: (typeof orderAnswers.$inferSelect)[]
    milestones: (typeof orderMilestones.$inferSelect)[]
    messages: (typeof orderMessages.$inferSelect)[]
    files: (typeof orderFiles.$inferSelect)[]
    paymentRows: (typeof payments.$inferSelect)[]
    invoiceRows: (typeof invoices.$inferSelect)[]
    contractRows: (typeof contracts.$inferSelect)[]
  },
): Order {
  const business: BusinessInfo = {
    ...EMPTY_BUSINESS,
    name: row.businessName,
    industry: row.businessIndustry,
    audience: row.businessAudience,
    goal: row.businessGoal,
    currentSite: row.currentSite,
    notes: row.businessNotes,
  }
  const total = Number(row.total)
  const paidTotal = details.paymentRows
    .filter((payment) => payment.status === 'paid')
    .reduce((sum, payment) => sum + Number(payment.amount), 0)
  return {
    ...toSummary(row, customer),
    total,
    paidTotal,
    dueTotal: Math.max(0, total - paidTotal),
    business,
    lineItems: details.lineItems.map((line) => ({
      id: line.lineKey,
      label: line.label,
      amount: Number(line.amount),
    })),
    answers: details.answers.map((answer) => ({
      serviceId: answer.serviceId,
      questionId: answer.questionId,
      label: answer.label,
      value: answer.value,
    })),
    milestones: details.milestones.map((milestone) => ({
      id: milestone.id,
      title: milestone.title,
      detail: milestone.detail,
      status: milestone.status,
      dateLabel: milestone.dateLabel,
      sortOrder: milestone.sortOrder,
    })),
    messages: details.messages.map(toMessage),
    files: details.files.map(toFile),
    payments: details.paymentRows.map(toPaymentDto),
    invoices: details.invoiceRows.map((invoice) => ({
      id: invoice.id,
      orderId: invoice.orderId,
      number: invoice.number,
      amount: Number(invoice.amount),
      subtotal: Number(invoice.subtotal),
      taxRate: invoice.taxRate,
      taxAmount: Number(invoice.taxAmount),
      status: invoice.status,
      buyerName: invoice.buyerName,
      buyerPhone: invoice.buyerPhone,
      buyerEmail: invoice.buyerEmail,
      buyerAddress: invoice.buyerAddress,
      buyerNationalId: invoice.buyerNationalId,
      buyerEconomicCode: invoice.buyerEconomicCode,
      pdfAvailable: Boolean(invoice.pdfKey),
      pdfGeneratedAt: isoNullable(invoice.pdfGeneratedAt),
      sequenceYear: invoice.sequenceYear,
      sequenceNumber: invoice.sequenceNumber,
      issuedAt: isoNullable(invoice.issuedAt),
      dueAt: isoNullable(invoice.dueAt),
      paidAt: isoNullable(invoice.paidAt),
      createdAt: iso(invoice.createdAt),
    })),
    contracts: details.contractRows.map((contract) => ({
      id: contract.id,
      orderId: contract.orderId,
      title: contract.title,
      status: contract.status,
      body: contract.body,
      contentHash: contract.contentHash,
      signatureMethod: contract.signatureMethod,
      signerName: contract.signerName,
      signerPhone: contract.signerPhone,
      pdfAvailable: Boolean(contract.pdfKey),
      pdfGeneratedAt: isoNullable(contract.pdfGeneratedAt),
      signedAt: isoNullable(contract.signedAt),
      sentAt: isoNullable(contract.sentAt),
      cancelledAt: isoNullable(contract.cancelledAt),
      createdAt: iso(contract.createdAt),
      updatedAt: iso(contract.updatedAt),
    })),
  }
}

export function toPaymentDto(row: typeof payments.$inferSelect) {
  return {
    id: row.id,
    orderId: row.orderId,
    amount: Number(row.amount),
    provider: row.provider,
    status: row.status,
    receipt: row.receipt,
    authority: row.authority,
    installmentNo: row.installmentNo,
    createdAt: iso(row.createdAt),
    paidAt: isoNullable(row.paidAt),
  }
}

export async function findOrderById(db: Database, id: string): Promise<OrderRow | null> {
  const [row] = await db.select().from(orders).where(eq(orders.id, id)).limit(1)
  return row ?? null
}

export async function findOrderForAuth(deps: AppDeps, auth: AuthContext, id: string): Promise<OrderRow> {
  const row = await findOrderById(deps.db, id)
  if (!row) {
    throw new NotFoundError('سفارش موردنظر پیدا نشد.')
  }
  const canManage = hasPermission(auth, 'orders')
  if (!canManage && row.userId !== auth.user.id) {
    throw new NotFoundError('سفارش موردنظر پیدا نشد.')
  }
  return row
}

export async function loadOrderDto(deps: AppDeps, row: OrderRow): Promise<Order> {
  const customerRowsPromise = row.userId
    ? deps.db
        .select({ id: users.id, phone: users.phone, fullName: users.fullName })
        .from(users)
        .where(eq(users.id, row.userId))
        .limit(1)
    : Promise.resolve([] as { id: string; phone: string; fullName: string | null }[])
  const [customerRows, lineItems, answers, milestones, messages, files, paymentRows, invoiceRows, contractRows] =
    await Promise.all([
      customerRowsPromise,
      deps.db
        .select()
        .from(orderLineItems)
        .where(eq(orderLineItems.orderId, row.id))
        .orderBy(asc(orderLineItems.sortOrder)),
      deps.db.select().from(orderAnswers).where(eq(orderAnswers.orderId, row.id)).orderBy(asc(orderAnswers.sortOrder)),
      deps.db
        .select()
        .from(orderMilestones)
        .where(eq(orderMilestones.orderId, row.id))
        .orderBy(asc(orderMilestones.sortOrder)),
      deps.db
        .select()
        .from(orderMessages)
        .where(eq(orderMessages.orderId, row.id))
        .orderBy(asc(orderMessages.createdAt)),
      deps.db.select().from(orderFiles).where(eq(orderFiles.orderId, row.id)).orderBy(asc(orderFiles.createdAt)),
      deps.db.select().from(payments).where(eq(payments.orderId, row.id)).orderBy(asc(payments.createdAt)),
      deps.db.select().from(invoices).where(eq(invoices.orderId, row.id)).orderBy(asc(invoices.createdAt)),
      deps.db.select().from(contracts).where(eq(contracts.orderId, row.id)).orderBy(asc(contracts.createdAt)),
    ])

  const customer = customerRows[0] ?? { id: row.userId ?? '', phone: '', fullName: null }
  return toOrderDto(row, customer, {
    lineItems,
    answers,
    milestones,
    messages,
    files,
    paymentRows,
    invoiceRows,
    contractRows,
  })
}

type PersistOrderData = {
  userId: string
  estimateId: string | null
  title: string
  planSlug: OrderRow['planSlug']
  planLabel: string
  budget: Budget
  urgency: Urgency
  services: ServiceId[]
  total: number
  monthly: number
  business: BusinessInfo
  quote: Quote
  answers: AnswerMap
  questions: Question[]
  markEstimateId?: string
}

async function persistOrder(deps: AppDeps, data: PersistOrderData): Promise<OrderRow> {
  const code = generatePublicCode('ORD')
  const lines = quoteToLineItems(data.quote)
  const answerRows = resolveAnswerRows(data.services, data.questions, data.answers)
  const milestones = defaultMilestones()

  return deps.db.transaction(async (tx) => {
    const [order] = await tx
      .insert(orders)
      .values({
        code,
        userId: data.userId,
        estimateId: data.estimateId,
        title: data.title,
        status: 'submitted',
        progress: 10,
        businessName: data.business.name,
        businessIndustry: data.business.industry,
        businessAudience: data.business.audience,
        businessGoal: data.business.goal,
        currentSite: data.business.currentSite,
        businessNotes: data.business.notes,
        planSlug: data.planSlug,
        planLabel: data.planLabel,
        budget: data.budget,
        urgency: data.urgency,
        services: data.services,
        total: data.total,
        monthly: data.monthly,
        nextAction: DEFAULT_NEXT_ACTION,
      })
      .returning()

    if (lines.length > 0) {
      await tx.insert(orderLineItems).values(
        lines.map((line, index) => ({
          orderId: order.id,
          lineKey: line.id,
          label: line.label,
          amount: line.amount,
          sortOrder: index,
        })),
      )
    }

    if (answerRows.length > 0) {
      await tx.insert(orderAnswers).values(
        answerRows.map((answer, index) => ({
          orderId: order.id,
          serviceId: answer.serviceId,
          questionId: answer.questionId,
          label: answer.label,
          value: answer.value,
          sortOrder: index,
        })),
      )
    }

    await tx.insert(orderMilestones).values(
      milestones.map((milestone) => ({
        orderId: order.id,
        ...milestone,
      })),
    )

    await tx.insert(orderMessages).values({
      orderId: order.id,
      sender: 'system',
      body: 'سفارش شما با موفقیت ثبت شد. کارشناسان ما به‌زودی با شما تماس می‌گیرند.',
    })

    if (data.markEstimateId) {
      await tx
        .update(estimates)
        .set({ status: 'converted', updatedAt: new Date() })
        .where(eq(estimates.id, data.markEstimateId))
    }

    return order
  })
}

export async function createOrderFromEstimate(deps: AppDeps, auth: AuthContext, estimateId: string): Promise<Order> {
  const estimate = await findEstimate(deps.db, estimateId, { userId: auth.user.id })
  if (!estimate) {
    throw new NotFoundError('برآورد موردنظر پیدا نشد.')
  }
  if (estimate.status === 'converted') {
    throw new ConflictError('estimate_already_converted', 'این برآورد قبلاً به سفارش تبدیل شده است.')
  }
  if (estimate.status === 'expired') {
    throw new ConflictError('estimate_expired', 'اعتبار این برآورد به پایان رسیده است. لطفاً برآورد جدیدی ثبت کنید.')
  }

  const catalog = await getCatalog(deps.db)
  const business: BusinessInfo = { ...EMPTY_BUSINESS, ...estimate.business }
  const firstLabel = estimate.quote.items[0]?.label ?? 'سفارش جدید'
  const title = business.name ? `${business.name} — ${firstLabel}` : firstLabel

  const order = await persistOrder(deps, {
    userId: auth.user.id,
    estimateId: estimate.id,
    title,
    planSlug: estimate.planSlug,
    planLabel: estimate.planLabel,
    budget: estimate.budget as Budget,
    urgency: estimate.urgency,
    services: estimate.selected,
    total: Number(estimate.total),
    monthly: Number(estimate.monthly),
    business,
    quote: estimate.quote,
    answers: estimate.answers,
    questions: catalog.questions,
    markEstimateId: estimate.id,
  })
  return loadOrderDto(deps, order)
}

export async function createOrderDirect(deps: AppDeps, auth: AuthContext, input: OrderCreateInput): Promise<Order> {
  if ('estimateId' in input) {
    return createOrderFromEstimate(deps, auth, input.estimateId)
  }
  const calculation = await calculateQuoteFromCatalog(deps.db, input)
  const firstLabel = calculation.quote.items[0]?.label ?? 'سفارش جدید'
  const title = input.title ?? (input.business.name ? `${input.business.name} — ${firstLabel}` : firstLabel)

  const order = await persistOrder(deps, {
    userId: auth.user.id,
    estimateId: null,
    title,
    planSlug: calculation.quote.plan,
    planLabel: calculation.quote.planLabel,
    budget: input.budget,
    urgency: input.urgency,
    services: input.selected,
    total: calculation.quote.total,
    monthly: calculation.quote.monthly,
    business: input.business,
    quote: calculation.quote,
    answers: calculation.resolvedAnswers,
    questions: calculation.questions,
  })
  return loadOrderDto(deps, order)
}

export async function listOrders(
  deps: AppDeps,
  auth: AuthContext,
  query: { status?: OrderRow['status']; details: boolean; page: number; pageSize: number },
): Promise<{ items: Order[] | OrderSummary[]; total: number; page: number; pageSize: number }> {
  const canManage = hasPermission(auth, 'orders')
  const conditions = []
  if (!canManage) conditions.push(eq(orders.userId, auth.user.id))
  if (query.status) conditions.push(eq(orders.status, query.status))
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const [countRow] = await deps.db.select({ value: count() }).from(orders).where(whereClause)
  const rows = await deps.db
    .select({
      order: orders,
      userId: users.id,
      phone: users.phone,
      fullName: users.fullName,
    })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .where(whereClause)
    .orderBy(desc(orders.createdAt))
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize)

  let items: Order[] | OrderSummary[]
  if (query.details) {
    items = await Promise.all(rows.map((row) => loadOrderDto(deps, row.order)))
  } else {
    const orderIds = rows.map((row) => row.order.id)
    const paidByOrder = new Map<string, number>()
    if (orderIds.length > 0) {
      const paidRows = await deps.db
        .select({ orderId: payments.orderId, amount: payments.amount })
        .from(payments)
        .where(and(inArray(payments.orderId, orderIds), eq(payments.status, 'paid')))
      for (const paid of paidRows) {
        paidByOrder.set(paid.orderId, (paidByOrder.get(paid.orderId) ?? 0) + Number(paid.amount))
      }
    }
    items = rows.map((row) => {
      const summary = toSummary(row.order, {
        id: row.userId,
        phone: row.phone,
        fullName: row.fullName,
      })
      const paidTotal = paidByOrder.get(row.order.id) ?? 0
      return {
        ...summary,
        paidTotal,
        dueTotal: Math.max(0, summary.total - paidTotal),
      }
    })
  }

  return {
    items,
    total: Number(countRow?.value ?? 0),
    page: query.page,
    pageSize: query.pageSize,
  }
}

export async function getOrder(deps: AppDeps, auth: AuthContext, id: string): Promise<Order> {
  const row = await findOrderForAuth(deps, auth, id)
  return loadOrderDto(deps, row)
}

export async function addOrderMessage(
  deps: AppDeps,
  auth: AuthContext,
  orderId: string,
  body: string,
): Promise<OrderMessage> {
  const row = await findOrderForAuth(deps, auth, orderId)
  const sender = hasPermission(auth, 'orders') ? 'studio' : 'customer'
  const [message] = await deps.db
    .insert(orderMessages)
    .values({
      orderId: row.id,
      sender,
      body,
      authorUserId: auth.user.id,
    })
    .returning()
  return toMessage(message)
}

export async function updateOrderStatus(
  deps: AppDeps,
  auth: AuthContext,
  orderId: string,
  input: OrderStatusUpdate,
): Promise<Order> {
  const row = await findOrderForAuth(deps, auth, orderId)
  const now = new Date()
  let progress = input.progress ?? row.progress
  if (input.progress === undefined) {
    if (input.status === 'completed') progress = 100
    else if (input.status === 'in_progress' && progress < 50) progress = 50
    else if (input.status === 'reviewing' && progress < 20) progress = 20
  }
  const nextAction = input.nextAction ?? row.nextAction
  const completedAt = input.status === 'completed' ? (row.completedAt ?? now) : null

  await deps.db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({
        status: input.status,
        progress,
        nextAction,
        completedAt,
        updatedAt: now,
      })
      .where(eq(orders.id, row.id))

    if (input.status === 'completed') {
      await tx.update(orderMilestones).set({ status: 'done' }).where(eq(orderMilestones.orderId, row.id))
    }

    await tx.insert(orderMessages).values({
      orderId: row.id,
      sender: 'system',
      authorUserId: auth.user.id,
      body: `وضعیت سفارش به «${ORDER_STATUS_LABELS[input.status]}» تغییر کرد.`,
    })
  })

  const updated = await findOrderById(deps.db, row.id)
  if (!updated) throw new NotFoundError('سفارش موردنظر پیدا نشد.')
  return loadOrderDto(deps, updated)
}

export async function addOrderFile(
  deps: AppDeps,
  auth: AuthContext,
  orderId: string,
  input: { name: string; mimeType: string; size: number; storageKey: string },
): Promise<OrderFile> {
  const row = await findOrderForAuth(deps, auth, orderId)
  const [file] = await deps.db
    .insert(orderFiles)
    .values({
      orderId: row.id,
      name: input.name,
      mimeType: input.mimeType,
      size: input.size,
      storageKey: input.storageKey,
      status: 'uploaded',
      uploadedBy: auth.user.id,
    })
    .returning()
  return toFile(file)
}

export async function presignOrderUpload(
  deps: AppDeps,
  auth: AuthContext,
  input: PresignUploadInput,
): Promise<PresignUploadResponse> {
  if (input.orderId) {
    await findOrderForAuth(deps, auth, input.orderId)
  }
  const key = generateStorageKey(input.orderId, input.name)
  const upload = await deps.storage.createUploadUrl({ key, contentType: input.mimeType })
  return {
    uploadUrl: upload.url,
    method: 'PUT',
    key,
    expiresInSeconds: upload.expiresInSeconds,
    headers: upload.headers,
  }
}

export async function getOrderFileDownloadUrl(
  deps: AppDeps,
  auth: AuthContext,
  orderId: string,
  fileId: string,
): Promise<FileDownloadResponse> {
  const order = await findOrderForAuth(deps, auth, orderId)
  const [file] = await deps.db
    .select()
    .from(orderFiles)
    .where(and(eq(orderFiles.id, fileId), eq(orderFiles.orderId, order.id)))
    .limit(1)
  if (!file || !file.storageKey) {
    throw new NotFoundError('فایل موردنظر پیدا نشد.')
  }
  const expiresInSeconds = 600
  return {
    url: await deps.storage.createDownloadUrl(file.storageKey, expiresInSeconds),
    expiresInSeconds,
  }
}
