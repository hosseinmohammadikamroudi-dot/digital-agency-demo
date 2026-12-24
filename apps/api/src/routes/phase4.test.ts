import { eq } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { loadConfig } from '../config/env'
import { documentJobs } from '../db/schema'
import type { PaymentGateway, PaymentRefundInput, PaymentRefundResult } from '../providers/payment'
import { processDueDocumentJobs } from '../services/document-jobs.service'
import {
  MemoryStorageProvider,
  TEST_ADMIN_PHONE,
  authHeader,
  createDirectOrder,
  createTestApp,
  login,
  resetTestState,
} from '../test/helpers'

class ToggleStorage extends MemoryStorageProvider {
  failPuts = false
  override async putObject(input: Parameters<MemoryStorageProvider['putObject']>[0]): Promise<void> {
    if (this.failPuts) throw new Error('storage_down')
    await super.putObject(input)
  }
}

let app: FastifyInstance
let storage: ToggleStorage
let baseUrl = ''
let refundCalls: PaymentRefundInput[] = []
let refundResult: PaymentRefundResult = { ok: true, providerRef: 'ZP-REFUND-1' }
let paymentCounter = 0

const zarinpalGateway: PaymentGateway = {
  provider: 'zarinpal',
  async request() {
    paymentCounter += 1
    return { authority: `ZP-${paymentCounter}`, paymentUrl: `https://payment.zarinpal.com/pay/ZP-${paymentCounter}` }
  },
  async verify() {
    return { ok: true, refId: 'ZP-PAY-1' }
  },
  async refund(input) {
    refundCalls.push(input)
    return refundResult
  },
}

const idpayGateway: PaymentGateway = {
  provider: 'idpay',
  async request() {
    paymentCounter += 1
    return { authority: `ID-${paymentCounter}`, paymentUrl: `https://idpay.ir/p/ID-${paymentCounter}` }
  },
  async verify() {
    return { ok: true, refId: 'ID-PAY-1' }
  },
}

beforeAll(async () => {
  const config = loadConfig(process.env)
  storage = new ToggleStorage(config)
  app = await createTestApp({
    config,
    storage,
    paymentGateways: { zarinpal: zarinpalGateway, idpay: idpayGateway },
  })
  await app.listen({ port: 0, host: '127.0.0.1' })
  const address = app.server.address() as AddressInfo
  baseUrl = `http://127.0.0.1:${address.port}`
})

afterAll(async () => {
  await app.close()
})

beforeEach(async () => {
  await resetTestState(app)
  storage.objects.clear()
  storage.failPuts = false
  refundCalls = []
  refundResult = { ok: true, providerRef: 'ZP-REFUND-1' }
  paymentCounter = 0
})

async function createPaidOrder(
  customerToken: string,
  adminToken: string,
  options: { provider?: 'manual' | 'zarinpal'; amount?: number; orderOverrides?: Record<string, unknown> } = {},
): Promise<{ order: Record<string, unknown>; payment: Record<string, unknown>; invoice?: Record<string, unknown> }> {
  const order = await createDirectOrder(app, customerToken, options.orderOverrides)
  const paymentResponse = await app.inject({
    method: 'POST',
    url: `/api/v1/orders/${order.id}/payments`,
    headers: authHeader(customerToken),
    payload: {
      provider: options.provider ?? 'manual',
      ...(options.amount ? { amount: options.amount } : {}),
    },
  })
  expect(paymentResponse.statusCode).toBe(201)
  const payment = paymentResponse.json().payment
  if ((options.provider ?? 'manual') === 'manual') {
    const confirm = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments/${payment.id}/confirm`,
      headers: authHeader(adminToken),
    })
    expect(confirm.statusCode).toBe(200)
    const confirmedOrder = confirm.json().order
    return {
      order: confirmedOrder,
      payment: confirmedOrder.payments.find((item: { id: string }) => item.id === payment.id),
      invoice: confirmedOrder.invoices[0],
    }
  }
  const callback = await app.inject({
    method: 'GET',
    url: `/api/v1/payments/callback/zarinpal?Authority=${payment.authority}&Status=OK`,
  })
  expect(callback.statusCode).toBe(302)
  const detail = await app.inject({
    method: 'GET',
    url: `/api/v1/orders/${order.id}`,
    headers: authHeader(customerToken),
  })
  const confirmedOrder = detail.json().order
  return {
    order: confirmedOrder,
    payment: confirmedOrder.payments.find((item: { id: string }) => item.id === payment.id),
    invoice: confirmedOrder.invoices[0],
  }
}

type StreamHandle = {
  response: Response
  controller: AbortController
  reader: ReadableStreamDefaultReader<Uint8Array>
}

async function openSse(path: string, token: string, headers: Record<string, string> = {}): Promise<StreamHandle> {
  const controller = new AbortController()
  const response = await fetch(`${baseUrl}${path}`, {
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'text/event-stream',
      ...headers,
    },
    signal: controller.signal,
  })
  if (!response.body) throw new Error('SSE response has no body')
  return { response, controller, reader: response.body.getReader() }
}

async function readSseUntil(
  handle: StreamHandle,
  predicate: (text: string) => boolean,
  timeoutMs = 5000,
): Promise<string> {
  const decoder = new TextDecoder()
  let text = ''
  const timeout = setTimeout(() => handle.controller.abort(), timeoutMs)
  try {
    while (!predicate(text)) {
      const { value, done } = await handle.reader.read()
      if (done) break
      if (value) text += decoder.decode(value, { stream: true })
    }
  } catch {
    // The stream was aborted after the expected content arrived or timed out.
  } finally {
    clearTimeout(timeout)
  }
  return text
}

async function waitFor(predicate: () => boolean, timeoutMs = 2000): Promise<void> {
  const started = Date.now()
  while (!predicate() && Date.now() - started < timeoutMs) {
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
}

describe('refunds', () => {
  it('supports partial and full manual refunds with permissions, events, notifications and audit logs', async () => {
    const customer = await login(app, '09121660001')
    const other = await login(app, '09121660002')
    const admin = await login(app, TEST_ADMIN_PHONE)
    expect(admin.user.permissions).toEqual(expect.arrayContaining(['refunds', 'reports']))
    const { order, payment } = await createPaidOrder(customer.token, admin.token)
    const total = Number(order.total)
    const partial = Math.max(1000, Math.floor(total / 2))
    const remaining = total - partial

    const requested = await app.inject({
      method: 'POST',
      url: `/api/v1/payments/${payment.id}/refunds`,
      headers: authHeader(customer.token),
      payload: { amount: partial, reason: 'کاهش دامنه پروژه' },
    })
    expect(requested.statusCode).toBe(201)
    const refund = requested.json().refund
    expect(refund).toMatchObject({
      paymentId: payment.id,
      orderId: order.id,
      amount: partial,
      status: 'pending',
      providerRef: null,
      payment: { id: payment.id, refundedAmount: 0, status: 'paid' },
    })

    const duplicate = await app.inject({
      method: 'POST',
      url: `/api/v1/payments/${payment.id}/refunds`,
      headers: authHeader(customer.token),
      payload: { amount: 1000, reason: 'تکراری' },
    })
    expect(duplicate.statusCode).toBe(409)
    expect(duplicate.json().error.code).toBe('refund_pending_exists')

    const foreignRequest = await app.inject({
      method: 'POST',
      url: `/api/v1/payments/${payment.id}/refunds`,
      headers: authHeader(other.token),
      payload: { amount: 1000, reason: 'غیرمجاز' },
    })
    expect(foreignRequest.statusCode).toBe(404)

    const foreignList = await app.inject({
      method: 'GET',
      url: '/api/v1/refunds',
      headers: authHeader(other.token),
    })
    expect(foreignList.statusCode).toBe(200)
    expect(foreignList.json().items).toHaveLength(0)

    const customerList = await app.inject({
      method: 'GET',
      url: '/api/v1/refunds',
      headers: authHeader(customer.token),
    })
    expect(customerList.json().total).toBe(1)
    expect(customerList.json().items[0]).toMatchObject({ id: refund.id, status: 'pending' })

    const customerAdminList = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/refunds',
      headers: authHeader(customer.token),
    })
    expect(customerAdminList.statusCode).toBe(403)

    const adminList = await app.inject({
      method: 'GET',
      url: `/api/v1/admin/refunds?status=pending&query=${encodeURIComponent(order.code as string)}`,
      headers: authHeader(admin.token),
    })
    expect(adminList.statusCode).toBe(200)
    expect(adminList.json().total).toBe(1)
    expect(adminList.json().items[0].order.code).toBe(order.code)

    const missingProviderRef = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/refunds/${refund.id}/approve`,
      headers: authHeader(admin.token),
      payload: {},
    })
    expect(missingProviderRef.statusCode).toBe(400)
    expect(missingProviderRef.json().error.code).toBe('provider_ref_required')

    const approved = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/refunds/${refund.id}/approve`,
      headers: authHeader(admin.token),
      payload: { providerRef: 'MANUAL-RF-1', note: 'تسویه دستی انجام شد' },
    })
    expect(approved.statusCode).toBe(200)
    expect(approved.json().refund).toMatchObject({
      id: refund.id,
      status: 'approved',
      providerRef: 'MANUAL-RF-1',
      reviewNote: 'تسویه دستی انجام شد',
      payment: { refundedAmount: partial, status: 'paid' },
    })

    const approveAgain = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/refunds/${refund.id}/approve`,
      headers: authHeader(admin.token),
      payload: { providerRef: 'AGAIN' },
    })
    expect(approveAgain.statusCode).toBe(409)
    expect(approveAgain.json().error.code).toBe('refund_not_pending')

    const orderAfterPartial = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}`,
      headers: authHeader(customer.token),
    })
    const paidPayment = orderAfterPartial.json().order.payments.find((item: { id: string }) => item.id === payment.id)
    expect(paidPayment).toMatchObject({ status: 'paid', refundedAmount: partial })
    expect(paidPayment.refundedAt).toBeTruthy()

    const orderEvents = orderAfterPartial.json().order.events.map((event: { type: string }) => event.type)
    expect(orderEvents).toEqual(expect.arrayContaining(['refund_requested', 'refund_approved']))

    const notifications = await app.inject({
      method: 'GET',
      url: '/api/v1/notifications',
      headers: authHeader(customer.token),
    })
    expect(
      notifications
        .json()
        .items.some((item: { type: string; title: string }) => item.type === 'refund' && item.title.includes('تأیید')),
    ).toBe(true)

    const secondRequest = await app.inject({
      method: 'POST',
      url: `/api/v1/payments/${payment.id}/refunds`,
      headers: authHeader(customer.token),
      payload: { amount: remaining, reason: 'بازپرداخت کامل باقی‌مانده' },
    })
    expect(secondRequest.statusCode).toBe(201)
    const secondRefund = secondRequest.json().refund
    const secondApprove = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/refunds/${secondRefund.id}/approve`,
      headers: authHeader(admin.token),
      payload: { providerRef: 'MANUAL-RF-2' },
    })
    expect(secondApprove.statusCode).toBe(200)
    expect(secondApprove.json().refund.payment).toMatchObject({ status: 'refunded', refundedAmount: total })

    const thirdRequest = await app.inject({
      method: 'POST',
      url: `/api/v1/payments/${payment.id}/refunds`,
      headers: authHeader(customer.token),
      payload: { amount: 1, reason: 'پس از بازپرداخت کامل' },
    })
    expect(thirdRequest.statusCode).toBe(409)
    expect(thirdRequest.json().error.code).toBe('payment_not_refundable')

    await waitFor(() => false, 60)
    const auditLogs = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/audit-logs?action=refund.approved',
      headers: authHeader(admin.token),
    })
    expect(auditLogs.statusCode).toBe(200)
    expect(auditLogs.json().total).toBe(2)
    const auditLog = auditLogs.json().items[0]
    expect(auditLog).toMatchObject({
      action: 'refund.approved',
      entityType: 'refund',
      actorPhone: TEST_ADMIN_PHONE,
      metadata: { method: 'POST', statusCode: 200 },
    })
  })

  it('rejects refund requests and enforces the refund request rate limit', async () => {
    const customer = await login(app, '09121660004')
    const admin = await login(app, TEST_ADMIN_PHONE)
    const { payment } = await createPaidOrder(customer.token, admin.token)

    const requested = await app.inject({
      method: 'POST',
      url: `/api/v1/payments/${payment.id}/refunds`,
      headers: authHeader(customer.token),
      payload: { amount: 1000, reason: 'درخواست ردشونده' },
    })
    expect(requested.statusCode).toBe(201)
    const rejected = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/refunds/${requested.json().refund.id}/reject`,
      headers: authHeader(admin.token),
      payload: { reason: 'شرایط بازپرداخت فراهم نیست' },
    })
    expect(rejected.statusCode).toBe(200)
    expect(rejected.json().refund).toMatchObject({ status: 'rejected', reviewNote: 'شرایط بازپرداخت فراهم نیست' })

    const tooMuch = await app.inject({
      method: 'POST',
      url: `/api/v1/payments/${payment.id}/refunds`,
      headers: authHeader(customer.token),
      payload: { amount: 9_999_999_999, reason: 'بیش از مبلغ' },
    })
    expect(tooMuch.statusCode).toBe(400)
    expect(tooMuch.json().error.code).toBe('refund_amount_exceeds_remaining')

    // 5 requests per window are allowed; fill the remaining window and expect 429.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const extra = await app.inject({
        method: 'POST',
        url: `/api/v1/payments/${payment.id}/refunds`,
        headers: authHeader(customer.token),
        payload: { amount: 1000, reason: 'درخواست مکرر' },
      })
      expect(extra.statusCode).toBeLessThan(500)
    }
    const limited = await app.inject({
      method: 'POST',
      url: `/api/v1/payments/${payment.id}/refunds`,
      headers: authHeader(customer.token),
      payload: { amount: 1000, reason: 'درخواست بیش از حد' },
    })
    expect(limited.statusCode).toBe(429)
    expect(limited.json().error.code).toBe('rate_limited')
  })

  it('uses the optional gateway refund adapter and still updates payment state', async () => {
    const customer = await login(app, '09121660003')
    const admin = await login(app, TEST_ADMIN_PHONE)
    const { order, payment } = await createPaidOrder(customer.token, admin.token, { provider: 'zarinpal' })
    const total = Number(order.total)
    const request = await app.inject({
      method: 'POST',
      url: `/api/v1/payments/${payment.id}/refunds`,
      headers: authHeader(customer.token),
      payload: { amount: total, reason: 'بازگشت کامل' },
    })
    expect(request.statusCode).toBe(201)
    const approve = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/refunds/${request.json().refund.id}/approve`,
      headers: authHeader(admin.token),
      payload: {},
    })
    expect(approve.statusCode).toBe(200)
    expect(refundCalls).toHaveLength(1)
    expect(refundCalls[0]).toMatchObject({
      authority: 'ZP-1',
      amountToman: total,
      orderId: order.id,
      orderCode: order.code,
      paymentId: payment.id,
    })
    expect(approve.json().refund).toMatchObject({
      status: 'approved',
      providerRef: 'ZP-REFUND-1',
      payment: { status: 'refunded', refundedAmount: total },
    })
  })
})

describe('notifications and realtime streams', () => {
  it('lists, filters and marks server notifications as read', async () => {
    const customer = await login(app, '09121660010')
    const other = await login(app, '09121660011')
    const admin = await login(app, TEST_ADMIN_PHONE)
    const order = await createDirectOrder(app, customer.token)

    const list = await app.inject({
      method: 'GET',
      url: '/api/v1/notifications',
      headers: authHeader(customer.token),
    })
    expect(list.statusCode).toBe(200)
    const notification = list
      .json()
      .items.find(
        (item: { type: string; metadata: { orderId?: string } }) =>
          item.type === 'order_created' && item.metadata.orderId === order.id,
      )
    expect(notification).toBeTruthy()
    expect(list.json().unreadCount).toBeGreaterThan(0)
    expect(list.json().latestSeq).toBeGreaterThan(0)

    const adminList = await app.inject({
      method: 'GET',
      url: '/api/v1/notifications',
      headers: authHeader(admin.token),
    })
    expect(
      adminList
        .json()
        .items.some(
          (item: { type: string; metadata: { orderId?: string } }) =>
            item.type === 'order_created' && item.metadata.orderId === order.id,
        ),
    ).toBe(true)

    const markRead = await app.inject({
      method: 'POST',
      url: `/api/v1/notifications/${notification.id}/read`,
      headers: authHeader(customer.token),
    })
    expect(markRead.statusCode).toBe(200)
    expect(markRead.json().notification.readAt).toBeTruthy()

    const foreignMark = await app.inject({
      method: 'POST',
      url: `/api/v1/notifications/${notification.id}/read`,
      headers: authHeader(other.token),
    })
    expect(foreignMark.statusCode).toBe(404)

    const unread = await app.inject({
      method: 'GET',
      url: '/api/v1/notifications?unreadOnly=true',
      headers: authHeader(customer.token),
    })
    expect(unread.json().items.every((item: { readAt: string | null }) => item.readAt === null)).toBe(true)

    const readAll = await app.inject({
      method: 'POST',
      url: '/api/v1/notifications/read-all',
      headers: authHeader(customer.token),
    })
    expect(readAll.json()).toEqual({ ok: true, unreadCount: 0 })

    const afterReadAll = await app.inject({
      method: 'GET',
      url: '/api/v1/notifications',
      headers: authHeader(customer.token),
    })
    expect(afterReadAll.json().unreadCount).toBe(0)
  })

  it('replays notifications and order events over SSE with Last-Event-ID and enforces the connection cap', async () => {
    const customer = await login(app, '09121660020')
    const other = await login(app, '09121660021')
    const order = await createDirectOrder(app, customer.token)

    const notifications = await app.inject({
      method: 'GET',
      url: '/api/v1/notifications',
      headers: authHeader(customer.token),
    })
    const latestSeq = notifications.json().latestSeq as number
    const replay = await openSse('/api/v1/notifications/stream', customer.token, {
      'last-event-id': String(latestSeq - 1),
    })
    expect(replay.response.status).toBe(200)
    expect(replay.response.headers.get('content-type')).toContain('text/event-stream')
    const replayText = await readSseUntil(
      replay,
      (text) => text.includes('event: notification') && text.includes('event: connected'),
    )
    replay.controller.abort()
    await replay.reader.cancel().catch(() => undefined)
    expect(replayText).toContain(`"seq":${latestSeq}`)
    expect(replayText).toContain('event: notification')

    const orderDetail = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}`,
      headers: authHeader(customer.token),
    })
    expect(orderDetail.json().order.events.length).toBeGreaterThan(0)
    const orderStream = await openSse(`/api/v1/orders/${order.id}/stream`, customer.token, {
      'last-event-id': '0',
    })
    expect(orderStream.response.status).toBe(200)
    const orderText = await readSseUntil(
      orderStream,
      (text) =>
        text.includes('event: order_event') && text.includes('order_created') && text.includes('event: connected'),
    )
    orderStream.controller.abort()
    await orderStream.reader.cancel().catch(() => undefined)
    expect(orderText).toContain('event: order_event')
    expect(orderText).toContain('order_created')

    const forbiddenStream = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}/stream`,
      headers: authHeader(other.token),
    })
    expect(forbiddenStream.statusCode).toBe(404)

    const originalMax = app.deps.config.SSE_MAX_CONNECTIONS_PER_USER
    app.deps.config.SSE_MAX_CONNECTIONS_PER_USER = 1
    try {
      const first = await openSse('/api/v1/notifications/stream', customer.token)
      expect(first.response.status).toBe(200)
      const firstText = await readSseUntil(first, (text) => text.includes('event: connected'))
      expect(firstText).toContain(': connected')

      const second = await fetch(`${baseUrl}/api/v1/notifications/stream`, {
        headers: { authorization: `Bearer ${customer.token}`, accept: 'text/event-stream' },
      })
      expect(second.status).toBe(429)
      expect(await second.json()).toMatchObject({ error: { code: 'sse_connection_limit' } })

      first.controller.abort()
      await first.reader.cancel().catch(() => undefined)
      await waitFor(() => app.deps.sseLimiter.countFor(customer.user.id) === 0)
      expect(app.deps.sseLimiter.countFor(customer.user.id)).toBe(0)
    } finally {
      app.deps.config.SSE_MAX_CONNECTIONS_PER_USER = originalMax
    }

    app.deps.config.REALTIME_ENABLED = false
    try {
      const disabled = await app.inject({
        method: 'GET',
        url: '/api/v1/notifications/stream',
        headers: authHeader(customer.token),
      })
      expect(disabled.statusCode).toBe(503)
      expect(disabled.json().error.code).toBe('realtime_disabled')
    } finally {
      app.deps.config.REALTIME_ENABLED = true
    }
  })
})

describe('admin reports, CSV and audit logs', () => {
  it('computes net revenue, receivables, exports CSV safely and records audit logs', async () => {
    const customer = await login(app, '09121660030')
    const admin = await login(app, TEST_ADMIN_PHONE)
    await app.inject({
      method: 'PATCH',
      url: '/api/v1/auth/me',
      headers: authHeader(customer.token),
      payload: { fullName: '=1+1' },
    })
    const { order, payment, invoice } = await createPaidOrder(customer.token, admin.token)
    const total = Number(order.total)
    const refundAmount = 5000
    const request = await app.inject({
      method: 'POST',
      url: `/api/v1/payments/${payment.id}/refunds`,
      headers: authHeader(customer.token),
      payload: { amount: refundAmount, reason: 'تعدیل مبلغ' },
    })
    expect(request.statusCode).toBe(201)
    const approved = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/refunds/${request.json().refund.id}/approve`,
      headers: authHeader(admin.token),
      payload: { providerRef: 'RF-REPORT-1' },
    })
    expect(approved.statusCode).toBe(200)

    const secondOrder = await createDirectOrder(app, customer.token, { title: '=SUM(A1:A2)' })
    const manualInvoiceResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/invoices',
      headers: authHeader(admin.token),
      payload: { orderId: secondOrder.id },
    })
    expect(manualInvoiceResponse.statusCode).toBe(201)
    const manualInvoice = manualInvoiceResponse.json().invoice

    const today = new Date().toISOString().slice(0, 10)
    const overview = await app.inject({
      method: 'GET',
      url: `/api/v1/admin/reports/overview?from=${today}&to=${today}`,
      headers: authHeader(admin.token),
    })
    expect(overview.statusCode).toBe(200)
    expect(overview.json()).toMatchObject({
      range: { from: today, to: today },
      revenue: { grossPaid: total, refunds: refundAmount, net: total - refundAmount, paymentsCount: 1 },
      receivables: { unpaidInvoicesTotal: manualInvoice.amount, unpaidInvoicesCount: 1 },
      invoices: { paid: 1, issued: 1 },
      orders: { total: 2, submitted: 2 },
      refunds: { approved: 1, approvedAmount: refundAmount },
    })

    const paymentsReport = await app.inject({
      method: 'GET',
      url: `/api/v1/admin/reports/payments?from=${today}&to=${today}`,
      headers: authHeader(admin.token),
    })
    expect(paymentsReport.statusCode).toBe(200)
    expect(paymentsReport.json().summary).toMatchObject({
      count: 1,
      grossPaid: total,
      refunds: refundAmount,
      net: total - refundAmount,
    })
    expect(paymentsReport.json().items[0]).toMatchObject({
      id: payment.id,
      refundedAmount: refundAmount,
      amount: total,
    })

    const invoicesCsv = await app.inject({
      method: 'GET',
      url: `/api/v1/admin/reports/invoices.csv?from=${today}&to=${today}`,
      headers: authHeader(admin.token),
    })
    expect(invoicesCsv.statusCode).toBe(200)
    expect(invoicesCsv.headers['content-type']).toContain('text/csv')
    expect(invoicesCsv.headers['content-disposition']).toContain('attachment')
    expect(invoicesCsv.body.charCodeAt(0)).toBe(0xfeff)
    expect(invoicesCsv.body).toContain(invoice?.number as string)
    expect(invoicesCsv.body).toContain(manualInvoice.number)
    expect(invoicesCsv.body).toContain("'=1+1")
    expect(invoicesCsv.body).toContain("'=SUM(A1:A2)")

    const paymentsCsv = await app.inject({
      method: 'GET',
      url: `/api/v1/admin/reports/payments.csv?from=${today}&to=${today}`,
      headers: authHeader(admin.token),
    })
    expect(paymentsCsv.statusCode).toBe(200)
    expect(paymentsCsv.body.charCodeAt(0)).toBe(0xfeff)
    expect(paymentsCsv.body).toContain("'=1+1")
    expect(paymentsCsv.body).toContain(order.code)

    const contractsReport = await app.inject({
      method: 'GET',
      url: `/api/v1/admin/reports/contracts?from=${today}&to=${today}`,
      headers: authHeader(admin.token),
    })
    expect(contractsReport.statusCode).toBe(200)
    expect(contractsReport.json()).toMatchObject({
      total: 0,
      summary: { count: 0, signedCount: 0, pendingCount: 0, cancelledCount: 0 },
    })

    const customerForbidden = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/reports/overview',
      headers: authHeader(customer.token),
    })
    expect(customerForbidden.statusCode).toBe(403)

    const auditForbidden = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/audit-logs',
      headers: authHeader(customer.token),
    })
    expect(auditForbidden.statusCode).toBe(403)

    await waitFor(() => false, 60)
    const auditLogs = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/audit-logs',
      headers: authHeader(admin.token),
    })
    expect(auditLogs.statusCode).toBe(200)
    expect(auditLogs.json().total).toBeGreaterThan(0)
    expect(auditLogs.json().items.some((item: { action: string }) => item.action === 'refund.approved')).toBe(true)
    expect(auditLogs.json().items.some((item: { action: string }) => item.action.includes('/admin/invoices'))).toBe(
      true,
    )
    const auditPage = await app.inject({
      method: 'GET',
      url: `/api/v1/admin/audit-logs?action=refund.approved&page=1&pageSize=5`,
      headers: authHeader(admin.token),
    })
    expect(auditPage.json().items[0]).toMatchObject({
      action: 'refund.approved',
      entityType: 'refund',
      actorPhone: TEST_ADMIN_PHONE,
    })
  })
})

describe('document jobs and signed contract immutability', () => {
  it('retries failed document jobs with exponential backoff and marks exhausted jobs failed', async () => {
    const customer = await login(app, '09121660040')
    const admin = await login(app, TEST_ADMIN_PHONE)
    storage.failPuts = true
    const { order, invoice } = await createPaidOrder(customer.token, admin.token)
    expect(invoice?.pdfStatus).toBe('unavailable')

    const [job] = await app.deps.db
      .select()
      .from(documentJobs)
      .where(eq(documentJobs.entityId, invoice!.id as string))
    expect(job).toMatchObject({ entityType: 'invoice', status: 'pending', attempts: 1 })
    const backoffMs = app.deps.config.DOCUMENT_JOB_BACKOFF_SECONDS * 1000
    const firstDelay = job.runAfter.getTime() - Date.now()
    expect(firstDelay).toBeGreaterThan(backoffMs * 0.5)
    expect(firstDelay).toBeLessThanOrEqual(backoffMs + 1000)

    await app.deps.db
      .update(documentJobs)
      .set({ runAfter: new Date(Date.now() - 1000) })
      .where(eq(documentJobs.id, job.id))
    const retried = await processDueDocumentJobs(app.deps)
    expect(retried).toMatchObject({ processed: 1, retried: 1, succeeded: 0, failed: 0 })
    const [retryJob] = await app.deps.db.select().from(documentJobs).where(eq(documentJobs.id, job.id))
    expect(retryJob).toMatchObject({ status: 'pending', attempts: 2 })
    const secondDelay = retryJob.runAfter.getTime() - Date.now()
    expect(secondDelay).toBeGreaterThan(backoffMs * 1.5)
    expect(secondDelay).toBeLessThanOrEqual(backoffMs * 2 + 1000)

    storage.failPuts = false
    await app.deps.db
      .update(documentJobs)
      .set({ runAfter: new Date(Date.now() - 1000) })
      .where(eq(documentJobs.id, job.id))
    const recovered = await processDueDocumentJobs(app.deps)
    expect(recovered).toMatchObject({ processed: 1, succeeded: 1, retried: 0, failed: 0 })
    const [doneJob] = await app.deps.db.select().from(documentJobs).where(eq(documentJobs.id, job.id))
    expect(doneJob.status).toBe('done')
    const orderAfterRecovery = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}`,
      headers: authHeader(customer.token),
    })
    expect(orderAfterRecovery.json().order.invoices[0]).toMatchObject({ pdfStatus: 'ready', pdfAvailable: true })
    expect(
      orderAfterRecovery.json().order.events.some((event: { type: string }) => event.type === 'document_generated'),
    ).toBe(true)

    storage.failPuts = true
    const failingOrder = await createPaidOrder(customer.token, admin.token)
    expect(failingOrder.invoice?.pdfStatus).toBe('unavailable')
    const [failingJob] = await app.deps.db
      .select()
      .from(documentJobs)
      .where(eq(documentJobs.entityId, failingOrder.invoice!.id as string))
    await app.deps.db
      .update(documentJobs)
      .set({ maxAttempts: 1, runAfter: new Date(Date.now() - 1000) })
      .where(eq(documentJobs.id, failingJob.id))
    const exhausted = await processDueDocumentJobs(app.deps)
    expect(exhausted).toMatchObject({ processed: 1, failed: 1, retried: 0, succeeded: 0 })
    const [failedJob] = await app.deps.db.select().from(documentJobs).where(eq(documentJobs.id, failingJob.id))
    expect(failedJob.status).toBe('failed')
    const failedOrder = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${failingOrder.order.id}`,
      headers: authHeader(customer.token),
    })
    expect(failedOrder.json().order.invoices[0]).toMatchObject({ pdfStatus: 'failed' })
    expect(failedOrder.json().order.events.some((event: { type: string }) => event.type === 'document_failed')).toBe(
      true,
    )
  })

  it('keeps signed contracts immutable when regenerating their PDF', async () => {
    const customer = await login(app, '09121660041')
    const admin = await login(app, TEST_ADMIN_PHONE)
    const order = await createDirectOrder(app, customer.token)
    const created = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/contracts',
      headers: authHeader(admin.token),
      payload: { orderId: order.id, title: 'قرارداد آزمایشی امضا' },
    })
    expect(created.statusCode).toBe(201)
    const contract = created.json().contract
    await app.inject({
      method: 'POST',
      url: `/api/v1/admin/contracts/${contract.id}/send`,
      headers: authHeader(admin.token),
    })
    const otp = await app.inject({
      method: 'POST',
      url: `/api/v1/contracts/${contract.id}/sign/otp`,
      headers: authHeader(customer.token),
      payload: { fullName: 'امضاکننده آزمایشی' },
    })
    expect(otp.statusCode).toBe(200)
    const signed = await app.inject({
      method: 'POST',
      url: `/api/v1/contracts/${contract.id}/sign/confirm`,
      headers: authHeader(customer.token),
      payload: { code: otp.json().devCode },
    })
    expect(signed.statusCode).toBe(200)
    const signedContract = signed.json().contract
    const keysBefore = [...storage.objects.keys()].filter((key) => key.startsWith('contracts/'))

    const regenerated = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/contracts/${contract.id}/regenerate`,
      headers: authHeader(admin.token),
    })
    expect(regenerated.statusCode).toBe(200)
    const regeneratedContract = regenerated.json().contract
    expect(regeneratedContract).toMatchObject({
      id: signedContract.id,
      status: 'signed',
      body: signedContract.body,
      contentHash: signedContract.contentHash,
      signerName: signedContract.signerName,
      signerPhone: signedContract.signerPhone,
      signedAt: signedContract.signedAt,
      signatureMethod: 'sms_otp',
      pdfStatus: 'ready',
    })
    const keysAfter = [...storage.objects.keys()].filter((key) => key.startsWith('contracts/'))
    expect(keysAfter.length).toBe(keysBefore.length + 1)

    const verify = await app.inject({
      method: 'GET',
      url: `/api/v1/contracts/verify/${signedContract.contentHash}`,
    })
    expect(verify.json()).toMatchObject({ valid: true, contract: { id: contract.id } })
  })
})

describe('SEO endpoints', () => {
  it('serves robots.txt and sitemap.xml at root and under the API prefix with indexing toggle', async () => {
    for (const path of ['/robots.txt', '/api/v1/seo/robots.txt']) {
      const response = await app.inject({ method: 'GET', url: path })
      expect(response.statusCode).toBe(200)
      expect(response.headers['content-type']).toContain('text/plain')
      expect(response.body).toContain('Sitemap: http://localhost:5173/sitemap.xml')
      expect(response.body).toContain('Disallow: /admin')
    }
    for (const path of ['/sitemap.xml', '/api/v1/seo/sitemap.xml']) {
      const response = await app.inject({ method: 'GET', url: path })
      expect(response.statusCode).toBe(200)
      expect(response.headers['content-type']).toContain('application/xml')
      expect(response.body).toContain('<urlset')
      expect(response.body).toContain('http://localhost:5173/services/')
      expect(response.body).toContain('http://localhost:5173/pricing')
    }

    app.deps.config.SEO_INDEXING_ENABLED = false
    try {
      const robots = await app.inject({ method: 'GET', url: '/robots.txt' })
      expect(robots.body).toContain('Disallow: /')
      expect(robots.body).not.toContain('Sitemap:')
      const sitemap = await app.inject({ method: 'GET', url: '/sitemap.xml' })
      expect(sitemap.body).toContain('<urlset')
      expect(sitemap.body).not.toContain('<url>')
    } finally {
      app.deps.config.SEO_INDEXING_ENABLED = true
    }
  })
})
