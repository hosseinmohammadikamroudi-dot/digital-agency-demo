import { BadGatewayError } from '../../lib/errors'
import type { FetchLike, SmsProvider, SmsSendInput } from './types'

export type FarapayamakOptions = {
  username: string
  password: string
  from: string
  fetchImpl?: FetchLike
}

export class FarapayamakSmsProvider implements SmsProvider {
  readonly name = 'farapayamak'
  private readonly username: string
  private readonly password: string
  private readonly from: string
  private readonly fetchImpl: FetchLike

  constructor(options: FarapayamakOptions) {
    this.username = options.username
    this.password = options.password
    this.from = options.from
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  async sendOtp(input: SmsSendInput): Promise<void> {
    let response: Response
    try {
      response = await this.fetchImpl('https://rest.payamak-panel.com/api/SendSMS/SendSMS', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: this.username,
          password: this.password,
          to: input.phone,
          from: this.from,
          text: input.text,
          isflash: false,
        }),
      })
    } catch {
      throw new BadGatewayError('sms_failed', 'ارسال پیامک با خطا مواجه شد. لطفاً دوباره تلاش کنید.')
    }

    if (!response.ok) {
      throw new BadGatewayError('sms_failed', 'ارسال پیامک با خطا مواجه شد. لطفاً دوباره تلاش کنید.')
    }

    const payload = (await response.json().catch(() => null)) as {
      RetStatus?: number
      Value?: string
      StrRetStatus?: string
    } | null
    if (payload?.RetStatus !== 1) {
      throw new BadGatewayError('sms_failed', 'ارسال پیامک با خطا مواجه شد. لطفاً دوباره تلاش کنید.')
    }
  }
}
