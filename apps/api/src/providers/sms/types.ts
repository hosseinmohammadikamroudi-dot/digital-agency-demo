export type SmsSendInput = {
  phone: string
  code: string
  text: string
  ttlSeconds: number
}

export type SmsProvider = {
  readonly name: string
  sendOtp(input: SmsSendInput): Promise<void>
}

export type SmsOutboxEntry = SmsSendInput & { sentAt: string }

export class MockSmsProvider implements SmsProvider {
  readonly name = 'mock'
  readonly outbox: SmsOutboxEntry[] = []

  async sendOtp(input: SmsSendInput): Promise<void> {
    this.outbox.push({ ...input, sentAt: new Date().toISOString() })
  }

  lastCodeFor(phone: string): string | undefined {
    for (let index = this.outbox.length - 1; index >= 0; index -= 1) {
      const entry = this.outbox[index]
      if (entry.phone === phone) return entry.code
    }
    return undefined
  }

  clear(): void {
    this.outbox.length = 0
  }
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>
