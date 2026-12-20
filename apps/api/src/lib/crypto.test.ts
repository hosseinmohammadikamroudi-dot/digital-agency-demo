import { describe, expect, it } from 'vitest'
import {
  generateOtpCode,
  generatePublicCode,
  generateSessionToken,
  generateStorageKey,
  hashOtpCode,
  hashSessionToken,
  safeCompareHex,
} from './crypto'

describe('crypto helpers', () => {
  it('generates six digit OTP codes', () => {
    for (let index = 0; index < 20; index += 1) {
      expect(generateOtpCode()).toMatch(/^\d{6}$/)
    }
  })

  it('hashes OTP codes with phone context and compares safely', () => {
    const first = hashOtpCode('09121234567', '123456')
    const second = hashOtpCode('09121234567', '123456')
    const different = hashOtpCode('09121234567', '654321')
    expect(first).toBe(second)
    expect(first).not.toBe(different)
    expect(safeCompareHex(first, second)).toBe(true)
    expect(safeCompareHex(first, different)).toBe(false)
    expect(safeCompareHex('zz', second)).toBe(false)
    expect(safeCompareHex('', '')).toBe(false)
  })

  it('generates opaque session tokens and stable hashes', () => {
    const token = generateSessionToken()
    expect(token.length).toBeGreaterThanOrEqual(40)
    expect(hashSessionToken(token)).toHaveLength(64)
    expect(hashSessionToken(token)).toBe(hashSessionToken(token))
  })

  it('generates readable public codes', () => {
    expect(generatePublicCode('ORD')).toMatch(/^ORD-[0-9A-F]{6}$/)
    expect(generatePublicCode('EST')).toMatch(/^EST-[0-9A-F]{6}$/)
  })

  it('builds scoped storage keys with sanitized extensions', () => {
    const orderKey = generateStorageKey('order-1', 'Brief.PDF')
    expect(orderKey).toMatch(/^orders\/order-1\/[0-9a-f]{32}\.pdf$/)
    const generalKey = generateStorageKey(undefined, 'no-extension')
    expect(generalKey).toMatch(/^general\/[0-9a-f]{32}$/)
  })
})
