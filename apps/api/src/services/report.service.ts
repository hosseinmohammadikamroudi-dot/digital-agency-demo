import {
  CONTRACT_STATUS_LABELS,
  INVOICE_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  PDF_STATUS_LABELS,
  REFUND_STATUS_LABELS,
  type AdminInvoice,
  type ContractListItem,
  type ContractListQuery,
  type ContractReport,
  type ContractStatus,
  type InvoiceListQuery,
  type InvoiceReport,
  type InvoiceStatus,
  type OrderCustomer,
  type OrderStatus,
  type PaymentReport,
  type PdfStatus,
  type RefundStatus,
  type ReportOverview,
  type ReportRangeQuery,
} from '@agency/shared'
import { and, count, desc, eq, gte, ilike, isNotNull, lt, or, sql, type SQL } from 'drizzle-orm'
import type { DbExecutor } from '../db/client'
import { contracts, invoices, orders, payments, paymentRefunds, users } from '../db/schema'
import { buildCsv } from '../lib/csv'
import { parseReportRange, toRangeDto } from '../lib/report-range'
import { toContractDto } from './contract.service'
import type { AppDeps } from './context'
import { toInvoiceDto } from './invoice.service'
import { toPaymentDto } from './orders.service'

type ReportQuery = ReportRangeQuery & {
  status?: InvoiceListQuery['status']
  pdfStatus?: InvoiceListQuery['pdfStatus']
  orderId?: string
  query?: string
  page?: number
  pageSize?: number
}
type PaymentReportQuery = ReportRangeQuery & {
  status?: 'pending' | 'paid' | 'failed' | 'refunded' | 'cancelled'
  provider?: 'demo' | 'zarinpal' | 'idpay' | 'manual'
  orderId?: string
  query?: string
  page?: number
  pageSize?: number
}
type ContractReportQuery = ReportRangeQuery &
  Partial<Omit<ContractListQuery, 'page' | 'pageSize'>> & {
    page?: number
    pageSize?: number
  }

function sumValue(value: unknown): number {
  if (value === null || value === undefined) return 0
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : 0
}

function rangeConditions(column: Parameters<typeof gte>[0], from: Date | null, toExclusive: Date | null): SQL[] {
  const conditions: SQL[] = []
  if (from) conditions.push(gte(column, from))
  if (toExclusive) conditions.push(lt(column, toExclusive))
  return conditions
}

export async function getReportOverview(deps: AppDeps, query: ReportRangeQuery): Promise<ReportOverview> {
  const { from, toExclusive } = parseReportRange(query.from, query.to)

  const paymentConditions: SQL[] = [isNotNull(payments.paidAt)]
  if (from) paymentConditions.push(gte(payments.paidAt, from))
  if (toExclusive) paymentConditions.push(lt(payments.paidAt, toExclusive))

  const refundInRangeConditions: SQL[] = [eq(paymentRefunds.status, 'approved')]
  if (from) refundInRangeConditions.push(gte(paymentRefunds.reviewedAt, from))
  if (toExclusive) refundInRangeConditions.push(lt(paymentRefunds.reviewedAt, toExclusive))

  const invoiceRange = rangeConditions(invoices.createdAt, from, toExclusive)
  const orderRange = rangeConditions(orders.createdAt, from, toExclusive)
  const contractRange = rangeConditions(contracts.createdAt, from, toExclusive)
  const refundRange = rangeConditions(paymentRefunds.createdAt, from, toExclusive)

  const [grossRow, refundRangeRow, unpaidRow, invoiceRows, orderRows, contractRows, refundRows] = await Promise.all([
    deps.db
      .select({
        total: sql<string>`coalesce(sum(${payments.amount}), 0)`,
        count: count(),
      })
      .from(payments)
      .where(and(...paymentConditions)),
    deps.db
      .select({ total: sql<string>`coalesce(sum(${paymentRefunds.amount}), 0)` })
      .from(paymentRefunds)
      .where(and(...refundInRangeConditions)),
    deps.db
      .select({
        total: sql<string>`coalesce(sum(${invoices.amount}), 0)`,
        count: count(),
      })
      .from(invoices)
      .where(eq(invoices.status, 'issued')),
    deps.db
      .select({
        status: invoices.status,
        count: count(),
        amount: sql<string>`coalesce(sum(${invoices.amount}), 0)`,
        tax: sql<string>`coalesce(sum(${invoices.taxAmount}), 0)`,
      })
      .from(invoices)
      .where(invoiceRange.length > 0 ? and(...invoiceRange) : undefined)
      .groupBy(invoices.status),
    deps.db
      .select({ status: orders.status, count: count() })
      .from(orders)
      .where(orderRange.length > 0 ? and(...orderRange) : undefined)
      .groupBy(orders.status),
    deps.db
      .select({ status: contracts.status, count: count() })
      .from(contracts)
      .where(contractRange.length > 0 ? and(...contractRange) : undefined)
      .groupBy(contracts.status),
    deps.db
      .select({
        status: paymentRefunds.status,
        count: count(),
        amount: sql<string>`coalesce(sum(${paymentRefunds.amount}), 0)`,
      })
      .from(paymentRefunds)
      .where(refundRange.length > 0 ? and(...refundRange) : undefined)
      .groupBy(paymentRefunds.status),
  ])

  const grossPaid = sumValue(grossRow[0]?.total)
  const refundsTotal = sumValue(refundRangeRow[0]?.total)

  const invoiceStats = { draft: 0, issued: 0, paid: 0, void: 0, totalAmount: 0, taxAmount: 0 }
  for (const row of invoiceRows) {
    const status = row.status as InvoiceStatus
    invoiceStats[status] = Number(row.count)
    invoiceStats.totalAmount += sumValue(row.amount)
    invoiceStats.taxAmount += sumValue(row.tax)
  }

  const orderStats = { total: 0, submitted: 0, reviewing: 0, in_progress: 0, completed: 0, cancelled: 0 }
  for (const row of orderRows) {
    const status = row.status as OrderStatus
    orderStats[status] = Number(row.count)
    orderStats.total += Number(row.count)
  }

  const contractStats = { total: 0, draft: 0, pending_signature: 0, signed: 0, cancelled: 0 }
  for (const row of contractRows) {
    const status = row.status as ContractStatus
    contractStats[status] = Number(row.count)
    contractStats.total += Number(row.count)
  }

  const refundStats = { pending: 0, approved: 0, rejected: 0, approvedAmount: 0, pendingAmount: 0 }
  for (const row of refundRows) {
    const status = row.status as RefundStatus
    refundStats[status] = Number(row.count)
    if (status === 'approved') refundStats.approvedAmount += sumValue(row.amount)
    if (status === 'pending') refundStats.pendingAmount += sumValue(row.amount)
  }

  return {
    range: toRangeDto(query.from, query.to),
    revenue: {
      grossPaid,
      refunds: refundsTotal,
      net: grossPaid - refundsTotal,
      paymentsCount: Number(grossRow[0]?.count ?? 0),
    },
    receivables: {
      unpaidInvoicesTotal: sumValue(unpaidRow[0]?.total),
      unpaidInvoicesCount: Number(unpaidRow[0]?.count ?? 0),
    },
    invoices: invoiceStats,
    orders: orderStats,
    contracts: contractStats,
    refunds: refundStats,
  } satisfies ReportOverview
}

function invoiceReportConditions(query: ReportQuery): SQL[] {
  const { from, toExclusive } = parseReportRange(query.from, query.to)
  const conditions = rangeConditions(invoices.createdAt, from, toExclusive)
  if (query.status) conditions.push(eq(invoices.status, query.status))
  if (query.pdfStatus) conditions.push(eq(invoices.pdfStatus, query.pdfStatus))
  if (query.orderId) conditions.push(eq(invoices.orderId, query.orderId))
  if (query.query) {
    const pattern = `%${query.query}%`
    const search = or(
      ilike(invoices.number, pattern),
      ilike(invoices.buyerName, pattern),
      ilike(invoices.buyerPhone, pattern),
      ilike(orders.code, pattern),
      ilike(orders.title, pattern),
    )
    if (search) conditions.push(search)
  }
  return conditions
}

type InvoiceReportRow = {
  invoice: typeof invoices.$inferSelect
  orderId: string
  orderCode: string
  orderTitle: string
  orderTotal: number
  customerId: string | null
  customerPhone: string | null
  customerFullName: string | null
}

function toAdminInvoiceRow(row: InvoiceReportRow): AdminInvoice {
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

async function fetchInvoiceReportRows(
  db: DbExecutor,
  whereClause: SQL | undefined,
  limit: number,
  offset: number,
): Promise<InvoiceReportRow[]> {
  return db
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
    .limit(limit)
    .offset(offset)
}

async function invoiceReportSummary(db: DbExecutor, whereClause: SQL | undefined) {
  const [row] = await db
    .select({
      count: count(),
      totalAmount: sql<string>`coalesce(sum(${invoices.amount}), 0)`,
      subtotal: sql<string>`coalesce(sum(${invoices.subtotal}), 0)`,
      taxAmount: sql<string>`coalesce(sum(${invoices.taxAmount}), 0)`,
      paidAmount: sql<string>`coalesce(sum(case when ${invoices.status} = 'paid' then ${invoices.amount} else 0 end), 0)`,
      unpaidAmount: sql<string>`coalesce(sum(case when ${invoices.status} = 'issued' then ${invoices.amount} else 0 end), 0)`,
    })
    .from(invoices)
    .innerJoin(orders, eq(invoices.orderId, orders.id))
    .where(whereClause)
  return {
    count: Number(row?.count ?? 0),
    totalAmount: sumValue(row?.totalAmount),
    subtotal: sumValue(row?.subtotal),
    taxAmount: sumValue(row?.taxAmount),
    paidAmount: sumValue(row?.paidAmount),
    unpaidAmount: sumValue(row?.unpaidAmount),
  }
}

export async function getInvoiceReport(deps: AppDeps, query: ReportQuery): Promise<InvoiceReport> {
  const page = query.page ?? 1
  const pageSize = query.pageSize ?? 20
  const conditions = invoiceReportConditions(query)
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined
  const [rows, summary, countRow] = await Promise.all([
    fetchInvoiceReportRows(deps.db, whereClause, pageSize, (page - 1) * pageSize),
    invoiceReportSummary(deps.db, whereClause),
    deps.db
      .select({ value: count() })
      .from(invoices)
      .innerJoin(orders, eq(invoices.orderId, orders.id))
      .where(whereClause),
  ])
  return {
    items: rows.map(toAdminInvoiceRow),
    total: Number(countRow[0]?.value ?? 0),
    page,
    pageSize,
    summary,
  }
}

function paymentBaseConditions(query: PaymentReportQuery): SQL[] {
  const conditions: SQL[] = []
  if (query.status) conditions.push(eq(payments.status, query.status))
  if (query.provider) conditions.push(eq(payments.provider, query.provider))
  if (query.orderId) conditions.push(eq(payments.orderId, query.orderId))
  if (query.query) {
    const pattern = `%${query.query}%`
    const search = or(
      ilike(orders.code, pattern),
      ilike(orders.title, pattern),
      ilike(payments.receipt, pattern),
      ilike(payments.authority, pattern),
      ilike(payments.providerRef, pattern),
    )
    if (search) conditions.push(search)
  }
  return conditions
}

function paymentReportConditions(query: PaymentReportQuery): SQL[] {
  const { from, toExclusive } = parseReportRange(query.from, query.to)
  return [...rangeConditions(payments.createdAt, from, toExclusive), ...paymentBaseConditions(query)]
}

type PaymentReportRow = {
  payment: typeof payments.$inferSelect
  orderId: string
  orderCode: string
  orderTitle: string
  orderTotal: number
  customerId: string | null
  customerPhone: string | null
  customerFullName: string | null
}

async function fetchPaymentReportRows(
  db: DbExecutor,
  whereClause: SQL | undefined,
  limit: number,
  offset: number,
): Promise<PaymentReportRow[]> {
  return db
    .select({
      payment: payments,
      orderId: orders.id,
      orderCode: orders.code,
      orderTitle: orders.title,
      orderTotal: orders.total,
      customerId: users.id,
      customerPhone: users.phone,
      customerFullName: users.fullName,
    })
    .from(payments)
    .innerJoin(orders, eq(payments.orderId, orders.id))
    .leftJoin(users, eq(orders.userId, users.id))
    .where(whereClause)
    .orderBy(desc(payments.createdAt))
    .limit(limit)
    .offset(offset)
}

async function paymentReportSummary(db: DbExecutor, query: PaymentReportQuery, listWhereClause: SQL | undefined) {
  const { from, toExclusive } = parseReportRange(query.from, query.to)
  const baseConditions = paymentBaseConditions(query)
  const paidConditions: SQL[] = [isNotNull(payments.paidAt), ...baseConditions]
  if (from) paidConditions.push(gte(payments.paidAt, from))
  if (toExclusive) paidConditions.push(lt(payments.paidAt, toExclusive))

  // Net revenue is gross paid in range minus approved refunds reviewed in range.
  const refundConditions: SQL[] = [eq(paymentRefunds.status, 'approved'), ...baseConditions]
  if (from) refundConditions.push(gte(paymentRefunds.reviewedAt, from))
  if (toExclusive) refundConditions.push(lt(paymentRefunds.reviewedAt, toExclusive))

  const [countRow, grossRow, refundRow] = await Promise.all([
    db
      .select({ value: count() })
      .from(payments)
      .innerJoin(orders, eq(payments.orderId, orders.id))
      .where(listWhereClause),
    db
      .select({ total: sql<string>`coalesce(sum(${payments.amount}), 0)` })
      .from(payments)
      .innerJoin(orders, eq(payments.orderId, orders.id))
      .where(and(...paidConditions)),
    db
      .select({ total: sql<string>`coalesce(sum(${paymentRefunds.amount}), 0)` })
      .from(paymentRefunds)
      .innerJoin(payments, eq(paymentRefunds.paymentId, payments.id))
      .innerJoin(orders, eq(payments.orderId, orders.id))
      .where(and(...refundConditions)),
  ])
  const grossPaid = sumValue(grossRow[0]?.total)
  const refunds = sumValue(refundRow[0]?.total)
  return {
    count: Number(countRow[0]?.value ?? 0),
    grossPaid,
    refunds,
    net: grossPaid - refunds,
  }
}

export async function getPaymentReport(deps: AppDeps, query: PaymentReportQuery): Promise<PaymentReport> {
  const page = query.page ?? 1
  const pageSize = query.pageSize ?? 20
  const conditions = paymentReportConditions(query)
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined
  const [rows, summary] = await Promise.all([
    fetchPaymentReportRows(deps.db, whereClause, pageSize, (page - 1) * pageSize),
    paymentReportSummary(deps.db, query, whereClause),
  ])
  return {
    items: rows.map((row) => ({
      ...toPaymentDto(row.payment),
      order: {
        id: row.orderId,
        code: row.orderCode,
        title: row.orderTitle,
        total: Number(row.orderTotal),
        customer: {
          id: row.customerId ?? '',
          phone: row.customerPhone ?? '',
          fullName: row.customerFullName,
        },
      },
    })),
    total: summary.count,
    page,
    pageSize,
    summary: {
      count: summary.count,
      grossPaid: summary.grossPaid,
      refunds: summary.refunds,
      net: summary.net,
    },
  }
}

function contractReportConditions(query: ContractReportQuery): SQL[] {
  const { from, toExclusive } = parseReportRange(query.from, query.to)
  const conditions = rangeConditions(contracts.createdAt, from, toExclusive)
  if (query.status) conditions.push(eq(contracts.status, query.status))
  if (query.pdfStatus) conditions.push(eq(contracts.pdfStatus, query.pdfStatus))
  if (query.orderId) conditions.push(eq(contracts.orderId, query.orderId))
  if (query.query) {
    const pattern = `%${query.query}%`
    const search = or(ilike(contracts.title, pattern), ilike(orders.code, pattern), ilike(orders.title, pattern))
    if (search) conditions.push(search)
  }
  return conditions
}

type ContractReportRow = {
  contract: typeof contracts.$inferSelect
  orderId: string
  orderCode: string
  orderTitle: string
  orderTotal: number
  customerId: string | null
  customerPhone: string | null
  customerFullName: string | null
}

function toContractReportItem(row: ContractReportRow): ContractListItem {
  return {
    ...toContractDto(row.contract),
    order: {
      id: row.orderId,
      code: row.orderCode,
      title: row.orderTitle,
      total: Number(row.orderTotal),
      customer: {
        id: row.customerId ?? '',
        phone: row.customerPhone ?? '',
        fullName: row.customerFullName,
      },
    },
  }
}

async function fetchContractReportRows(
  db: DbExecutor,
  whereClause: SQL | undefined,
  limit: number,
  offset: number,
): Promise<ContractReportRow[]> {
  return db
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
    .limit(limit)
    .offset(offset)
}

async function contractReportSummary(db: DbExecutor, whereClause: SQL | undefined) {
  const [row] = await db
    .select({
      count: count(),
      signedCount: sql<string>`coalesce(sum(case when ${contracts.status} = 'signed' then 1 else 0 end), 0)`,
      pendingCount: sql<string>`coalesce(sum(case when ${contracts.status} = 'pending_signature' then 1 else 0 end), 0)`,
      cancelledCount: sql<string>`coalesce(sum(case when ${contracts.status} = 'cancelled' then 1 else 0 end), 0)`,
    })
    .from(contracts)
    .innerJoin(orders, eq(contracts.orderId, orders.id))
    .where(whereClause)
  return {
    count: Number(row?.count ?? 0),
    signedCount: sumValue(row?.signedCount),
    pendingCount: sumValue(row?.pendingCount),
    cancelledCount: sumValue(row?.cancelledCount),
  }
}

export async function getContractReport(deps: AppDeps, query: ContractReportQuery): Promise<ContractReport> {
  const page = query.page ?? 1
  const pageSize = query.pageSize ?? 20
  const conditions = contractReportConditions(query)
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined
  const [rows, summary, countRow] = await Promise.all([
    fetchContractReportRows(deps.db, whereClause, pageSize, (page - 1) * pageSize),
    contractReportSummary(deps.db, whereClause),
    deps.db
      .select({ value: count() })
      .from(contracts)
      .innerJoin(orders, eq(contracts.orderId, orders.id))
      .where(whereClause),
  ])
  return {
    items: rows.map(toContractReportItem),
    total: Number(countRow[0]?.value ?? 0),
    page,
    pageSize,
    summary,
  }
}

const EXPORT_LIMIT = 50_000

export async function exportInvoicesCsv(deps: AppDeps, query: ReportQuery): Promise<string> {
  const conditions = invoiceReportConditions(query)
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined
  const rows = await fetchInvoiceReportRows(deps.db, whereClause, EXPORT_LIMIT, 0)
  return buildCsv(
    [
      'شماره فاکتور',
      'کد سفارش',
      'عنوان سفارش',
      'مشتری',
      'تلفن مشتری',
      'وضعیت',
      'وضعیت PDF',
      'مبلغ کل (تومان)',
      'مالیات (تومان)',
      'تاریخ صدور',
      'تاریخ ایجاد',
    ],
    rows.map((row) => {
      const item = toAdminInvoiceRow(row)
      return [
        item.number,
        item.order.code,
        item.order.title,
        item.buyerName,
        item.buyerPhone,
        INVOICE_STATUS_LABELS[item.status],
        PDF_STATUS_LABELS[item.pdfStatus as PdfStatus],
        item.amount,
        item.taxAmount,
        item.issuedAt ?? '',
        item.createdAt,
      ]
    }),
  )
}

export async function exportPaymentsCsv(deps: AppDeps, query: PaymentReportQuery): Promise<string> {
  const conditions = paymentReportConditions(query)
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined
  const rows = await fetchPaymentReportRows(deps.db, whereClause, EXPORT_LIMIT, 0)
  return buildCsv(
    [
      'کد سفارش',
      'عنوان سفارش',
      'مشتری',
      'مبلغ (تومان)',
      'بازپرداخت‌شده (تومان)',
      'درگاه',
      'وضعیت',
      'کد پیگیری',
      'تاریخ پرداخت',
      'تاریخ ایجاد',
    ],
    rows.map((row) => {
      const payment = toPaymentDto(row.payment)
      return [
        row.orderCode,
        row.orderTitle,
        row.customerFullName ?? '',
        payment.amount,
        payment.refundedAmount,
        payment.provider,
        payment.status,
        payment.receipt ?? '',
        payment.paidAt ?? '',
        payment.createdAt,
      ]
    }),
  )
}

export async function exportContractsCsv(deps: AppDeps, query: ContractReportQuery): Promise<string> {
  const conditions = contractReportConditions(query)
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined
  const rows = await fetchContractReportRows(deps.db, whereClause, EXPORT_LIMIT, 0)
  return buildCsv(
    ['عنوان قرارداد', 'کد سفارش', 'مشتری', 'وضعیت', 'وضعیت PDF', 'اثر انگشت محتوا', 'تاریخ امضا', 'تاریخ ایجاد'],
    rows.map((row) => {
      const item = toContractReportItem(row)
      return [
        item.title,
        item.order.code,
        item.order.customer.fullName ?? '',
        CONTRACT_STATUS_LABELS[item.status],
        PDF_STATUS_LABELS[item.pdfStatus as PdfStatus],
        item.contentHash,
        item.signedAt ?? '',
        item.createdAt,
      ]
    }),
  )
}

export const REPORT_LABELS = {
  contract: CONTRACT_STATUS_LABELS,
  invoice: INVOICE_STATUS_LABELS,
  order: ORDER_STATUS_LABELS,
  pdf: PDF_STATUS_LABELS,
  refund: REFUND_STATUS_LABELS,
}
