import { randomUUID } from 'node:crypto'
import type { AppConfig } from '../../config/env'

export type MoadianInvoiceInput = {
  invoiceId: string
  number: string
  amount: number
  taxAmount: number
  buyerName: string
  buyerNationalId?: string | null
  issuedAt: string
  payload: Record<string, unknown>
}

export type MoadianSubmitResult =
  { ok: true; referenceId: string; raw?: Record<string, unknown> } | { ok: false; code: string; message: string }

export interface MoadianProvider {
  readonly kind: string
  isEnabled(): boolean
  submitInvoice(input: MoadianInvoiceInput): Promise<MoadianSubmitResult>
}

/**
 * Placeholder until live Moadian credentials and tax memory integration are in
 * scope. Keeps the adapter boundary explicit without pretending to submit.
 */
export class UnconfiguredMoadianProvider implements MoadianProvider {
  readonly kind = 'unconfigured'

  isEnabled(): boolean {
    return false
  }

  async submitInvoice(): Promise<MoadianSubmitResult> {
    return {
      ok: false,
      code: 'moadian_unconfigured',
      message: 'اتصال به سامانه مودیان در این نسخه پیکربندی نشده است.',
    }
  }
}

export class FakeMoadianProvider implements MoadianProvider {
  readonly kind = 'fake'
  readonly submissions: MoadianInvoiceInput[] = []

  isEnabled(): boolean {
    return true
  }

  async submitInvoice(input: MoadianInvoiceInput): Promise<MoadianSubmitResult> {
    this.submissions.push(input)
    return {
      ok: true,
      referenceId: `MOCK-MOADIAN-${randomUUID().slice(0, 8).toUpperCase()}`,
      raw: { mode: 'fake', invoiceNumber: input.number },
    }
  }
}

export function createMoadianProvider(config: AppConfig): MoadianProvider {
  return config.MOADIAN_ENABLED ? new FakeMoadianProvider() : new UnconfiguredMoadianProvider()
}
