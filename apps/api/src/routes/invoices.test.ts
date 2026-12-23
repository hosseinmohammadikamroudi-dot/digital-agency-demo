import type { FastifyInstance } from 'fastify'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  MemoryStorageProvider,
  TEST_ADMIN_PHONE,
  authHeader,
  createDirectOrder,
  createTestApp,
  login,
  resetTestState,
} from '../test/helpers'

let app: FastifyInstance
let storage: MemoryStorageProvider

beforeAll(async () => {
  storage = new MemoryStorageProvider({
    ...(await import('../config/env')).loadConfig(process.env),
  })
  app = await createTestApp({ storage })
})

afterAll(async () => {
  await app.close()
})

beforeEach(async () => {
  await resetTestState(app)
  storage.objects.clear()
})

async function createPaidOrder(token: string): Promise<{ order: Record<string, unknown>; paymentId: string }> {
  const order = await createDirectOrder(app, token)
  const manual = await app.inject({
    method: 'POST',
    url: `/api/v1/orders/${order.id}/payments`,
    headers: authHeader(token),
    payload: { provider: 'manual' },
  })
  expect(manual.statusCode).toBe(201)
  return { order, paymentId: manual.json().payment.id as string }
}

describe('invoices', () => {
  it('lists, details and downloads an invoice for its owner and hides it from other customers', async () => {
    const customer = await login(app, '09121330001')
    const other = await login(app, '09121330002')
    const admin = await login(app, TEST_ADMIN_PHONE)
    const { order, paymentId } = await createPaidOrder(customer.token)

    const confirm = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments/${paymentId}/confirm`,
      headers: authHeader(admin.token),
    })
    expect(confirm.statusCode).toBe(200)

    const listed = await app.inject({
      method: 'GET',
      url: '/api/v1/invoices',
      headers: authHeader(customer.token),
    })
    expect(listed.statusCode).toBe(200)
    expect(listed.json()).toMatchObject({ total: 1, page: 1 })
    const invoice = listed.json().items[0]
    expect(invoice).toMatchObject({
      orderId: order.id,
      status: 'paid',
      amount: order.total,
      pdfAvailable: true,
    })
    expect(invoice.order).toMatchObject({ id: order.id, code: order.code })

    const detail = await app.inject({
      method: 'GET',
      url: `/api/v1/invoices/${invoice.id}`,
      headers: authHeader(customer.token),
    })
    expect(detail.statusCode).toBe(200)
    const detailInvoice = detail.json().invoice
    expect(detailInvoice.items.length).toBeGreaterThan(0)
    expect(detailInvoice.seller.name).toBeTruthy()
    expect(detailInvoice.subtotal + detailInvoice.taxAmount).toBe(detailInvoice.amount)

    const download = await app.inject({
      method: 'GET',
      url: `/api/v1/invoices/${invoice.id}/download`,
      headers: authHeader(customer.token),
    })
    expect(download.statusCode).toBe(200)
    expect(download.json()).toMatchObject({ expiresInSeconds: 600, format: 'pdf' })
    expect(download.json().filename).toBe(`invoice-${invoice.number}.pdf`)
    expect(download.json().url).toContain('X-Amz-Signature=')
    expect([...storage.objects.keys()].some((key) => key.startsWith('invoices/'))).toBe(true)

    const foreignList = await app.inject({
      method: 'GET',
      url: '/api/v1/invoices',
      headers: authHeader(other.token),
    })
    expect(foreignList.json().items).toHaveLength(0)
    const foreignDetail = await app.inject({
      method: 'GET',
      url: `/api/v1/invoices/${invoice.id}`,
      headers: authHeader(other.token),
    })
    expect(foreignDetail.statusCode).toBe(404)
    const foreignDownload = await app.inject({
      method: 'GET',
      url: `/api/v1/invoices/${invoice.id}/download`,
      headers: authHeader(other.token),
    })
    expect(foreignDownload.statusCode).toBe(404)

    const unauthenticated = await app.inject({ method: 'GET', url: '/api/v1/invoices' })
    expect(unauthenticated.statusCode).toBe(401)
  })

  it('manages invoices in admin: list, create manual invoice, regenerate, void and permissions', async () => {
    const customer = await login(app, '09121330003')
    const admin = await login(app, TEST_ADMIN_PHONE)
    const sales = await login(app, '09121330004')
    await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/users/${sales.user.id}`,
      headers: authHeader(admin.token),
      payload: { roleId: 'sales-manager' },
    })

    const first = await createDirectOrder(app, customer.token)

    const forbidden = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/invoices',
      headers: authHeader(sales.token),
    })
    expect(forbidden.statusCode).toBe(403)

    const created = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/invoices',
      headers: authHeader(admin.token),
      payload: {
        orderId: first.id,
        taxRate: 10,
        items: [{ description: 'طراحی رابط کاربری', quantity: 2, unitPrice: 5000000 }],
      },
    })
    expect(created.statusCode).toBe(201)
    const invoice = created.json().invoice
    expect(invoice).toMatchObject({
      orderId: first.id,
      amount: 10000000,
      subtotal: 9090909,
      taxAmount: 909091,
      taxRate: 10,
      status: 'issued',
      sequenceNumber: 1,
    })
    expect(invoice.number).toMatch(/^INV-\d{4}-0001$/)
    expect(invoice.items).toHaveLength(1)
    expect(invoice.pdfAvailable).toBe(true)

    const duplicate = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/invoices',
      headers: authHeader(admin.token),
      payload: { orderId: first.id },
    })
    expect(duplicate.statusCode).toBe(409)
    expect(duplicate.json().error.code).toBe('invoice_already_exists')

    const adminList = await app.inject({
      method: 'GET',
      url: `/api/v1/admin/invoices?query=${encodeURIComponent(invoice.number)}`,
      headers: authHeader(admin.token),
    })
    expect(adminList.statusCode).toBe(200)
    expect(adminList.json().total).toBe(1)

    const regenerated = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/invoices/${invoice.id}/regenerate`,
      headers: authHeader(admin.token),
    })
    expect(regenerated.statusCode).toBe(200)
    expect(regenerated.json().invoice.pdfAvailable).toBe(true)

    const adminDownload = await app.inject({
      method: 'GET',
      url: `/api/v1/admin/invoices/${invoice.id}/download`,
      headers: authHeader(admin.token),
    })
    expect(adminDownload.statusCode).toBe(200)
    expect(adminDownload.json().format).toBe('pdf')

    const voided = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/invoices/${invoice.id}/void`,
      headers: authHeader(admin.token),
    })
    expect(voided.statusCode).toBe(200)
    expect(voided.json().invoice.status).toBe('void')

    const recreated = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/invoices',
      headers: authHeader(admin.token),
      payload: { orderId: first.id },
    })
    expect(recreated.statusCode).toBe(201)
    expect(recreated.json().invoice.sequenceNumber).toBe(2)
  })

  it('keeps a single invoice per order when manual payment is confirmed twice and blocks voiding paid invoices', async () => {
    const customer = await login(app, '09121330005')
    const admin = await login(app, TEST_ADMIN_PHONE)
    const order = await createDirectOrder(app, customer.token)
    const manual = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'manual' },
    })
    const paymentId = manual.json().payment.id as string

    for (let index = 0; index < 2; index += 1) {
      const confirm = await app.inject({
        method: 'POST',
        url: `/api/v1/orders/${order.id}/payments/${paymentId}/confirm`,
        headers: authHeader(admin.token),
      })
      expect(confirm.statusCode).toBe(200)
      expect(confirm.json().order.invoices).toHaveLength(1)
    }

    const invoiceId = (
      await app.inject({
        method: 'GET',
        url: `/api/v1/admin/invoices?orderId=${order.id}`,
        headers: authHeader(admin.token),
      })
    ).json().items[0].id as string

    const voidPaid = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/invoices/${invoiceId}/void`,
      headers: authHeader(admin.token),
    })
    expect(voidPaid.statusCode).toBe(409)
    expect(voidPaid.json().error.code).toBe('invoice_paid_locked')
  })
})
