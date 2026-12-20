import { describe, expect, it } from 'vitest'
import { describeOrderAnswers } from './orderAnswers'
import { DEFAULT_QUESTIONS, DEFAULT_SERVICES, type PricingQuestion } from './pricing'

describe('describeOrderAnswers', () => {
  const custom: PricingQuestion = {
    id: 'custom-extra',
    serviceId: 'web-design',
    label: 'تعداد صفحات ویژه',
    type: 'number',
    options: [],
    priceImpact: 1_000_000,
    required: false,
    active: true,
  }

  it('returns grouped answers with service and question labels', () => {
    const groups = describeOrderAnswers(
      {
        'web-design': { pageCount: 7, complexity: 'متوسط', 'custom-extra': 2 },
        seo: { seoScope: 'ملی', flag: true },
      },
      [...DEFAULT_QUESTIONS, custom],
      DEFAULT_SERVICES,
    )
    expect(groups).toHaveLength(2)
    expect(groups[0].serviceLabel).toBe(DEFAULT_SERVICES[0].label)
    expect(groups[0].items).toEqual([
      { questionId: 'pageCount', label: 'تعداد صفحات یا الگوهای اصلی', value: (7).toLocaleString('fa-IR') },
      { questionId: 'complexity', label: 'سطح امکانات', value: 'متوسط' },
      { questionId: 'custom-extra', label: 'تعداد صفحات ویژه', value: (2).toLocaleString('fa-IR') },
    ])
    expect(groups[1].items).toContainEqual({ questionId: 'seoScope', label: 'دامنه رقابت', value: 'ملی' })
    expect(groups[1].items).toContainEqual({ questionId: 'flag', label: 'flag', value: 'بله' })
  })

  it('handles empty values and missing answers', () => {
    expect(describeOrderAnswers(undefined, DEFAULT_QUESTIONS)).toEqual([])
    expect(describeOrderAnswers({}, DEFAULT_QUESTIONS)).toEqual([])
    const groups = describeOrderAnswers({ training: { customNote: '' } }, DEFAULT_QUESTIONS, DEFAULT_SERVICES)
    expect(groups[0].items[0]).toEqual({ questionId: 'customNote', label: 'customNote', value: '—' })
  })
})
