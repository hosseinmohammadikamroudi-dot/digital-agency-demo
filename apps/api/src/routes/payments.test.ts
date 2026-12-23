import type { FastifyInstance } from 'fastify'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { PaymentGateway, PaymentRequestInput, PaymentVerifyInput, PaymentVerifyResult } from '../providers/payment'
import { authHeader, createDirectOrder, createTestApp, login, resetTestState } from '../test/helpers'

let app: FastifyInstance

const zarinpalRequests: PaymentRequestInput[] = []
const zarinpalVerifies: PaymentVerifyInput[] = []
const idpayRequests: PaymentRequestInput[] = []
const idpayVerifies: PaymentVerifyInput[] = []
let zarinpalCounter = 0
let idpayCounter = 0
let zarinpalVerifyResult: PaymentVerifyResult = { ok: true, refId: 'REF-100' }
let idpayVerifyResult: PaymentVerifyResult = { ok: true, refId: 'TRACK-1' }

const fakeZarinpal: PaymentGateway = {
  provider: 'zarinpal',
  async request(input) {
    zarinpalRequests.push(input)
    zarinpalCounter += 1
    return {
      authority: `ZP-${zarinpalCounter}`,
      paymentUrl: `https://payment.zarinpal.com/pg/StartPay/ZP-${zarinpalCounter}`,
    }
  },
  async verify(input) {
    zarinpalVerifies.push(input)
    return zarinpalVerifyResult
  },
}

const fakeIdpay: PaymentGateway = {
  provider: 'idpay',
  async request(input) {
    idpayRequests.push(input)
    idpayCounter += 1
    return {
      authority: `ID-${idpayCounter}`,
      paymentUrl: `https://idpay.ir/p/ID-${idpayCounter}`,
    }
  },
  async verify(input) {
    idpayVerifies.push(input)
    return idpayVerifyResult
  },
}

beforeAll(async () => {
  app = await createTestApp({ paymentGateways: { zarinpal: fakeZarinpal, idpay: fakeIdpay } })
})

afterAll(async () => {
  await app.close()
})

beforeEach(async () => {
  await resetTestState(app)
  zarinpalRequests.length = 0
  zarinpalVerifies.length = 0
  idpayRequests.length = 0
  idpayVerifies.length = 0
  zarinpalCounter = 0
  idpayCounter = 0
  zarinpalVerifyResult = { ok: true, refId: 'REF-100' }
  idpayVerifyResult = { ok: true, refId: 'TRACK-1' }
})

describe('Zarinpal payment flow', () => {
  it('creates a payment, verifies the callback and issues a paid invoice', async () => {
    const customer = await login(app, '09121220001')
    const order = await createDirectOrder(app, customer.token)

    const paymentResponse = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'zarinpal' },
    })
    expect(paymentResponse.statusCode).toBe(201)
    const created = paymentResponse.json()
    expect(created.paymentUrl).toBe('https://payment.zarinpal.com/pg/StartPay/ZP-1')
    expect(created.payment).toMatchObject({
      orderId: order.id,
      amount: order.total,
      provider: 'zarinpal',
      status: 'pending',
      authority: 'ZP-1',
    })
    expect(zarinpalRequests).toHaveLength(1)
    expect(zarinpalRequests[0]).toMatchObject({
      amountToman: order.total,
      orderId: order.id,
      orderCode: order.code,
      callbackUrl: 'http://localhost:4000/api/v1/payments/callback/zarinpal',
      mobile: '09121220001',
    })
    expect(zarinpalRequests[0].description).toContain(order.code as string)

    const callback = await app.inject({
      method: 'GET',
      url: '/api/v1/payments/callback/zarinpal?Authority=ZP-1&Status=OK',
    })
    expect(callback.statusCode).toBe(302)
    const redirect = new URL(callback.headers.location as string)
    expect(redirect.origin).toBe('http://localhost:5173')
    expect(redirect.pathname).toBe(`/account/orders/${order.id}`)
    expect(redirect.searchParams.get('payment')).toBe('success')
    expect(redirect.searchParams.get('order')).toBe(order.code)
    expect(redirect.searchParams.get('ref')).toBe('REF-100')

    expect(zarinpalVerifies).toEqual([
      {
        authority: 'ZP-1',
        amountToman: order.total,
        orderId: order.id,
        orderCode: order.code,
      },
    ])

    const detail = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}`,
      headers: authHeader(customer.token),
    })
    const paidOrder = detail.json().order
    expect(paidOrder.payments).toHaveLength(1)
    expect(paidOrder.payments[0]).toMatchObject({
      status: 'paid',
      receipt: 'REF-100',
      authority: 'ZP-1',
    })
    expect(paidOrder.payments[0].paidAt).toBeTruthy()
    expect(paidOrder.invoices).toHaveLength(1)
    expect(paidOrder.invoices[0]).toMatchObject({
      status: 'paid',
      amount: order.total,
    })
    expect(paidOrder.invoices[0].number).toMatch(/^INV-\d{4}-\d{4}$/)
    expect(paidOrder.invoices[0]).toMatchObject({ taxRate: 10 })
    expect(paidOrder.invoices[0].subtotal + paidOrder.invoices[0].taxAmount).toBe(paidOrder.invoices[0].amount)
    expect(paidOrder.messages.some((message: { body: string }) => message.body.includes('REF-100'))).toBe(true)

    const repeated = await app.inject({
      method: 'GET',
      url: '/api/v1/payments/callback/zarinpal?Authority=ZP-1&Status=OK',
    })
    expect(repeated.statusCode).toBe(302)
    expect(new URL(repeated.headers.location as string).searchParams.get('payment')).toBe('success')
    expect(zarinpalVerifies).toHaveLength(1)

    const detailAfterRepeat = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}`,
      headers: authHeader(customer.token),
    })
    expect(detailAfterRepeat.json().order.invoices).toHaveLength(1)
  })

  it('marks cancelled and failed verifications as failed', async () => {
    const customer = await login(app, '09121220002')
    const order = await createDirectOrder(app, customer.token)

    await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'zarinpal' },
    })
    const cancelled = await app.inject({
      method: 'GET',
      url: '/api/v1/payments/callback/zarinpal?Authority=ZP-1&Status=NOK',
    })
    expect(cancelled.statusCode).toBe(302)
    const cancelledRedirect = new URL(cancelled.headers.location as string)
    expect(cancelledRedirect.searchParams.get('payment')).toBe('failed')
    expect(cancelledRedirect.searchParams.get('reason')).toBe('cancelled')
    expect(cancelledRedirect.searchParams.get('order')).toBe(order.code)
    expect(zarinpalVerifies).toHaveLength(0)

    zarinpalVerifyResult = { ok: false, code: -51, message: 'failed' }
    await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'zarinpal' },
    })
    const failedVerify = await app.inject({
      method: 'GET',
      url: '/api/v1/payments/callback/zarinpal?Authority=ZP-2&Status=OK',
    })
    expect(failedVerify.statusCode).toBe(302)
    expect(new URL(failedVerify.headers.location as string).searchParams.get('reason')).toBe('verify_failed')

    const detail = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}`,
      headers: authHeader(customer.token),
    })
    const payments = detail.json().order.payments as { authority: string; status: string }[]
    expect(payments.find((payment) => payment.authority === 'ZP-1')?.status).toBe('failed')
    expect(payments.find((payment) => payment.authority === 'ZP-2')?.status).toBe('failed')
    expect(detail.json().order.invoices).toHaveLength(0)
  })

  it('uses the configured gateway by default and still supports manual payments', async () => {
    const customer = await login(app, '09121220003')
    const order = await createDirectOrder(app, customer.token)

    const defaultGateway = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: {},
    })
    expect(defaultGateway.statusCode).toBe(201)
    expect(defaultGateway.json().payment.provider).toBe('zarinpal')
    expect(defaultGateway.json().paymentUrl).toContain('payment.zarinpal.com')

    const manual = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'manual' },
    })
    expect(manual.statusCode).toBe(201)
    expect(manual.json().payment.provider).toBe('manual')
    expect(manual.json().paymentUrl).toBeNull()
  })

  it('redirects with an error for unknown or missing authorities', async () => {
    const missing = await app.inject({ method: 'GET', url: '/api/v1/payments/callback/zarinpal?Status=OK' })
    expect(missing.statusCode).toBe(302)
    expect(new URL(missing.headers.location as string).searchParams.get('reason')).toBe('missing_authority')

    const unknown = await app.inject({
      method: 'GET',
      url: '/api/v1/payments/callback/zarinpal?Authority=UNKNOWN&Status=OK',
    })
    expect(unknown.statusCode).toBe(302)
    expect(new URL(unknown.headers.location as string).searchParams.get('reason')).toBe('payment_not_found')
  })
})

describe('IDPay payment flow', () => {
  it('verifies successful callbacks and creates an invoice', async () => {
    const customer = await login(app, '09121220004')
    const order = await createDirectOrder(app, customer.token)

    const paymentResponse = await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'idpay' },
    })
    expect(paymentResponse.statusCode).toBe(201)
    expect(paymentResponse.json().paymentUrl).toBe('https://idpay.ir/p/ID-1')
    expect(paymentResponse.json().payment.authority).toBe('ID-1')

    const callback = await app.inject({
      method: 'GET',
      url: `/api/v1/payments/callback/idpay?id=ID-1&order_id=${order.code}&status=100&track_id=555`,
    })
    expect(callback.statusCode).toBe(302)
    const redirect = new URL(callback.headers.location as string)
    expect(redirect.searchParams.get('payment')).toBe('success')
    expect(redirect.searchParams.get('order')).toBe(order.code)
    expect(redirect.searchParams.get('ref')).toBe('TRACK-1')
    expect(idpayVerifies).toEqual([
      {
        authority: 'ID-1',
        amountToman: order.total,
        orderId: order.id,
        orderCode: order.code,
      },
    ])

    const detail = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}`,
      headers: authHeader(customer.token),
    })
    expect(detail.json().order.payments[0]).toMatchObject({ status: 'paid', receipt: 'TRACK-1' })
    expect(detail.json().order.invoices).toHaveLength(1)
  })

  it('rejects mismatched order ids and cancelled callbacks', async () => {
    const customer = await login(app, '09121220005')
    const order = await createDirectOrder(app, customer.token)
    await app.inject({
      method: 'POST',
      url: `/api/v1/orders/${order.id}/payments`,
      headers: authHeader(customer.token),
      payload: { provider: 'idpay' },
    })

    const mismatch = await app.inject({
      method: 'GET',
      url: '/api/v1/payments/callback/idpay?id=ID-1&order_id=ORD-WRONG&status=100',
    })
    expect(mismatch.statusCode).toBe(302)
    expect(new URL(mismatch.headers.location as string).searchParams.get('reason')).toBe('order_mismatch')
    expect(idpayVerifies).toHaveLength(0)

    const cancelled = await app.inject({
      method: 'GET',
      url: `/api/v1/payments/callback/idpay?id=ID-1&order_id=${order.code}&status=7`,
    })
    expect(cancelled.statusCode).toBe(302)
    expect(new URL(cancelled.headers.location as string).searchParams.get('reason')).toBe('cancelled')

    const detail = await app.inject({
      method: 'GET',
      url: `/api/v1/orders/${order.id}`,
      headers: authHeader(customer.token),
    })
    expect(detail.json().order.payments[0].status).toBe('failed')

    const missingId = await app.inject({ method: 'GET', url: '/api/v1/payments/callback/idpay?status=100' })
    expect(missingId.statusCode).toBe(302)
    expect(new URL(missingId.headers.location as string).searchParams.get('reason')).toBe('missing_payment_id')
  })
})
