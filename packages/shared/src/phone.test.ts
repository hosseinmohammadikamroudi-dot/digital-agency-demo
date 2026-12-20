import { describe, expect, it } from 'vitest'
import { normalizeIranianMobile, toLatinDigits } from './phone'

describe('normalizeIranianMobile', () => {
  it('normalizes common Iranian mobile formats', () => {
    expect(normalizeIranianMobile('09121234567')).toBe('09121234567')
    expect(normalizeIranianMobile('+98 912 123 4567')).toBe('09121234567')
    expect(normalizeIranianMobile('0098-912-123-4567')).toBe('09121234567')
    expect(normalizeIranianMobile('989121234567')).toBe('09121234567')
    expect(normalizeIranianMobile('9121234567')).toBe('09121234567')
  })

  it('accepts Persian and Arabic digits', () => {
    expect(normalizeIranianMobile('۰۹۱۲۱۲۳۴۵۶۷')).toBe('09121234567')
    expect(normalizeIranianMobile('٠٩١٢١٢٣٤٥٦٧')).toBe('09121234567')
    expect(toLatinDigits('۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789')
  })

  it('rejects invalid numbers', () => {
    expect(normalizeIranianMobile('0912123456')).toBeNull()
    expect(normalizeIranianMobile('08121234567')).toBeNull()
    expect(normalizeIranianMobile('not-a-phone')).toBeNull()
    expect(normalizeIranianMobile('')).toBeNull()
  })
})
