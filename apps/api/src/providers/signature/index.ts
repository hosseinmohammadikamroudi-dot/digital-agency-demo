import { randomUUID } from 'node:crypto'
import type { AppConfig } from '../../config/env'

export type SignatureCertifyInput = {
  contractId: string
  contentHash: string
  signerName: string
  signerPhone: string
  signedAt: string
}

export type SignatureCertifyResult =
  | { ok: true; certificateId: string; provider: string; raw?: Record<string, unknown> }
  | { ok: false; code: string; message: string }

/**
 * Boundary for a future CA-backed (qualified) signature adapter. The current
 * product only offers simple SMS OTP e-signatures and must not claim otherwise.
 */
export interface SignatureAuthorityProvider {
  readonly kind: string
  isEnabled(): boolean
  certify(input: SignatureCertifyInput): Promise<SignatureCertifyResult>
}

export class UnconfiguredSignatureAuthorityProvider implements SignatureAuthorityProvider {
  readonly kind = 'unconfigured'

  isEnabled(): boolean {
    return false
  }

  async certify(): Promise<SignatureCertifyResult> {
    return {
      ok: false,
      code: 'signature_authority_unconfigured',
      message: 'مرجع صدور گواهی امضای دیجیتال در این نسخه پیکربندی نشده است.',
    }
  }
}

export class FakeSignatureAuthorityProvider implements SignatureAuthorityProvider {
  readonly kind = 'fake'
  readonly certifications: SignatureCertifyInput[] = []

  isEnabled(): boolean {
    return true
  }

  async certify(input: SignatureCertifyInput): Promise<SignatureCertifyResult> {
    this.certifications.push(input)
    return {
      ok: true,
      certificateId: `MOCK-CA-${randomUUID().slice(0, 8).toUpperCase()}`,
      provider: 'fake',
      raw: { mode: 'fake', contentHash: input.contentHash },
    }
  }
}

export function createSignatureAuthorityProvider(config: AppConfig): SignatureAuthorityProvider {
  return config.SIGNATURE_AUTHORITY_ENABLED
    ? new FakeSignatureAuthorityProvider()
    : new UnconfiguredSignatureAuthorityProvider()
}
