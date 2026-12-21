import type { FastifyInstance } from 'fastify'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  TEST_ADMIN_PHONE,
  authHeader,
  createDirectOrder,
  createTestApp,
  directOrderPayload,
  login,
  resetTestState,
} from '../test/helpers'

let app: FastifyInstance

beforeAll(async () => {
  app = await createTestApp()
})

afterAll(async () => {
  await app.close()
})

beforeEach(async () => {
  await resetTestState(app)
})

describe('estimates', () => {
  it('creates, lists and protects customer estimates', async () => {
    const customer = await login(app, '09121110001')
    const payload = directOrderPayload({ title: undefined })

    const created = await app.inject({
      method: 'POST',
      url: '/api/v1/estimates',
      headers: authHeader(customer.token),
      payload,
    })
    expect(created.statusCode).toBe(201)
    const estimate = created.json().estimate
    expect(estimate.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(estimate.code).toMatch(/^EST-[0-9A-F]{6}$/)
    expect(estimate.status).toBe('saved')
    expect(estimate.selected).toEqual(['web-design'])
    expect(estimate.business.name).toBe('فروشگاه آرام')
    expect(estimate.answers['web-design'].pageCount).toBe(6)
    expect(estimate.answers['web-design'].siteType).toBe('شرکتی و معرفی')
    expect(estimate.total).toBe(estimate.quote.total)
    expect(estimate.total).toBeGreaterThan(0)
    expect(estimate.selectedExtras).toEqual(['analytics'])

    const list = await app.inject({
      method: 'GET',
      url: '/api/v1/estimates',
      headers: authHeader(customer.token),
    })
    expect(list.statusCode).toBe(200)
    expect(list.json().items).toHaveLength(1)

    const single = await app.inject({
      method: 'GET',
      url: `/api/v1/estimates/${estimate.id}`,
      headers: authHeader(customer.token),
    })
    expect(single.statusCode).toBe(200)
    expect(single.json().estimate.id).toBe(estimate.id)

    const other = await login(app, '09121110002')
    const forbidden = await app.inject({
      method: 'GET',
      url: `/api/v1/estimates/${estimate.id}`,
      headers: authHeader(other.token),
    })
    expect(forbidden.statusCode).toBe(404)

    const unauthenticated = await app.inject({ method: 'GET', url: '/api/v1/estimates' })
    expect(unauthenticated.statusCode).toBe(401)
  })
})

describe('orders', () => {
  it('converts an estimate into an order exactly once', async () => {
    const customer = await login(app, '09121110003')
    const estimateResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/estimates',
      headers: authHeader(customer.token),
      payload: directOrderPayload(),
    })
    const estimate = estimateResponse.json().estimate

    const orderResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/orders',
      headers: authHeader(customer.token),
      payload: { estimateId: estimate.id },
    })
    expect(orderResponse.statusCode).toBe(201)
    const order = orderResponse.json().order
    expect(order.code).toMatch(/^ORD-[0-9A-F]{6}$/)
    expect(order.status).toBe('submitted')
    expect(order.progress).toBe(10)
    expect(order.title).toBe('فروشگاه آرام — طراحی و توسعه وب‌سایت')
    expect(order.total).toBe(estimate.total)
    expect(order.monthly).toBe(estimate.monthly)
    expect(order.planSlug).toBe('professional')
    expect(order.planLabel).toBe('حرفه‌ای')
    expect(order.budget).toBe('30-80')
    expect(order.urgency).toBe('normal')
    expect(order.services).toEqual(['web-design'])
    expect(order.business).toMatchObject({
      name: 'فروشگاه آرام',
      industry: 'خرده‌فروشی',
      audience: 'خریداران آنلاین',
      goal: 'افزایش فروش',
    })
    expect(order.nextAction).toContain('تماس')
    expect(order.lineItems.map((line: { id: string }) => line.id)).toEqual(['web-design', 'analytics'])
    expect(order.answers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          serviceId: 'web-design',
          questionId: 'siteType',
          label: 'نوع وب‌سایت',
          value: 'شرکتی و معرفی',
        }),
        expect.objectContaining({ serviceId: 'web-design', questionId: 'pageCount', value: 6 }),
      ]),
    )
    expect(order.milestones).toHaveLength(4)
    expect(order.milestones[0].status).toBe('done')
    expect(order.milestones[1].status).toBe('active')
    expect(order.messages).toHaveLength(1)
    expect(order.messages[0].sender).toBe('system')
    expect(order.files).toEqual([])
    expect(order.payments).toEqual([])
    expect(order.invoices).toEqual([])
    expect(order.contracts).toEqual([])

    const estimateAfter = await app.inject({
      method: 'GET',
      url: `/api/v1/estimates/${estimate.id}`,
      headers: authHeader(customer.token),
    })
    expect(estimateAfter.json().estimate.status).toBe('converted')

    const duplicate = await app.inject({
      method: 'POST',
      url: '/api/v1/orders',
      headers: authHeader(customer.token),
      payload: { estimateId: estimate.id },
    })
    expect(duplicate.statusCode).toBe(409)
    expect(duplicate.json().error.code).toBe('estimate_already_converted')
  })

  it('creates a direct order and scopes listing by role', async () => {
    const customer = await login(app, '09121110004')
    const otherCustomer = await login(app, '09121110005')
    const order = await createDirectOrder(app, customer.token, { title: 'سفارش مستقیم' })
    expect(order.title).toBe('سفارش مستقیم')
    expect(order.status).toBe('submitted')
    expect(order.customer).toMatchObject({ id: customer.user.id, phone: '09121110004' })
    expect(order).toMatchObject({ paidTotal: 0, dueTotal: order.total })

    const ownList = await app.inject({
      method: 'GET',
      url: '/api/v1/orders',
      headers: authHeader(customer.token),
    })
    expect(ownList.statusCode).toBe(200)
    expect(ownList.json()).toMatchObject({ total: 1, page: 1, pageSize: 20 })
    expect(ownList.json().items).toHaveLength(1)
    expect(ownList.json().items[0]).toMatchObject({
      id: order.id,
      customer: { id: customer.user.id, phone: '09121110004' },
      paidTotal: 0,
      dueTotal: order.total,
    })
    expect(ownList.json().items[0].lineItems).toBeUndefined()

    const detailedList = await app.inject({
      method: 'GET',
      url: '/api/v1/orders?details=true',
      headers: authHeader(customer.token),
    })
    expect(detailedList.statusCode).toBe(200)
    expect(detailedList.json().items[0]).toMatchObject({ id: order.id, title: 'سفارش مستقیم' })
    expect(Array.isArray(detailedList.json().items[0].lineItems)).toBe(true)
    expect(Array.isArray(detailedList.json().items[0].milestones)).toBe(true)

    const otherList = await app.inject({
      method: 'GET',
      url: '/api/v1/orders',
      headers: authHeader(otherCustomer.token),
    })
    expect(otherList.json().total).toBe(0)

    const otherDetail = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}`,
      headers: authHeader(otherCustomer.token),
    })
    expect(otherDetail.statusCode).toBe(404)

    const admin = await login(app, TEST_ADMIN_PHONE)
    const adminList = await app.inject({
      method: 'GET',
      url: '/api/v1/orders',
      headers: authHeader(admin.token),
    })
    expect(adminList.json().total).toBe(1)

    const adminDetail = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}`,
      headers: authHeader(admin.token),
    })
    expect(adminDetail.statusCode).toBe(200)
    expect(adminDetail.json().order.id).toBe(order.id)
  })

  it('allows admins to update status and both sides to exchange messages', async () => {
    const customer = await login(app, '09121110006')
    const admin = await login(app, TEST_ADMIN_PHONE)
    const order = await createDirectOrder(app, customer.token)

    const customerMessage = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/messages`,
      headers: authHeader(customer.token),
      payload: { body: 'سلام، درباره زمان‌بندی سؤال دارم.' },
    })
    expect(customerMessage.statusCode).toBe(201)
    expect(customerMessage.json().message).toMatchObject({
      sender: 'customer',
      body: 'سلام، درباره زمان‌بندی سؤال دارم.',
      authorUserId: customer.user.id,
    })

    const adminMessage = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/messages`,
      headers: authHeader(admin.token),
      payload: { body: 'سلام، فردا با شما تماس می‌گیریم.' },
    })
    expect(adminMessage.statusCode).toBe(201)
    expect(adminMessage.json().message.sender).toBe('studio')

    const emptyMessage = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/messages`,
      headers: authHeader(customer.token),
      payload: { body: '   ' },
    })
    expect(emptyMessage.statusCode).toBe(400)

    const forbiddenUpdate = await app.inject({
      method: 'PATCH',
      url: `/api/v1/orders/${order.id}/status`,
      headers: authHeader(customer.token),
      payload: { status: 'in_progress' },
    })
    expect(forbiddenUpdate.statusCode).toBe(403)
    expect(forbiddenUpdate.json().error.code).toBe('forbidden')

    const inProgress = await app.inject({
      method: 'PATCH',
      url: `/api/v1/orders/${order.id}/status`,
      headers: authHeader(admin.token),
      payload: { status: 'in_progress', nextAction: 'جلسه کشف نیازها فردا برگزار می‌شود.' },
    })
    expect(inProgress.statusCode).toBe(200)
    const inProgressOrder = inProgress.json().order
    expect(inProgressOrder.status).toBe('in_progress')
    expect(inProgressOrder.progress).toBe(50)
    expect(inProgressOrder.nextAction).toBe('جلسه کشف نیازها فردا برگزار می‌شود.')
    expect(inProgressOrder.completedAt).toBeNull()
    expect(inProgressOrder.messages.at(-1)).toMatchObject({ sender: 'system' })
    expect(inProgressOrder.messages.at(-1).body).toContain('در حال اجرا')

    const completed = await app.inject({
      method: 'PATCH',
      url: `/api/v1/orders/${order.id}/status`,
      headers: authHeader(admin.token),
      payload: { status: 'completed' },
    })
    expect(completed.statusCode).toBe(200)
    const completedOrder = completed.json().order
    expect(completedOrder.progress).toBe(100)
    expect(completedOrder.completedAt).toBeTruthy()
    expect(completedOrder.milestones.every((milestone: { status: string }) => milestone.status === 'done')).toBe(true)

    const filtered = await app.inject({
      method: 'GET',
      url: '/api/v1/orders?status=completed',
      headers: authHeader(admin.token),
    })
    expect(filtered.json().total).toBe(1)
    const submittedOnly = await app.inject({
      method: 'GET',
      url: '/api/v1/orders?status=submitted',
      headers: authHeader(customer.token),
    })
    expect(submittedOnly.json().total).toBe(0)
  })

  it('attaches uploaded files and creates presigned upload URLs', async () => {
    const customer = await login(app, '09121110007')
    const other = await login(app, '09121110008')
    const order = await createDirectOrder(app, customer.token)

    const attached = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/files`,
      headers: authHeader(customer.token),
      payload: {
        name: 'brief.pdf',
        mimeType: 'application/pdf',
        size: 12345,
        storageKey: 'orders/test/brief.pdf',
      },
    })
    expect(attached.statusCode).toBe(201)
    expect(attached.json().file).toMatchObject({
      name: 'brief.pdf',
      mimeType: 'application/pdf',
      size: 12345,
      storageKey: 'orders/test/brief.pdf',
      status: 'uploaded',
    })

    const detail = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}`,
      headers: authHeader(customer.token),
    })
    expect(detail.json().order.files).toHaveLength(1)
    const fileId = detail.json().order.files[0].id as string

    const download = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}/files/${fileId}/download`,
      headers: authHeader(customer.token),
    })
    expect(download.statusCode).toBe(200)
    expect(download.json()).toMatchObject({ expiresInSeconds: 600 })
    expect(download.json().url).toContain('orders/test/brief.pdf')
    expect(download.json().url).toContain('X-Amz-Signature=')

    const foreignDownload = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}/files/${fileId}/download`,
      headers: authHeader(other.token),
    })
    expect(foreignDownload.statusCode).toBe(404)

    const missingFile = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}/files/00000000-0000-4000-8000-000000000000/download`,
      headers: authHeader(customer.token),
    })
    expect(missingFile.statusCode).toBe(404)

    const presign = await app.inject({
      method: 'POST',
      url: '/api/v1/uploads/presign',
      headers: authHeader(customer.token),
      payload: {
        name: 'Brief.PDF',
        mimeType: 'application/pdf',
        size: 12345,
        orderId: order.id,
      },
    })
    expect(presign.statusCode).toBe(200)
    const upload = presign.json()
    expect(upload.method).toBe('PUT')
    expect(upload.expiresInSeconds).toBe(600)
    expect(upload.headers).toEqual({ 'Content-Type': 'application/pdf' })
    expect(upload.key).toMatch(new RegExp(`^orders/${order.id}/[0-9a-f]{32}\\.pdf$`))
    expect(upload.uploadUrl).toContain(`/agency-files/${upload.key}`)
    expect(upload.uploadUrl).toContain('X-Amz-Signature=')

    const foreignPresign = await app.inject({
      method: 'POST',
      url: '/api/v1/uploads/presign',
      headers: authHeader(other.token),
      payload: { name: 'x.pdf', mimeType: 'application/pdf', size: 10, orderId: order.id },
    })
    expect(foreignPresign.statusCode).toBe(404)

    const anonymous = await app.inject({
      method: 'POST',
      url: '/api/v1/uploads/presign',
      payload: { name: 'x.pdf', mimeType: 'application/pdf', size: 10 },
    })
    expect(anonymous.statusCode).toBe(401)
  })

  it('creates manual payments and validates payment requests', async () => {
    const customer = await login(app, '09121110009')
    const admin = await login(app, TEST_ADMIN_PHONE)
    const order = await createDirectOrder(app, customer.token)

    const manual = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'manual' },
    })
    expect(manual.statusCode).toBe(201)
    expect(manual.json()).toMatchObject({
      payment: {
        orderId: order.id,
        amount: order.total,
        provider: 'manual',
        status: 'pending',
        receipt: null,
        authority: null,
        paidAt: null,
      },
      paymentUrl: null,
    })

    const unconfigured = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'zarinpal' },
    })
    expect(unconfigured.statusCode).toBe(503)
    expect(unconfigured.json().error.code).toBe('payment_not_configured')

    const tooMuch = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'manual', amount: (order.total as number) + 1 },
    })
    expect(tooMuch.statusCode).toBe(400)
    expect(tooMuch.json().error.code).toBe('amount_exceeds_total')

    const zero = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'manual', amount: 0 },
    })
    expect(zero.statusCode).toBe(400)

    await app.inject({
      method: 'PATCH',
      url: `/api/v1/orders/${order.id}/status`,
      headers: authHeader(admin.token),
      payload: { status: 'cancelled' },
    })
    const cancelled = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'manual' },
    })
    expect(cancelled.statusCode).toBe(409)
    expect(cancelled.json().error.code).toBe('order_cancelled')
  })

  it('confirms manual payments as admin, updates totals and issues an invoice', async () => {
    const customer = await login(app, '09121110010')
    const other = await login(app, '09121110011')
    const admin = await login(app, TEST_ADMIN_PHONE)
    const order = await createDirectOrder(app, customer.token)

    const manual = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'manual' },
    })
    expect(manual.statusCode).toBe(201)
    const paymentId = manual.json().payment.id as string

    const forbiddenConfirm = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments/${paymentId}/confirm`,
      headers: authHeader(customer.token),
    })
    expect(forbiddenConfirm.statusCode).toBe(403)

    const foreignConfirm = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments/${paymentId}/confirm`,
      headers: authHeader(other.token),
    })
    expect(foreignConfirm.statusCode).toBe(403)

    const confirmed = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments/${paymentId}/confirm`,
      headers: authHeader(admin.token),
    })
    expect(confirmed.statusCode).toBe(200)
    const confirmedOrder = confirmed.json().order
    expect(confirmedOrder.payments[0]).toMatchObject({
      id: paymentId,
      status: 'paid',
      receipt: `MANUAL-${paymentId.slice(0, 8).toUpperCase()}`,
    })
    expect(confirmedOrder.paidTotal).toBe(order.total)
    expect(confirmedOrder.dueTotal).toBe(0)
    expect(confirmedOrder.invoices).toHaveLength(1)
    expect(confirmedOrder.invoices[0]).toMatchObject({ status: 'paid', amount: order.total })
    expect(confirmedOrder.messages.at(-1).body).toContain('پرداخت به مبلغ')

    const repeatedConfirm = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments/${paymentId}/confirm`,
      headers: authHeader(admin.token),
    })
    expect(repeatedConfirm.statusCode).toBe(200)
    expect(repeatedConfirm.json().order.invoices).toHaveLength(1)

    const paidList = await app.inject({
      method: 'GET',
      url: '/api/v1/orders',
      headers: authHeader(customer.token),
    })
    expect(paidList.json().items[0]).toMatchObject({ paidTotal: order.total, dueTotal: 0 })

    const detailedList = await app.inject({
      method: 'GET',
      url: '/api/v1/orders?details=true',
      headers: authHeader(admin.token),
    })
    expect(detailedList.json().items[0].customer).toMatchObject({ phone: '09121110010' })
    expect(detailedList.json().items[0].paidTotal).toBe(order.total)

    const alreadyPaid = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'manual' },
    })
    expect(alreadyPaid.statusCode).toBe(409)
    expect(alreadyPaid.json().error.code).toBe('order_already_paid')
  })
})
