import { describe, expect, it } from 'vitest'
import { getAssistantReply, quickQuestions } from './assistantRules'

describe('getAssistantReply', () => {
  it('routes pricing questions to the estimate wizard', () => {
    expect(getAssistantReply('هزینه طراحی سایت چقدر می‌شود؟').href).toBe('/estimate')
    expect(getAssistantReply('بودجه‌ام محدود است').href).toBe('/estimate')
  })

  it('routes service and order questions to matching pages', () => {
    expect(getAssistantReply('برای سئو و گوگل چه می‌کنید؟').href).toBe('/services/seo')
    expect(getAssistantReply('پشتیبانی و نگهداری دارید؟').href).toBe('/services/support')
    expect(getAssistantReply('طراحی فروشگاه می‌خواهم').href).toBe('/services/web-design')
    expect(getAssistantReply('نمونه‌کارهای قبلی را ببینم').href).toBe('/portfolio')
    expect(getAssistantReply('چطور سفارشم را پیگیری کنم؟').href).toBe('/account/orders')
    expect(getAssistantReply('چه خدماتی ارائه می‌کنید؟').href).toBe('/services')
  })

  it('falls back to the contact page and offers quick questions', () => {
    expect(getAssistantReply('سلام').href).toBe('/contact')
    expect(quickQuestions.length).toBeGreaterThan(0)
  })
})
