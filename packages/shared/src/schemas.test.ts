import { describe, expect, it } from 'vitest'
import {
  auditLogQuerySchema,
  notificationListQuerySchema,
  otpRequestSchema,
  quoteInputSchema,
  refundRequestSchema,
  refundRejectSchema,
  reportRangeQuerySchema,
} from './schemas'

describe('shared schemas', () => {
  it('normalizes phone numbers in OTP requests', () => {
    const parsed = otpRequestSchema.parse({ phone: '+98 ۹۱۲ ۱۲۳ ۴۵۶۷' })
    expect(parsed.phone).toBe('09121234567')
  })

  it('rejects invalid phone numbers', () => {
    expect(otpRequestSchema.safeParse({ phone: '12345' }).success).toBe(false)
  })

  it('applies defaults for quote inputs', () => {
    const parsed = quoteInputSchema.parse({ selected: ['seo'] })
    expect(parsed).toEqual({ selected: ['seo'], answers: {}, selectedExtras: [], plan: 'professional' })
  })

  it('validates dynamic service and plan key format in quote inputs', () => {
    expect(quoteInputSchema.safeParse({ selected: ['custom-service'] }).success).toBe(true)
    expect(quoteInputSchema.safeParse({ selected: ['Invalid Service'] }).success).toBe(false)
    expect(quoteInputSchema.safeParse({ selected: ['seo'], plan: 'gold' }).success).toBe(true)
    expect(quoteInputSchema.safeParse({ selected: ['seo'], plan: 'Not A Plan' }).success).toBe(false)
    expect(quoteInputSchema.safeParse({ selected: [] }).success).toBe(false)
  })

  it('validates refund requests, reasons and review payloads', () => {
    expect(refundRequestSchema.parse({ amount: 12000 })).toEqual({ amount: 12000, reason: '' })
    expect(refundRequestSchema.safeParse({ amount: 0 }).success).toBe(false)
    expect(refundRequestSchema.safeParse({ amount: 12000, reason: 'x'.repeat(501) }).success).toBe(false)
    expect(refundRejectSchema.safeParse({ reason: '   ' }).success).toBe(false)
    expect(refundRejectSchema.safeParse({ reason: 'مبلغ قبلاً تسویه شده است.' }).success).toBe(true)
  })

  it('validates report ranges and notification/audit list defaults', () => {
    expect(reportRangeQuerySchema.safeParse({ from: '2026-01-01', to: '2026-01-31' }).success).toBe(true)
    expect(reportRangeQuerySchema.safeParse({ from: '2026-02-01', to: '2026-01-01' }).success).toBe(false)
    expect(reportRangeQuerySchema.safeParse({ from: '1404/01/01' }).success).toBe(false)
    expect(reportRangeQuerySchema.parse({})).toEqual({})

    expect(notificationListQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 })
    expect(notificationListQuerySchema.parse({ unreadOnly: 'true' }).unreadOnly).toBe(true)
    expect(auditLogQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 })
    expect(auditLogQuerySchema.safeParse({ pageSize: 100 }).success).toBe(false)
  })
})
