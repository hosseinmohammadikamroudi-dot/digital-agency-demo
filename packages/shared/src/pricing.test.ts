import { describe, expect, it } from 'vitest'
import {
  DEFAULT_QUESTIONS,
  DEFAULT_SERVICES,
  EXTRAS,
  PLAN_PRICING,
  calculateQuote,
  getEffectiveQuestions,
  getEffectiveServices,
  getPackageDiscountRate,
  quoteToLineItems,
  resolveAnswers,
  type AnswerMap,
  type PricingQuestion,
  type QuoteCalculationInput,
  type ServiceId,
} from './pricing'

function quote(input: Partial<QuoteCalculationInput>) {
  return calculateQuote({
    selected: ['web-design'],
    answers: {},
    selectedExtras: [],
    plan: 'professional',
    services: DEFAULT_SERVICES,
    questions: DEFAULT_QUESTIONS,
    ...input,
  })
}

describe('pricing catalog', () => {
  it('has seven canonical services with unique ids', () => {
    expect(DEFAULT_SERVICES).toHaveLength(7)
    expect(new Set(DEFAULT_SERVICES.map((service) => service.id)).size).toBe(7)
    expect(DEFAULT_SERVICES.every((service) => service.active)).toBe(true)
  })

  it('defines at least one default question for every service', () => {
    for (const service of DEFAULT_SERVICES) {
      expect(DEFAULT_QUESTIONS.some((question) => question.serviceId === service.id)).toBe(true)
    }
    expect(new Set(DEFAULT_QUESTIONS.map((question) => question.id)).size).toBe(DEFAULT_QUESTIONS.length)
  })

  it('merges stored service overrides with defaults', () => {
    const services = getEffectiveServices([
      { id: 'seo', label: 'سئوی حرفه‌ای', basePrice: 8_000_000, active: false },
      { id: 'unknown', label: 'ناشناخته' },
    ])
    expect(services).toHaveLength(7)
    const seo = services.find((service) => service.id === 'seo')
    expect(seo).toMatchObject({ label: 'سئوی حرفه‌ای', basePrice: 8_000_000, active: false, billing: 'monthly' })
    expect(services.find((service) => service.id === 'web-design')).toMatchObject({
      label: DEFAULT_SERVICES[0].label,
      basePrice: 18_000_000,
    })
    expect(getEffectiveServices(null)).toEqual(DEFAULT_SERVICES)
    expect(getEffectiveServices('corrupt')).toEqual(DEFAULT_SERVICES)
  })

  it('merges question overrides and keeps only valid custom questions', () => {
    const questions = getEffectiveQuestions([
      { id: 'seoScope', label: 'سطح رقابت بازار', active: false },
      {
        id: 'custom-budget',
        serviceId: 'seo',
        label: 'تعداد کلمات هدف',
        type: 'number',
        options: [],
        priceImpact: 1000,
        active: true,
        required: false,
      },
      { id: 'bad-service', serviceId: 'Not A Service', label: 'نامعتبر', type: 'text', options: [] },
      { id: 'bad-type', serviceId: 'seo', label: 'نامعتبر', type: 'date', options: [] },
    ])
    expect(questions).toHaveLength(DEFAULT_QUESTIONS.length + 1)
    expect(questions.find((question) => question.id === 'seoScope')).toMatchObject({
      label: 'سطح رقابت بازار',
      active: false,
    })
    expect(questions.find((question) => question.id === 'custom-budget')).toMatchObject({
      serviceId: 'seo',
      label: 'تعداد کلمات هدف',
      priceImpact: 1000,
    })
  })
})

describe('calculateQuote', () => {
  it('calculates a single service base estimate without adjustments', () => {
    const result = quote({})
    expect(result.items).toEqual([{ id: 'web-design', label: DEFAULT_SERVICES[0].label, amount: 18_000_000 }])
    expect(result).toMatchObject({
      serviceTotal: 18_000_000,
      extrasTotal: 0,
      planAdjustment: 0,
      subtotal: 18_000_000,
      discount: 0,
      total: 18_000_000,
      monthly: 0,
      plan: 'professional',
    })
  })

  it('applies the selected plan multiplier', () => {
    const essential = quote({ plan: 'essential' })
    const enterprise = quote({ plan: 'enterprise' })
    expect(essential.planMultiplier).toBe(PLAN_PRICING.essential.multiplier)
    expect(essential.planAdjustment).toBe(-1_800_000)
    expect(essential.total).toBe(16_200_000)
    expect(enterprise.planAdjustment).toBe(5_400_000)
    expect(enterprise.total).toBe(23_400_000)
  })

  it('falls back to the default plan for an invalid slug', () => {
    const result = quote({ plan: 'gold' })
    expect(result.plan).toBe('professional')
    expect(result.total).toBe(18_000_000)
  })

  it('adds add-ons based on web-design answers', () => {
    const answers: AnswerMap = {
      'web-design': { pageCount: 10, complexity: 'پیشرفته', roles: 'چند نقش با دسترسی متفاوت' },
    }
    const result = quote({ answers })
    expect(result.items[0].amount).toBe(39_750_000)
    expect(result.total).toBe(39_750_000)
  })

  it('calculates service-specific formulas from default answers', () => {
    const result = quote({ selected: ['seo', 'support', 'content'] })
    expect(result.items.map((item) => item.amount)).toEqual([6_500_000, 2_500_000, 7_200_000])
    expect(result.serviceTotal).toBe(16_200_000)
    expect(result.discountRate).toBe(0.07)
    expect(result.discount).toBe(1_134_000)
    expect(result.total).toBe(15_066_000)
    expect(result.recurringServiceIds).toEqual(['seo', 'support', 'content'])
    expect(result.monthly).toBe(16_200_000)
  })

  it('applies multi-service discounts after extras and plan adjustment', () => {
    const twoServices = quote({ selected: ['web-design', 'ui-ux'] })
    expect(twoServices.subtotal).toBe(27_000_000)
    expect(twoServices.discountRate).toBe(0.03)
    expect(twoServices.discount).toBe(810_000)
    expect(twoServices.total).toBe(26_190_000)

    const enterprise = quote({ selected: ['web-design', 'ui-ux', 'seo'], plan: 'enterprise' })
    expect(enterprise.serviceTotal).toBe(33_500_000)
    expect(enterprise.planAdjustment).toBe(10_050_000)
    expect(enterprise.subtotal).toBe(43_550_000)
    expect(enterprise.discount).toBe(3_048_500)
    expect(enterprise.total).toBe(40_501_500)
    expect(enterprise.monthly).toBe(8_450_000)
  })

  it('itemizes priced extras and ignores manual-quote or unknown extras', () => {
    const result = quote({ selectedExtras: ['pwa', 'analytics', 'priority', 'unknown'] })
    expect(result.extras).toEqual([
      { id: 'pwa', label: EXTRAS[0].label, amount: 3_500_000 },
      { id: 'analytics', label: EXTRAS[2].label, amount: 2_200_000 },
    ])
    expect(result.extrasTotal).toBe(5_700_000)
    expect(result.subtotal).toBe(23_700_000)
    expect(result.total).toBe(23_700_000)
  })

  it('uses overridden admin prices', () => {
    const services = getEffectiveServices([{ id: 'web-design', basePrice: 20_000_000 }])
    const result = quote({ services })
    expect(result.items[0].amount).toBe(20_000_000)
    expect(result.total).toBe(20_000_000)
  })

  it('applies numeric custom question price impact only when active', () => {
    const custom: PricingQuestion = {
      id: 'custom-extra-pages',
      serviceId: 'web-design',
      label: 'صفحات ویژه',
      type: 'number',
      options: [],
      defaultValue: 0,
      priceImpact: 2_000_000,
      required: false,
      active: true,
    }
    const inactive: PricingQuestion = { ...custom, id: 'custom-inactive', active: false }
    const answers: AnswerMap = { 'web-design': { 'custom-extra-pages': 3, 'custom-inactive': 10 } }
    const result = quote({ answers, questions: [...DEFAULT_QUESTIONS, custom, inactive] })
    expect(result.items[0].amount).toBe(24_000_000)
  })

  it('builds line items whose sum matches the quote total', () => {
    const result = quote({
      selected: ['web-design', 'ui-ux', 'seo'],
      plan: 'enterprise',
      selectedExtras: ['pwa'],
    })
    const lines = quoteToLineItems(result)
    expect(lines.reduce((sum, item) => sum + item.amount, 0)).toBe(result.total)
    expect(lines.some((item) => item.id === 'plan-adjustment')).toBe(true)
    expect(lines.some((item) => item.id === 'package-discount')).toBe(true)
    expect(lines.find((item) => item.id === 'pwa')?.amount).toBe(3_500_000)
    expect(lines.find((item) => item.id === 'package-discount')?.amount).toBe(-result.discount)
  })

  it('ignores unknown selected service ids at runtime', () => {
    const result = quote({ selected: ['seo', 'unknown' as ServiceId] })
    expect(result.items.map((item) => item.id)).toEqual(['seo'])
  })

  it('defines package discount rates', () => {
    expect(getPackageDiscountRate(0)).toBe(0)
    expect(getPackageDiscountRate(1)).toBe(0)
    expect(getPackageDiscountRate(2)).toBe(0.03)
    expect(getPackageDiscountRate(3)).toBe(0.07)
    expect(getPackageDiscountRate(5)).toBe(0.07)
  })

  it('resolves default answers for selected active questions only', () => {
    const customText: PricingQuestion = {
      id: 'custom-note',
      serviceId: 'seo',
      label: 'توضیح تکمیلی',
      type: 'text',
      options: [],
      required: false,
      active: true,
    }
    const customNumber: PricingQuestion = {
      id: 'custom-keywords',
      serviceId: 'seo',
      label: 'تعداد کلمات هدف',
      type: 'number',
      options: [],
      min: 2,
      priceImpact: 500_000,
      required: false,
      active: true,
    }
    const questions = [...DEFAULT_QUESTIONS, customText, customNumber]
    const resolved = resolveAnswers(['seo', 'support'], questions, {
      seo: { seoScope: 'ملی' },
      'web-design': { pageCount: 20 },
    })
    expect(resolved.seo).toMatchObject({
      seoScope: 'ملی',
      seoSize: 'کمتر از ۲۰ صفحه',
      'custom-keywords': 2,
    })
    expect(resolved.seo).not.toHaveProperty('custom-note')
    expect(resolved.support).toBeDefined()
    expect(resolved).not.toHaveProperty('web-design')
    expect(Object.values(resolved.support).every((value) => value !== undefined)).toBe(true)
  })
})
