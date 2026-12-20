import { BadGatewayError } from '../../lib/errors'
import type { FetchLike, SmsProvider, SmsSendInput } from './types'

export type KavenegarOptions = {
  apiKey: string
  sender?: string
  fetchImpl?: FetchLike
}

export class KavenegarSmsProvider implements SmsProvider {
  readonly name = 'kavenegar'
  private readonly apiKey: string
  private readonly sender?: string
  private readonly fetchImpl: FetchLike

  constructor(options: KavenegarOptions) {
    this.apiKey = options.apiKey
    this.sender = options.sender
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  async sendOtp(input: SmsSendInput): Promise<void> {
    const body = new URLSearchParams({ receptor: input.phone, message: input.text })
    if (this.sender) body.set('sender', this.sender)

    let response: Response
    try {
      response = await this.fetchImpl(`https://api.kavenegar.com/v1/${encodeURIComponent(this.apiKey)}/sms/send.json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      })
    } catch {
      throw new BadGatewayError('sms_failed', 'ارسال پیامک با خطا مواجه شد. لطفاً دوباره تلاش کنید.')
    }

    if (!response.ok) {
      throw new BadGatewayError('sms_failed', 'ارسال پیامک با خطا مواجه شد. لطفاً دوباره تلاش کنید.')
    }

    const payload = (await response.json().catch(() => null)) as { return?: { status?: number } } | null
    if (payload?.return?.status !== 200) {
      throw new BadGatewayError('sms_failed', 'ارسال پیامک با خطا مواجه شد. لطفاً دوباره تلاش کنید.')
    }
  }
}
