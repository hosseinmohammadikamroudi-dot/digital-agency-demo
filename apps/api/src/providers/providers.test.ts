import { describe, expect, it } from 'vitest'
import { AppError } from '../lib/errors'
import { IdpayGateway, ZarinpalGateway } from './payment'
import type { FetchLike } from './payment'
import { FarapayamakSmsProvider, KavenegarSmsProvider, MockSmsProvider } from './sms'
import { S3StorageProvider } from './storage'

type RecordedCall = { url: string; init?: RequestInit }

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function recordingFetch(responses: Response[]): { fetchImpl: FetchLike; calls: RecordedCall[] } {
  const calls: RecordedCall[] = []
  const fetchImpl: FetchLike = async (url, init) => {
    calls.push({ url, init })
    const next = responses.shift()
    if (!next) throw new Error('No fake response left')
    return next
  }
  return { fetchImpl, calls }
}

describe('SMS providers', () => {
  it('records OTP messages in the mock provider', async () => {
    const sms = new MockSmsProvider()
    await sms.sendOtp({ phone: '09121234567', code: '123456', text: 'کد 123456', ttlSeconds: 120 })
    expect(sms.lastCodeFor('09121234567')).toBe('123456')
    expect(sms.outbox).toHaveLength(1)
    expect(sms.lastCodeFor('09120000000')).toBeUndefined()
    sms.clear()
    expect(sms.outbox).toHaveLength(0)
  })

  it('sends OTP through Kavenegar', async () => {
    const { fetchImpl, calls } = recordingFetch([jsonResponse({ return: { status: 200 } })])
    const sms = new KavenegarSmsProvider({ apiKey: 'test-key', sender: '10004346', fetchImpl })
    await sms.sendOtp({ phone: '09121234567', code: '654321', text: 'کد 654321', ttlSeconds: 120 })

    expect(calls).toHaveLength(1)
    expect(calls[0].url).toBe('https://api.kavenegar.com/v1/test-key/sms/send.json')
    expect(calls[0].init?.method).toBe('POST')
    const body = calls[0].init?.body as URLSearchParams
    expect(body.get('receptor')).toBe('09121234567')
    expect(body.get('sender')).toBe('10004346')
    expect(body.get('message')).toContain('654321')
  })

  it('maps Kavenegar failures to a bad gateway error', async () => {
    const { fetchImpl } = recordingFetch([jsonResponse({ return: { status: 418 } })])
    const sms = new KavenegarSmsProvider({ apiKey: 'test-key', fetchImpl })
    await expect(sms.sendOtp({ phone: '09121234567', code: '1', text: 'x', ttlSeconds: 120 })).rejects.toMatchObject({
      statusCode: 502,
      code: 'sms_failed',
    })
  })

  it('sends OTP through Farapayamak', async () => {
    const { fetchImpl, calls } = recordingFetch([jsonResponse({ RetStatus: 1, Value: 'ok' })])
    const sms = new FarapayamakSmsProvider({
      username: 'user',
      password: 'pass',
      from: '5000',
      fetchImpl,
    })
    await sms.sendOtp({ phone: '09121234567', code: '111111', text: 'کد 111111', ttlSeconds: 120 })

    expect(calls[0].url).toBe('https://rest.payamak-panel.com/api/SendSMS/SendSMS')
    const body = JSON.parse(String(calls[0].init?.body)) as Record<string, unknown>
    expect(body).toMatchObject({
      username: 'user',
      password: 'pass',
      to: '09121234567',
      from: '5000',
      isflash: false,
    })
    expect(String(body.text)).toContain('111111')
  })

  it('maps Farapayamak failures to a bad gateway error', async () => {
    const { fetchImpl } = recordingFetch([jsonResponse({ RetStatus: 0, StrRetStatus: 'fail' })])
    const sms = new FarapayamakSmsProvider({ username: 'u', password: 'p', from: '5000', fetchImpl })
    await expect(sms.sendOtp({ phone: '09121234567', code: '1', text: 'x', ttlSeconds: 120 })).rejects.toMatchObject({
      statusCode: 502,
      code: 'sms_failed',
    })
  })
})

describe('Zarinpal gateway', () => {
  it('requests payments in Rial and returns the start pay URL', async () => {
    const { fetchImpl, calls } = recordingFetch([
      jsonResponse({ data: { code: 100, authority: 'A000000000000000000000000000000000001', message: 'Success' } }),
    ])
    const gateway = new ZarinpalGateway({ merchantId: 'merchant-1', sandbox: true, fetchImpl })
    const result = await gateway.request({
      amountToman: 500_000,
      orderId: 'order-1',
      orderCode: 'ORD-ABC123',
      callbackUrl: 'http://localhost:4000/callback',
      description: 'پرداخت سفارش',
      mobile: '09121234567',
    })

    expect(result).toEqual({
      authority: 'A000000000000000000000000000000000001',
      paymentUrl: 'https://sandbox.zarinpal.com/pg/StartPay/A000000000000000000000000000000000001',
    })
    expect(calls[0].url).toBe('https://sandbox.zarinpal.com/pg/v4/payment/request.json')
    const body = JSON.parse(String(calls[0].init?.body)) as Record<string, unknown>
    expect(body).toMatchObject({
      merchant_id: 'merchant-1',
      amount: 5_000_000,
      callback_url: 'http://localhost:4000/callback',
      metadata: { mobile: '09121234567' },
    })
  })

  it('throws a bad gateway error when Zarinpal rejects the request', async () => {
    const { fetchImpl } = recordingFetch([jsonResponse({ data: {}, errors: { code: -9, message: 'invalid' } })])
    const gateway = new ZarinpalGateway({ merchantId: 'merchant-1', fetchImpl })
    await expect(
      gateway.request({
        amountToman: 1000,
        orderId: 'o',
        orderCode: 'ORD-X',
        callbackUrl: 'http://localhost/cb',
        description: 'x',
      }),
    ).rejects.toBeInstanceOf(AppError)
  })

  it('verifies payments and treats code 101 as already verified', async () => {
    const { fetchImpl, calls } = recordingFetch([
      jsonResponse({ data: { code: 101, ref_id: 987654, message: 'Verified' } }),
    ])
    const gateway = new ZarinpalGateway({ merchantId: 'merchant-1', fetchImpl })
    const result = await gateway.verify({
      authority: 'AUTH-1',
      amountToman: 250_000,
      orderId: 'order-1',
      orderCode: 'ORD-ABC123',
    })
    expect(result).toMatchObject({ ok: true, code: 101, refId: '987654' })
    expect(calls[0].url).toBe('https://payment.zarinpal.com/pg/v4/payment/verify.json')
    const body = JSON.parse(String(calls[0].init?.body)) as Record<string, unknown>
    expect(body).toMatchObject({ merchant_id: 'merchant-1', amount: 2_500_000, authority: 'AUTH-1' })
  })
})

describe('IDPay gateway', () => {
  it('creates a payment with API key and sandbox headers', async () => {
    const { fetchImpl, calls } = recordingFetch([jsonResponse({ id: 'pay-1', link: 'https://idpay.ir/p/abc' })])
    const gateway = new IdpayGateway({ merchantId: 'merchant-2', sandbox: true, fetchImpl })
    const result = await gateway.request({
      amountToman: 120_000,
      orderId: 'order-1',
      orderCode: 'ORD-ABC123',
      callbackUrl: 'http://localhost:4000/callback',
      description: 'پرداخت سفارش',
      mobile: '09121234567',
    })
    expect(result).toEqual({ authority: 'pay-1', paymentUrl: 'https://idpay.ir/p/abc' })
    expect(calls[0].url).toBe('https://api.idpay.ir/v1.1/payment')
    expect(calls[0].init?.headers).toMatchObject({
      'X-API-KEY': 'merchant-2',
      'X-SANDBOX': 'true',
    })
    const body = JSON.parse(String(calls[0].init?.body)) as Record<string, unknown>
    expect(body).toMatchObject({
      order_id: 'ORD-ABC123',
      amount: 1_200_000,
      callback: 'http://localhost:4000/callback',
      phone: '09121234567',
    })
  })

  it('verifies payments and reports failure statuses', async () => {
    const { fetchImpl } = recordingFetch([
      jsonResponse({ status: 100, track_id: 555 }),
      jsonResponse({ status: 7, error_message: 'failed' }),
    ])
    const gateway = new IdpayGateway({ merchantId: 'merchant-2', fetchImpl })
    const success = await gateway.verify({
      authority: 'pay-1',
      amountToman: 1000,
      orderId: 'order-1',
      orderCode: 'ORD-ABC123',
    })
    expect(success).toMatchObject({ ok: true, refId: '555' })

    const failure = await gateway.verify({
      authority: 'pay-2',
      amountToman: 1000,
      orderId: 'order-1',
      orderCode: 'ORD-ABC123',
    })
    expect(failure.ok).toBe(false)
  })
})

describe('S3 storage provider', () => {
  const storage = new S3StorageProvider({
    endpoint: 'http://localhost:9000',
    region: 'us-east-1',
    accessKey: 'minio',
    secretKey: 'minio-secret',
    bucket: 'agency-files',
    forcePathStyle: true,
  })

  it('creates presigned upload URLs', async () => {
    const upload = await storage.createUploadUrl({
      key: 'orders/order-1/brief.pdf',
      contentType: 'application/pdf',
    })
    expect(upload.expiresInSeconds).toBe(600)
    expect(upload.headers).toEqual({ 'Content-Type': 'application/pdf' })
    expect(upload.url).toContain('http://localhost:9000/agency-files/orders/order-1/brief.pdf')
    expect(upload.url).toContain('X-Amz-Signature=')
    expect(upload.url).toContain('X-Amz-Expires=600')
  })

  it('creates presigned download URLs', async () => {
    const url = await storage.createDownloadUrl('orders/order-1/brief.pdf', 120)
    expect(url).toContain('http://localhost:9000/agency-files/orders/order-1/brief.pdf')
    expect(url).toContain('X-Amz-Signature=')
    expect(url).toContain('X-Amz-Expires=120')
  })

  it('signs browser-facing URLs with S3_PUBLIC_URL while keeping the internal endpoint', async () => {
    const publicStorage = new S3StorageProvider({
      endpoint: 'http://minio:9000',
      publicUrl: 'https://s3.agency.example',
      region: 'us-east-1',
      accessKey: 'minio',
      secretKey: 'minio-secret',
      bucket: 'agency-files',
      forcePathStyle: true,
    })
    const upload = await publicStorage.createUploadUrl({
      key: 'orders/order-1/brief.pdf',
      contentType: 'application/pdf',
    })
    expect(upload.url).toMatch(/^https:\/\/s3\.agency\.example\/agency-files\/orders\/order-1\/brief\.pdf\?/)
    const download = await publicStorage.createDownloadUrl('orders/order-1/brief.pdf', 120)
    expect(download).toMatch(/^https:\/\/s3\.agency\.example\/agency-files\/orders\/order-1\/brief\.pdf\?/)
    expect(download).toContain('X-Amz-Signature=')
  })
})
