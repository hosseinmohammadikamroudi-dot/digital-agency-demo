import type { SellerInfo } from '@agency/shared'
import type { AppConfig } from '../config/env'

function optional(value: string | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export function getSellerInfo(config: AppConfig): SellerInfo {
  return {
    name: config.SELLER_NAME,
    legalName: config.SELLER_LEGAL_NAME,
    nationalId: optional(config.SELLER_NATIONAL_ID),
    economicCode: optional(config.SELLER_ECONOMIC_CODE),
    phone: optional(config.SELLER_PHONE),
    email: optional(config.SELLER_EMAIL),
    website: optional(config.SELLER_WEBSITE),
    address: config.SELLER_ADDRESS,
    postalCode: optional(config.SELLER_POSTAL_CODE),
  }
}

export function normalizeSellerSnapshot(raw: unknown, config: AppConfig): SellerInfo {
  const fallback = getSellerInfo(config)
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fallback
  const record = raw as Record<string, unknown>
  const text = (key: keyof SellerInfo, defaultValue: string | null): string | null => {
    const value = record[key]
    if (typeof value === 'string') return value
    return defaultValue
  }
  return {
    name: text('name', fallback.name) || fallback.name,
    legalName: text('legalName', fallback.legalName) || fallback.legalName,
    nationalId: text('nationalId', fallback.nationalId),
    economicCode: text('economicCode', fallback.economicCode),
    phone: text('phone', fallback.phone),
    email: text('email', fallback.email),
    website: text('website', fallback.website),
    address: text('address', fallback.address) || fallback.address,
    postalCode: text('postalCode', fallback.postalCode),
  }
}
