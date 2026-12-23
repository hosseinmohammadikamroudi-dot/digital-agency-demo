import type { FastifyInstance } from 'fastify'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { loadConfig } from '../config/env'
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
  storage = new MemoryStorageProvider(loadConfig(process.env))
  app = await createTestApp({ storage })
})

afterAll(async () => {
  await app.close()
})

beforeEach(async () => {
  await resetTestState(app)
  storage.objects.clear()
})

async function createOrderAndContract(
  customerToken: string,
  adminToken: string,
  overrides: Record<string, unknown> = {},
): Promise<{ order: Record<string, unknown>; contract: Record<string, unknown> }> {
  const order = await createDirectOrder(app, customerToken)
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/admin/contracts',
    headers: authHeader(adminToken),
    payload: { orderId: order.id, title: 'قرارداد طراحی و توسعه وب‌سایت', ...overrides },
  })
  expect(created.statusCode).toBe(201)
  return { order, contract: created.json().contract }
}

describe('contracts and e-signature', () => {
  it('creates, edits, sends and signs a contract with SMS OTP and records an audit trail', async () => {
    const customer = await login(app, '09121440001')
    const other = await login(app, '09121440002')
    const admin = await login(app, TEST_ADMIN_PHONE)
    const { order, contract } = await createOrderAndContract(customer.token, admin.token)

    expect(contract).toMatchObject({
      orderId: order.id,
      title: 'قرارداد طراحی و توسعه وب‌سایت',
      status: 'draft',
      signatureMethod: null,
      signerName: null,
    })
    expect(contract.body).toContain('ماده ۱ — موضوع قرارداد')
    expect(contract.contentHash).toMatch(/^[0-9a-f]{64}$/)
    expect((contract.events as { type: string }[]).map((event) => event.type)).toContain('created')

    const forbidden = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/contracts',
      headers: authHeader(customer.token),
      payload: { orderId: order.id, title: 'قرارداد غیرمجاز' },
    })
    expect(forbidden.statusCode).toBe(403)

    const updated = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/contracts/${contract.id}`,
      headers: authHeader(admin.token),
      payload: { body: `${contract.body}\n\nماده ۱۰ — پشتیبانی شش ماهه.` },
    })
    expect(updated.statusCode).toBe(200)
    expect(updated.json().contract.contentHash).not.toBe(contract.contentHash)

    const previewDownload = await app.inject({
      method: 'GET',
      url: `/api/v1/admin/contracts/${contract.id}/download`,
      headers: authHeader(admin.token),
    })
    expect(previewDownload.statusCode).toBe(200)
    expect(previewDownload.json().format).toBe('pdf')
    expect([...storage.objects.keys()].some((key) => key.startsWith('contracts/'))).toBe(true)

    const sent = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/contracts/${contract.id}/send`,
      headers: authHeader(admin.token),
    })
    expect(sent.statusCode).toBe(200)
    expect(sent.json().contract.status).toBe('pending_signature')
    expect(sent.json().contract.sentAt).toBeTruthy()

    const forbiddenEdit = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/contracts/${contract.id}`,
      headers: authHeader(admin.token),
      payload: { title: 'تلاش برای تغییر' },
    })
    expect(forbiddenEdit.statusCode).toBe(409)
    expect(forbiddenEdit.json().error.code).toBe('contract_locked')

    const list = await app.inject({
      method: 'GET',
      url: '/api/v1/contracts',
      headers: authHeader(customer.token),
    })
    expect(list.statusCode).toBe(200)
    expect(list.json()).toMatchObject({ total: 1, page: 1 })
    expect(list.json().items[0]).toMatchObject({ id: contract.id, order: { id: order.id, code: order.code } })

    const foreign = await app.inject({
      method: 'GET',
      url: `/api/v1/contracts/${contract.id}`,
      headers: authHeader(other.token),
    })
    expect(foreign.statusCode).toBe(404)

    const foreignOtp = await app.inject({
      method: 'POST',
      url: `/api/v1/contracts/${contract.id}/sign/otp`,
      headers: authHeader(other.token),
      payload: {},
    })
    expect(foreignOtp.statusCode).toBe(404)

    const otp = await app.inject({
      method: 'POST',
      url: `/api/v1/contracts/${contract.id}/sign/otp`,
      headers: authHeader(customer.token),
      payload: { fullName: 'سارا محمدی' },
    })
    expect(otp.statusCode).toBe(200)
    const devCode = otp.json().devCode as string
    expect(devCode).toMatch(/^\d{6}$/)
    expect(otp.json()).toMatchObject({ ok: true })

    const cooldown = await app.inject({
      method: 'POST',
      url: `/api/v1/contracts/${contract.id}/sign/otp`,
      headers: authHeader(customer.token),
      payload: {},
    })
    expect(cooldown.statusCode).toBe(429)
    expect(cooldown.json().error.code).toBe('otp_cooldown')

    const wrongCode = devCode === '000000' ? '111111' : '000000'
    const wrong = await app.inject({
      method: 'POST',
      url: `/api/v1/contracts/${contract.id}/sign/confirm`,
      headers: authHeader(customer.token),
      payload: { code: wrongCode },
    })
    expect(wrong.statusCode).toBe(400)
    expect(wrong.json().error.code).toBe('otp_invalid')

    const signed = await app.inject({
      method: 'POST',
      url: `/api/v1/contracts/${contract.id}/sign/confirm`,
      headers: authHeader(customer.token),
      payload: { code: devCode },
    })
    expect(signed.statusCode).toBe(200)
    const signedContract = signed.json().contract
    expect(signedContract).toMatchObject({
      status: 'signed',
      signatureMethod: 'sms_otp',
      signerName: 'سارا محمدی',
      signerPhone: '09121440001',
      pdfAvailable: true,
    })
    expect(signedContract.signedAt).toBeTruthy()
    expect(signedContract.contentHash).toMatch(/^[0-9a-f]{64}$/)
    const eventTypes = signedContract.events.map((event: { type: string }) => event.type)
    expect(eventTypes).toEqual(
      expect.arrayContaining(['created', 'updated', 'sent', 'otp_requested', 'signed', 'pdf_generated']),
    )
    const signedEvent = signedContract.events.find((event: { type: string }) => event.type === 'signed')
    expect(signedEvent.metadata).toMatchObject({ method: 'sms_otp', contentHash: signedContract.contentHash })

    const verify = await app.inject({
      method: 'GET',
      url: `/api/v1/contracts/verify/${signedContract.contentHash}`,
    })
    expect(verify.statusCode).toBe(200)
    expect(verify.json()).toMatchObject({
      valid: true,
      contract: {
        id: contract.id,
        title: contract.title,
        status: 'signed',
        signerName: 'سارا محمدی',
      },
    })
    const invalidVerify = await app.inject({
      method: 'GET',
      url: `/api/v1/contracts/verify/${'a'.repeat(64)}`,
    })
    expect(invalidVerify.json()).toEqual({ valid: false, contract: null })

    const customerDownload = await app.inject({
      method: 'GET',
      url: `/api/v1/contracts/${contract.id}/download`,
      headers: authHeader(customer.token),
    })
    expect(customerDownload.statusCode).toBe(200)
    expect(customerDownload.json()).toMatchObject({ format: 'pdf', expiresInSeconds: 600 })
    expect(customerDownload.json().url).toContain('X-Amz-Signature=')

    const immutableUpdate = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/contracts/${contract.id}`,
      headers: authHeader(admin.token),
      payload: { title: 'تغییر بعد از امضا' },
    })
    expect(immutableUpdate.statusCode).toBe(409)
    expect(immutableUpdate.json().error.code).toBe('contract_locked')

    const immutableCancel = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/contracts/${contract.id}/cancel`,
      headers: authHeader(admin.token),
    })
    expect(immutableCancel.statusCode).toBe(409)
    expect(immutableCancel.json().error.code).toBe('contract_signed_locked')

    const signAgain = await app.inject({
      method: 'POST',
      url: `/api/v1/contracts/${contract.id}/sign/otp`,
      headers: authHeader(customer.token),
      payload: {},
    })
    expect(signAgain.statusCode).toBe(409)
  })

  it('cancels drafts, locks admin fields to contract permission and lists for admin', async () => {
    const customer = await login(app, '09121440003')
    const admin = await login(app, TEST_ADMIN_PHONE)
    const sales = await login(app, '09121440004')
    await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/users/${sales.user.id}`,
      headers: authHeader(admin.token),
      payload: { roleId: 'sales-manager' },
    })

    const { order } = await createOrderAndContract(customer.token, admin.token)
    const second = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/contracts',
      headers: authHeader(admin.token),
      payload: { orderId: order.id, title: 'الحاقیه قرارداد', body: 'متن الحاقیه' },
    })
    expect(second.statusCode).toBe(201)
    const contract = second.json().contract

    const forbidden = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/contracts',
      headers: authHeader(sales.token),
    })
    expect(forbidden.statusCode).toBe(403)

    const adminList = await app.inject({
      method: 'GET',
      url: `/api/v1/admin/contracts?orderId=${order.id}&status=draft`,
      headers: authHeader(admin.token),
    })
    expect(adminList.statusCode).toBe(200)
    expect(adminList.json().total).toBe(2)
    expect(adminList.json().items.some((item: { id: string }) => item.id === contract.id)).toBe(true)

    const cancelled = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/contracts/${contract.id}/cancel`,
      headers: authHeader(admin.token),
    })
    expect(cancelled.statusCode).toBe(200)
    expect(cancelled.json().contract.status).toBe('cancelled')
    expect(cancelled.json().contract.cancelledAt).toBeTruthy()

    const sendCancelled = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/contracts/${contract.id}/send`,
      headers: authHeader(admin.token),
    })
    expect(sendCancelled.statusCode).toBe(409)

    const signCancelled = await app.inject({
      method: 'POST',
      url: `/api/v1/contracts/${contract.id}/sign/otp`,
      headers: authHeader(customer.token),
      payload: {},
    })
    expect(signCancelled.statusCode).toBe(409)

    const unknownOrder = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/contracts',
      headers: authHeader(admin.token),
      payload: { orderId: '00000000-0000-4000-8000-000000000000', title: 'سفارش ناموجود' },
    })
    expect(unknownOrder.statusCode).toBe(404)
  })
})
