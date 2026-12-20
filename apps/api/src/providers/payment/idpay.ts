import { BadGatewayError } from '../../lib/errors'
import type {
  FetchLike,
  PaymentGateway,
  PaymentRequestInput,
  PaymentRequestResult,
  PaymentVerifyInput,
  PaymentVerifyResult,
} from './types'

export type IdpayOptions = {
  merchantId: string
  sandbox?: boolean
  fetchImpl?: FetchLike
}

type IdpayRequestResponse = {
  id?: string
  link?: string
  error_code?: number
  error_message?: string
}

type IdpayVerifyResponse = {
  status?: number
  track_id?: number | string
  error_code?: number
  error_message?: string
}

export class IdpayGateway implements PaymentGateway {
  readonly provider = 'idpay' as const
  private readonly merchantId: string
  private readonly sandbox: boolean
  private readonly fetchImpl: FetchLike
  private readonly baseUrl = 'https://api.idpay.ir/v1.1'

  constructor(options: IdpayOptions) {
    this.merchantId = options.merchantId
    this.sandbox = options.sandbox ?? false
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  private async post<T>(path: string, body: unknown): Promise<T> {
    let response: Response
    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-API-KEY': this.merchantId,
          'X-SANDBOX': this.sandbox ? 'true' : 'false',
        },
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
    const payload = await this.post<IdpayRequestResponse>('/payment', {
      order_id: input.orderCode,
      amount: input.amountToman * 10,
      callback: input.callbackUrl,
      ...(input.mobile ? { phone: input.mobile } : {}),
      ...(input.email ? { mail: input.email } : {}),
    })

    if (!payload.id || !payload.link) {
      throw new BadGatewayError('payment_request_failed', 'ایجاد درخواست پرداخت ناموفق بود.', {
        code: payload.error_code,
        message: payload.error_message,
      })
    }

    return { authority: payload.id, paymentUrl: payload.link }
  }

  async verify(input: PaymentVerifyInput): Promise<PaymentVerifyResult> {
    const payload = await this.post<IdpayVerifyResponse>('/payment/verify', {
      id: input.authority,
      order_id: input.orderCode,
    })

    const ok = payload.status === 100 || payload.status === 101
    return {
      ok,
      code: payload.status ?? payload.error_code,
      refId: payload.track_id !== undefined ? String(payload.track_id) : undefined,
      message: payload.error_message,
    }
  }
}
