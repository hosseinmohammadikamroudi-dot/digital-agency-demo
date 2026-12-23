import { describe, expect, it } from 'vitest'
import { otpRequestSchema, quoteInputSchema } from './schemas'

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
})
