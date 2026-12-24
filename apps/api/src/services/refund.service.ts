import type {
  AdminRefund,
  OrderCustomer,
  Refund,
  RefundApproveInput,
  RefundListQuery,
  RefundRejectInput,
  RefundRequestInput,
} from '@agency/shared'
import { and, count, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm'
import {
  orders,
  paymentRefunds,
  payments,
  users,
  type OrderRow,
  type PaymentRefundRow,
  type PaymentRow,
} from '../db/schema'
import { BadGatewayError, BadRequestError, ConflictError, NotFoundError, hasDatabaseErrorCode } from '../lib/errors'
import type { AuthContext } from './auth.service'
import type { AppDeps } from './context'
import { notifyAdmins, notifyOrderCustomer } from './notifications.service'
import { insertOrderEvent, publishOrderEvent, recordOrderEvent } from './order-events.service'
import { toPaymentDto } from './orders.service'

function iso(date: Date): string {
  return date.toISOString()
}

function isoNullable(date: Date | null): string | null {
  return date ? date.toISOString() : null
}

export function toRefundDto(row: PaymentRefundRow): Refund {
  return {
    id: row.id,
    paymentId: row.paymentId,
    orderId: row.orderId,
    amount: Number(row.amount),
    reason: row.reason,
    status: row.status,
    requestedBy: row.requestedBy,
    reviewedBy: row.reviewedBy,
    providerRef: row.providerRef,
    reviewNote: row.reviewNote,
    reviewedAt: isoNullable(row.reviewedAt),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  }
}

type RefundJoinRow = {
  refund: PaymentRefundRow
  payment: PaymentRow
  order: OrderRow
  customerId: string | null
  customerPhone: string | null
  customerFullName: string | null
}

function toAdminRefundDto(row: RefundJoinRow): AdminRefund {
  const customer: OrderCustomer = {
    id: row.customerId ?? '',
    phone: row.customerPhone ?? '',
    fullName: row.customerFullName,
  }
  const payment = toPaymentDto(row.payment)
  return {
    ...toRefundDto(row.refund),
    order: {
      id: row.order.id,
      code: row.order.code,
      title: row.order.title,
      total: Number(row.order.total),
      customer,
    },
    payment: {
      id: payment.id,
      amount: payment.amount,
      provider: payment.provider,
      status: payment.status,
      receipt: payment.receipt,
      refundedAmount: payment.refundedAmount,
    },
  }
}

function refundJoinQuery(deps: AppDeps) {
  return deps.db
    .select({
      refund: paymentRefunds,
      payment: payments,
      order: orders,
      customerId: users.id,
      customerPhone: users.phone,
      customerFullName: users.fullName,
    })
    .from(paymentRefunds)
    .innerJoin(payments, eq(paymentRefunds.paymentId, payments.id))
    .innerJoin(orders, eq(paymentRefunds.orderId, orders.id))
    .leftJoin(users, eq(orders.userId, users.id))
}

async function loadRefundById(deps: AppDeps, id: string): Promise<AdminRefund> {
  const [row] = await refundJoinQuery(deps).where(eq(paymentRefunds.id, id)).limit(1)
  if (!row) throw new NotFoundError('درخواست بازپرداخت موردنظر پیدا نشد.')
  return toAdminRefundDto(row)
}

async function queryRefunds(
  deps: AppDeps,
  query: RefundListQuery,
  scopeUserId?: string,
): Promise<{ items: AdminRefund[]; total: number; page: number; pageSize: number }> {
  const conditions: SQL[] = []
  if (scopeUserId) conditions.push(eq(orders.userId, scopeUserId))
  if (query.status) conditions.push(eq(paymentRefunds.status, query.status))
  if (query.orderId) conditions.push(eq(paymentRefunds.orderId, query.orderId))
  if (query.query) {
    const pattern = `%${query.query}%`
    const search = or(
      ilike(orders.code, pattern),
      ilike(orders.title, pattern),
      ilike(paymentRefunds.reason, pattern),
      ilike(paymentRefunds.providerRef, pattern),
      ilike(payments.receipt, pattern),
    )
    if (search) conditions.push(search)
  }
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const [countRow] = await deps.db
    .select({ value: count() })
    .from(paymentRefunds)
    .innerJoin(payments, eq(paymentRefunds.paymentId, payments.id))
    .innerJoin(orders, eq(paymentRefunds.orderId, orders.id))
    .where(whereClause)
  const rows = await refundJoinQuery(deps)
    .where(whereClause)
    .orderBy(desc(paymentRefunds.createdAt))
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize)

  return {
    items: rows.map(toAdminRefundDto),
    total: Number(countRow?.value ?? 0),
    page: query.page,
    pageSize: query.pageSize,
  }
}

export async function requestRefund(
  deps: AppDeps,
  auth: AuthContext,
  paymentId: string,
  input: RefundRequestInput,
): Promise<AdminRefund> {
  const [payment] = await deps.db.select().from(payments).where(eq(payments.id, paymentId)).limit(1)
  if (!payment) throw new NotFoundError('پرداخت موردنظر پیدا نشد.')
  const [order] = await deps.db.select().from(orders).where(eq(orders.id, payment.orderId)).limit(1)
  if (!order || order.userId !== auth.user.id) {
    throw new NotFoundError('پرداخت موردنظر پیدا نشد.')
  }
  if (payment.status !== 'paid') {
    throw new ConflictError('payment_not_refundable', 'این پرداخت در وضعیت قابل بازپرداخت نیست.')
  }
  const remaining = Number(payment.amount) - Number(payment.refundedAmount)
  if (remaining <= 0) {
    throw new ConflictError('payment_not_refundable', 'این پرداخت قبلاً به‌طور کامل بازپرداخت شده است.')
  }
  if (input.amount > remaining) {
    throw new BadRequestError('refund_amount_exceeds_remaining', 'مبلغ درخواستی بیشتر از مبلغ قابل بازپرداخت است.', {
      remaining,
    })
  }

  let refund: PaymentRefundRow
  try {
    const [created] = await deps.db
      .insert(paymentRefunds)
      .values({
        paymentId: payment.id,
        orderId: order.id,
        amount: input.amount,
        reason: input.reason,
        status: 'pending',
        requestedBy: auth.user.id,
      })
      .returning()
    refund = created
  } catch (error) {
    if (hasDatabaseErrorCode(error, '23505')) {
      throw new ConflictError(
        'refund_pending_exists',
        'برای این پرداخت یک درخواست بازپرداخت در انتظار بررسی وجود دارد.',
      )
    }
    throw error
  }

  await recordOrderEvent(deps, {
    orderId: order.id,
    type: 'refund_requested',
    actorUserId: auth.user.id,
    metadata: { refundId: refund.id, paymentId: payment.id, amount: input.amount },
  }).catch(() => null)
  await notifyAdmins(deps, 'refunds', {
    type: 'refund',
    title: 'درخواست بازپرداخت جدید',
    body: `درخواست بازپرداخت ${new Intl.NumberFormat('fa-IR').format(input.amount)} تومانی برای سفارش ${order.code} ثبت شد.`,
    href: '/admin/refunds',
    metadata: { refundId: refund.id, paymentId: payment.id, orderId: order.id },
  }).catch(() => null)

  return loadRefundById(deps, refund.id)
}

export async function listRefundsForCustomer(
  deps: AppDeps,
  auth: AuthContext,
  query: RefundListQuery,
): Promise<{ items: AdminRefund[]; total: number; page: number; pageSize: number }> {
  return queryRefunds(deps, query, auth.user.id)
}

export async function listRefundsForAdmin(
  deps: AppDeps,
  query: RefundListQuery,
): Promise<{ items: AdminRefund[]; total: number; page: number; pageSize: number }> {
  return queryRefunds(deps, query)
}

async function resolveRefundProviderRef(
  deps: AppDeps,
  payment: PaymentRow,
  order: OrderRow,
  refund: PaymentRefundRow,
  manualProviderRef?: string,
): Promise<string | null> {
  const gateway =
    payment.provider === 'zarinpal' || payment.provider === 'idpay' ? deps.paymentGateways[payment.provider] : undefined
  if (gateway?.refund) {
    try {
      const result = await gateway.refund({
        authority: payment.authority ?? payment.providerRef ?? '',
        amountToman: Number(refund.amount),
        orderId: order.id,
        orderCode: order.code,
        paymentId: payment.id,
        providerRef: manualProviderRef ?? null,
      })
      if (!result.ok) {
        throw new BadRequestError(
          'refund_gateway_failed',
          result.message ?? 'درخواست بازپرداخت توسط درگاه پرداخت پذیرفته نشد.',
          { code: result.code },
        )
      }
      return result.providerRef ?? manualProviderRef ?? null
    } catch (error) {
      if (error instanceof BadRequestError) throw error
      throw new BadGatewayError(
        'refund_gateway_error',
        'ارتباط با درگاه برای بازپرداخت ناموفق بود. لطفاً دوباره تلاش کنید.',
      )
    }
  }
  const normalized = manualProviderRef?.trim()
  if (normalized) return normalized
  throw new BadRequestError(
    'provider_ref_required',
    'درگاه از بازپرداخت خودکار پشتیبانی نمی‌کند؛ شناسه پیگیری بازپرداخت دستی را وارد کنید.',
  )
}

export async function approveRefund(
  deps: AppDeps,
  auth: AuthContext,
  id: string,
  input: RefundApproveInput,
): Promise<AdminRefund> {
  const [refund] = await deps.db.select().from(paymentRefunds).where(eq(paymentRefunds.id, id)).limit(1)
  if (!refund) throw new NotFoundError('درخواست بازپرداخت موردنظر پیدا نشد.')
  if (refund.status !== 'pending') {
    throw new ConflictError('refund_not_pending', 'این درخواست بازپرداخت در وضعیت انتظار بررسی نیست.')
  }
  const [payment] = await deps.db.select().from(payments).where(eq(payments.id, refund.paymentId)).limit(1)
  if (!payment) throw new NotFoundError('پرداخت موردنظر پیدا نشد.')
  const [order] = await deps.db.select().from(orders).where(eq(orders.id, payment.orderId)).limit(1)
  if (!order) throw new NotFoundError('سفارش موردنظر پیدا نشد.')
  const remaining = Number(payment.amount) - Number(payment.refundedAmount)
  if (Number(refund.amount) > remaining) {
    throw new ConflictError('refund_amount_exceeds_remaining', 'مبلغ قابل بازپرداخت این پرداخت کافی نیست.', {
      remaining,
    })
  }

  const providerRef = await resolveRefundProviderRef(deps, payment, order, refund, input.providerRef)
  const now = new Date()

  const eventRow = await deps.db.transaction(async (tx) => {
    const [updatedRefund] = await tx
      .update(paymentRefunds)
      .set({
        status: 'approved',
        reviewedBy: auth.user.id,
        reviewedAt: now,
        providerRef,
        reviewNote: input.note?.trim() || null,
        updatedAt: now,
      })
      .where(and(eq(paymentRefunds.id, refund.id), eq(paymentRefunds.status, 'pending')))
      .returning()
    if (!updatedRefund) {
      throw new ConflictError('refund_not_pending', 'این درخواست بازپرداخت در وضعیت انتظار بررسی نیست.')
    }

    const [updatedPayment] = await tx
      .update(payments)
      .set({
        refundedAmount: sql`${payments.refundedAmount} + ${Number(refund.amount)}`,
        refundedAt: now,
        status: sql`CASE WHEN ${payments.refundedAmount} + ${Number(refund.amount)} >= ${payments.amount} THEN 'refunded'::payment_status ELSE ${payments.status} END`,
      })
      .where(
        and(
          eq(payments.id, payment.id),
          sql`${payments.amount} - ${payments.refundedAmount} >= ${Number(refund.amount)}`,
        ),
      )
      .returning()
    if (!updatedPayment) {
      throw new ConflictError('refund_amount_exceeds_remaining', 'مبلغ قابل بازپرداخت این پرداخت کافی نیست.')
    }

    return insertOrderEvent(tx, {
      orderId: order.id,
      type: 'refund_approved',
      actorUserId: auth.user.id,
      metadata: { refundId: refund.id, paymentId: payment.id, amount: Number(refund.amount), providerRef },
    })
  })

  await publishOrderEvent(deps, eventRow)
  await notifyOrderCustomer(deps, order.id, {
    type: 'refund',
    title: 'بازپرداخت تأیید شد',
    body: `درخواست بازپرداخت ${new Intl.NumberFormat('fa-IR').format(Number(refund.amount))} تومانی شما برای سفارش ${order.code} تأیید شد.`,
    href: `/account/orders/${order.id}`,
    metadata: { refundId: refund.id, orderId: order.id, paymentId: payment.id, amount: Number(refund.amount) },
  }).catch(() => null)

  return loadRefundById(deps, refund.id)
}

export async function rejectRefund(
  deps: AppDeps,
  auth: AuthContext,
  id: string,
  input: RefundRejectInput,
): Promise<AdminRefund> {
  const [refund] = await deps.db.select().from(paymentRefunds).where(eq(paymentRefunds.id, id)).limit(1)
  if (!refund) throw new NotFoundError('درخواست بازپرداخت موردنظر پیدا نشد.')
  if (refund.status !== 'pending') {
    throw new ConflictError('refund_not_pending', 'این درخواست بازپرداخت در وضعیت انتظار بررسی نیست.')
  }
  const now = new Date()
  const eventRow = await deps.db.transaction(async (tx) => {
    const [updatedRefund] = await tx
      .update(paymentRefunds)
      .set({
        status: 'rejected',
        reviewedBy: auth.user.id,
        reviewedAt: now,
        reviewNote: input.reason,
        updatedAt: now,
      })
      .where(and(eq(paymentRefunds.id, refund.id), eq(paymentRefunds.status, 'pending')))
      .returning()
    if (!updatedRefund) {
      throw new ConflictError('refund_not_pending', 'این درخواست بازپرداخت در وضعیت انتظار بررسی نیست.')
    }
    return insertOrderEvent(tx, {
      orderId: refund.orderId,
      type: 'refund_rejected',
      actorUserId: auth.user.id,
      metadata: { refundId: refund.id, paymentId: refund.paymentId, reason: input.reason },
    })
  })

  await publishOrderEvent(deps, eventRow)
  const [order] = await deps.db.select().from(orders).where(eq(orders.id, refund.orderId)).limit(1)
  await notifyOrderCustomer(deps, refund.orderId, {
    type: 'refund',
    title: 'درخواست بازپرداخت رد شد',
    body: `درخواست بازپرداخت شما${order ? ` برای سفارش ${order.code}` : ''} رد شد. دلیل: ${input.reason}`,
    href: order ? `/account/orders/${order.id}` : '/account/payments',
    metadata: { refundId: refund.id, orderId: refund.orderId, paymentId: refund.paymentId },
  }).catch(() => null)

  return loadRefundById(deps, refund.id)
}
