import type { Order, PaymentCreateInput, PaymentCreateResponse } from '@agency/shared'
import { and, eq, inArray } from 'drizzle-orm'
import type { AppConfig } from '../config/env'
import { orderMessages, payments, type OrderRow, type PaymentRow as PaymentTableRow } from '../db/schema'
import { BadRequestError, ConflictError, NotFoundError, ServiceUnavailableError } from '../lib/errors'
import type { AuthContext } from './auth.service'
import type { AppDeps } from './context'
import { writeAuditLog } from './audit.service'
import type { RequestMeta } from './auth.service'
import { generateInvoiceDocumentForJob, issueInvoiceForOrderTx } from './invoice.service'
import { notifyAdmins, notifyOrderCustomer } from './notifications.service'
import { insertOrderEvent, publishOrderEvent, recordOrderEvent } from './order-events.service'
import { findOrderById, findOrderForAuth, loadOrderDto, toPaymentDto } from './orders.service'
import type { PaymentGatewayId } from '../providers/payment'

type PaymentRow = PaymentTableRow

function buildWebRedirect(config: AppConfig, pathname: string, params: Record<string, string>): string {
  const url = new URL(pathname, config.PUBLIC_WEB_URL)
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value)
  }
  return url.toString()
}

function failureRedirect(config: AppConfig, order: OrderRow | undefined, reason: string): string {
  if (!order) {
    return buildWebRedirect(config, '/account/payments', { payment: 'failed', reason })
  }
  return buildWebRedirect(config, `/account/orders/${order.id}`, {
    payment: 'failed',
    order: order.code,
    reason,
  })
}

function successRedirect(config: AppConfig, order: OrderRow, refId?: string): string {
  return buildWebRedirect(config, `/account/orders/${order.id}`, {
    payment: 'success',
    order: order.code,
    ...(refId ? { ref: refId } : {}),
  })
}

export async function createOrderPayment(
  deps: AppDeps,
  auth: AuthContext,
  orderId: string,
  input: PaymentCreateInput,
): Promise<PaymentCreateResponse> {
  const order = await findOrderForAuth(deps, auth, orderId)
  if (order.status === 'cancelled') {
    throw new ConflictError('order_cancelled', 'برای سفارش لغوشده امکان ثبت پرداخت وجود ندارد.')
  }

  const provider: PaymentGatewayId | 'manual' =
    input.provider ?? (deps.paymentGateways.zarinpal ? 'zarinpal' : deps.paymentGateways.idpay ? 'idpay' : 'manual')
  const paidRows = await deps.db
    .select({ amount: payments.amount, refundedAmount: payments.refundedAmount })
    .from(payments)
    .where(and(eq(payments.orderId, order.id), inArray(payments.status, ['paid', 'refunded'])))
  const paidTotal = paidRows.reduce((sum, row) => sum + Number(row.amount) - Number(row.refundedAmount), 0)
  const due = Math.max(0, Number(order.total) - paidTotal)
  if (due <= 0) {
    throw new ConflictError('order_already_paid', 'این سفارش قبلاً به‌طور کامل پرداخت شده است.')
  }
  const amount = input.amount ?? due
  if (amount <= 0) {
    throw new BadRequestError('invalid_amount', 'مبلغ پرداخت باید بیشتر از صفر باشد.')
  }
  if (amount > due) {
    throw new BadRequestError('amount_exceeds_total', 'مبلغ پرداخت نمی‌تواند بیشتر از مانده سفارش باشد.')
  }

  if (provider === 'manual') {
    const [payment] = await deps.db
      .insert(payments)
      .values({ orderId: order.id, amount, provider: 'manual', status: 'pending' })
      .returning()
    await recordOrderEvent(deps, {
      orderId: order.id,
      type: 'payment_created',
      actorUserId: auth.user.id,
      metadata: { paymentId: payment.id, amount, provider: 'manual', status: 'pending' },
    }).catch(() => null)
    await notifyAdmins(deps, 'orders', {
      type: 'payment',
      title: 'پرداخت دستی در انتظار تأیید',
      body: `پرداخت دستی ${new Intl.NumberFormat('fa-IR').format(amount)} تومانی برای سفارش ${order.code} ثبت شد.`,
      href: '/admin/orders',
      metadata: { orderId: order.id, orderCode: order.code, paymentId: payment.id },
    }).catch(() => null)
    return { payment: toPaymentDto(payment), paymentUrl: null }
  }

  const gateway = deps.paymentGateways[provider]
  if (!gateway) {
    throw new ServiceUnavailableError('payment_not_configured', 'درگاه پرداخت انتخاب‌شده پیکربندی نشده است.')
  }

  const callbackUrl = `${deps.config.PUBLIC_API_URL}${deps.config.API_PREFIX}/payments/callback/${provider}`
  const result = await gateway.request({
    amountToman: amount,
    orderId: order.id,
    orderCode: order.code,
    callbackUrl,
    description: `پرداخت سفارش ${order.code}`,
    mobile: auth.user.phone,
    email: auth.user.email ?? undefined,
  })

  const [payment] = await deps.db
    .insert(payments)
    .values({
      orderId: order.id,
      amount,
      provider,
      status: 'pending',
      authority: result.authority,
    })
    .returning()

  await recordOrderEvent(deps, {
    orderId: order.id,
    type: 'payment_created',
    actorUserId: auth.user.id,
    metadata: { paymentId: payment.id, amount, provider, status: 'pending' },
  }).catch(() => null)

  return { payment: toPaymentDto(payment), paymentUrl: result.paymentUrl }
}

async function finalizePaymentSuccess(
  deps: AppDeps,
  payment: PaymentRow,
  order: OrderRow,
  refId: string | undefined,
): Promise<void> {
  const now = new Date()
  const result = await deps.db.transaction(async (tx) => {
    const [updatedPayment] = await tx
      .update(payments)
      .set({
        status: 'paid',
        paidAt: now,
        receipt: refId ?? null,
        providerRef: refId ?? null,
      })
      .where(and(eq(payments.id, payment.id), eq(payments.status, 'pending')))
      .returning()
    if (!updatedPayment) return null

    const issued = await issueInvoiceForOrderTx(tx, deps, order)

    const amountLabel = new Intl.NumberFormat('fa-IR').format(Number(payment.amount))
    await tx.insert(orderMessages).values({
      orderId: order.id,
      sender: 'system',
      body: `پرداخت به مبلغ ${amountLabel} تومان با موفقیت ثبت شد.${refId ? ` کد پیگیری: ${refId}` : ''} فاکتور ${issued.invoice.number} صادر شد.`,
    })

    const eventRows = [
      await insertOrderEvent(tx, {
        orderId: order.id,
        type: 'payment_paid',
        metadata: {
          paymentId: payment.id,
          amount: Number(payment.amount),
          provider: payment.provider,
          receipt: refId ?? null,
        },
      }),
    ]
    if (issued.created) {
      eventRows.push(
        await insertOrderEvent(tx, {
          orderId: order.id,
          type: 'invoice_issued',
          metadata: {
            invoiceId: issued.invoice.id,
            number: issued.invoice.number,
            amount: Number(issued.invoice.amount),
          },
        }),
      )
    }
    return { issued, eventRows }
  })

  if (!result) return
  for (const eventRow of result.eventRows) {
    await publishOrderEvent(deps, eventRow)
  }
  await notifyOrderCustomer(deps, order.id, {
    type: 'payment',
    title: 'پرداخت با موفقیت ثبت شد',
    body: `پرداخت ${new Intl.NumberFormat('fa-IR').format(Number(payment.amount))} تومانی سفارش ${order.code} تأیید شد.`,
    href: `/account/orders/${order.id}`,
    metadata: { orderId: order.id, orderCode: order.code, paymentId: payment.id },
  }).catch(() => null)
  if (result.issued.needsDocument) {
    await generateInvoiceDocumentForJob(deps, result.issued.invoice, result.issued.documentJobId).catch(() => null)
  }
}

async function markPaymentFailed(deps: AppDeps, payment: PaymentRow, order: OrderRow | null): Promise<void> {
  await deps.db.update(payments).set({ status: 'failed' }).where(eq(payments.id, payment.id))
  if (order) {
    await recordOrderEvent(deps, {
      orderId: order.id,
      type: 'payment_failed',
      metadata: { paymentId: payment.id, provider: payment.provider, amount: Number(payment.amount) },
    }).catch(() => null)
    await notifyOrderCustomer(deps, order.id, {
      type: 'payment',
      title: 'پرداخت ناموفق بود',
      body: `پرداخت سفارش ${order.code} انجام نشد. می‌توانید دوباره تلاش کنید.`,
      href: `/account/orders/${order.id}`,
      metadata: { orderId: order.id, orderCode: order.code, paymentId: payment.id },
    }).catch(() => null)
  }
}

async function findPaymentByAuthority(
  deps: AppDeps,
  provider: PaymentGatewayId,
  authority: string,
): Promise<PaymentRow | null> {
  const [row] = await deps.db.select().from(payments).where(eq(payments.authority, authority)).limit(5)
  return row && row.provider === provider ? row : null
}

export async function handleZarinpalCallback(
  deps: AppDeps,
  query: { Authority?: string; Status?: string },
): Promise<string> {
  const { config } = deps
  if (!query.Authority) {
    return failureRedirect(config, undefined, 'missing_authority')
  }
  const payment = await findPaymentByAuthority(deps, 'zarinpal', query.Authority)
  if (!payment) {
    return failureRedirect(config, undefined, 'payment_not_found')
  }
  const order = await findOrderById(deps.db, payment.orderId)
  if (!order) {
    return failureRedirect(config, undefined, 'order_not_found')
  }
  if (payment.status === 'paid') {
    return successRedirect(config, order, payment.receipt ?? undefined)
  }
  if (query.Status !== 'OK') {
    await markPaymentFailed(deps, payment, order)
    return failureRedirect(config, order, 'cancelled')
  }

  const gateway = deps.paymentGateways.zarinpal
  if (!gateway) {
    return failureRedirect(config, order, 'gateway_not_configured')
  }

  try {
    const verification = await gateway.verify({
      authority: query.Authority,
      amountToman: Number(payment.amount),
      orderId: order.id,
      orderCode: order.code,
    })
    if (!verification.ok) {
      await markPaymentFailed(deps, payment, order)
      return failureRedirect(config, order, 'verify_failed')
    }
    await finalizePaymentSuccess(deps, payment, order, verification.refId)
    return successRedirect(config, order, verification.refId)
  } catch {
    return failureRedirect(config, order, 'verify_error')
  }
}

export async function handleIdpayCallback(
  deps: AppDeps,
  query: { id?: string; order_id?: string; status?: string; track_id?: string },
): Promise<string> {
  const { config } = deps
  if (!query.id) {
    return failureRedirect(config, undefined, 'missing_payment_id')
  }
  const payment = await findPaymentByAuthority(deps, 'idpay', query.id)
  if (!payment) {
    return failureRedirect(config, undefined, 'payment_not_found')
  }
  const order = await findOrderById(deps.db, payment.orderId)
  if (!order) {
    return failureRedirect(config, undefined, 'order_not_found')
  }
  if (query.order_id && query.order_id !== order.code) {
    return failureRedirect(config, order, 'order_mismatch')
  }
  if (payment.status === 'paid') {
    return successRedirect(config, order, payment.receipt ?? undefined)
  }
  if (query.status !== '100' && query.status !== '101') {
    await markPaymentFailed(deps, payment, order)
    return failureRedirect(config, order, 'cancelled')
  }

  const gateway = deps.paymentGateways.idpay
  if (!gateway) {
    return failureRedirect(config, order, 'gateway_not_configured')
  }

  try {
    const verification = await gateway.verify({
      authority: query.id,
      amountToman: Number(payment.amount),
      orderId: order.id,
      orderCode: order.code,
    })
    if (!verification.ok) {
      await markPaymentFailed(deps, payment, order)
      return failureRedirect(config, order, 'verify_failed')
    }
    const refId = verification.refId ?? query.track_id
    await finalizePaymentSuccess(deps, payment, order, refId)
    return successRedirect(config, order, refId)
  } catch {
    return failureRedirect(config, order, 'verify_error')
  }
}

export async function confirmManualPayment(
  deps: AppDeps,
  auth: AuthContext,
  orderId: string,
  paymentId: string,
  meta: RequestMeta = {},
): Promise<Order> {
  const order = await findOrderForAuth(deps, auth, orderId)
  const [payment] = await deps.db
    .select()
    .from(payments)
    .where(and(eq(payments.id, paymentId), eq(payments.orderId, order.id)))
    .limit(1)
  if (!payment) {
    throw new NotFoundError('پرداخت موردنظر پیدا نشد.')
  }
  if (payment.provider !== 'manual') {
    throw new BadRequestError('payment_not_manual', 'فقط پرداخت‌های دستی قابل تأیید هستند.')
  }
  if (payment.status === 'paid') {
    return loadOrderDto(deps, order)
  }
  if (payment.status !== 'pending') {
    throw new ConflictError('payment_not_pending', 'این پرداخت در وضعیت قابل تأیید نیست.')
  }

  const receipt = `MANUAL-${payment.id.slice(0, 8).toUpperCase()}`
  await finalizePaymentSuccess(deps, payment, order, receipt)
  await writeAuditLog(deps, {
    actorUserId: auth.user.id,
    action: 'order.payment_confirmed',
    entityType: 'payment',
    entityId: payment.id,
    metadata: { orderId: order.id, amount: Number(payment.amount), receipt },
    ip: meta.ip ?? null,
    userAgent: meta.userAgent ?? null,
  }).catch(() => null)
  const updated = await findOrderById(deps.db, order.id)
  if (!updated) {
    throw new NotFoundError('سفارش موردنظر پیدا نشد.')
  }
  return loadOrderDto(deps, updated)
}
