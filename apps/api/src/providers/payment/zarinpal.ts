import { BadGatewayError } from '../../lib/errors'
import type {
  FetchLike,
  PaymentGateway,
  PaymentRequestInput,
  PaymentRequestResult,
  PaymentVerifyInput,
  PaymentVerifyResult,
} from './types'

export type ZarinpalOptions = {
  merchantId: string
  sandbox?: boolean
  fetchImpl?: FetchLike
}

type ZarinpalRequestResponse = {
  data?: {
    code?: number
    message?: string
    authority?: string
  }
  errors?: { code?: number; message?: string } | unknown[]
}

type ZarinpalVerifyResponse = {
  data?: {
    code?: number
    message?: string
    ref_id?: number | string
  }
  errors?: { code?: number; message?: string } | unknown[]
}

function errorMessage(payload: { errors?: { code?: number; message?: string } | unknown[] }): string | undefined {
  if (payload.errors && !Array.isArray(payload.errors)) {
    return payload.errors.message
  }
  return undefined
}

export class ZarinpalGateway implements PaymentGateway {
  readonly provider = 'zarinpal' as const
  private readonly merchantId: string
  private readonly sandbox: boolean
  private readonly fetchImpl: FetchLike

  constructor(options: ZarinpalOptions) {
    this.merchantId = options.merchantId
    this.sandbox = options.sandbox ?? false
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  private get baseUrl(): string {
    return this.sandbox ? 'https://sandbox.zarinpal.com' : 'https://payment.zarinpal.com'
  }

  private async post<T>(path: string, body: unknown): Promise<T> {
    let response: Response
    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      })
    } catch {
      throw new BadGatewayError('payment_gateway_error', 'ارتباط با درگاه پرداخت برقرار نشد. لطفاً دوباره تلاش کنید.')
    }
    const payload = (await response.json().catch(() => null)) as T | null
    if (!payload) {
      throw new BadGatewayError('payment_gateway_error', 'پاسخ نامعتبر از درگاه پرداخت دریافت شد.')
    }
    return payload
  }

  async request(input: PaymentRequestInput): Promise<PaymentRequestResult> {
    const payload = await this.post<ZarinpalRequestResponse>('/pg/v4/payment/request.json', {
      merchant_id: this.merchantId,
      amount: input.amountToman * 10,
      callback_url: input.callbackUrl,
      description: input.description,
      metadata: {
        ...(input.mobile ? { mobile: input.mobile } : {}),
        ...(input.email ? { email: input.email } : {}),
      },
    })

    const code = payload.data?.code
    const authority = payload.data?.authority
    if (code !== 100 || !authority) {
      throw new BadGatewayError('payment_request_failed', 'ایجاد درخواست پرداخت ناموفق بود.', {
        code: code ?? (payload.errors as { code?: number } | undefined)?.code,
        message: errorMessage(payload),
      })
    }

    return {
      authority,
      paymentUrl: `${this.baseUrl}/pg/StartPay/${authority}`,
    }
  }

  async verify(input: PaymentVerifyInput): Promise<PaymentVerifyResult> {
    const payload = await this.post<ZarinpalVerifyResponse>('/pg/v4/payment/verify.json', {
      merchant_id: this.merchantId,
      amount: input.amountToman * 10,
      authority: input.authority,
    })

    const code = payload.data?.code
    const ok = code === 100 || code === 101
    return {
      ok,
      code,
      refId: payload.data?.ref_id !== undefined ? String(payload.data.ref_id) : undefined,
      message: payload.data?.message ?? errorMessage(payload),
    }
  }
}
