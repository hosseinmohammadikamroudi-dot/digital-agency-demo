import { LEGACY_SERVICE_IDS } from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { TEST_ADMIN_PHONE, authHeader, createTestApp, login, resetTestState } from '../test/helpers'

let app: FastifyInstance

beforeAll(async () => {
  app = await createTestApp()
})

afterAll(async () => {
  await app.close()
})

beforeEach(async () => {
  await resetTestState(app)
})

async function adminToken(): Promise<string> {
  const admin = await login(app, TEST_ADMIN_PHONE)
  return admin.token
}

describe('dynamic services', () => {
  it('creates generic services with option and numeric price impacts used in quotes', async () => {
    const admin = await adminToken()
    const create = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/services',
      headers: authHeader(admin),
      payload: {
        id: 'custom-audit',
        label: 'ممیزی اختصاصی',
        shortLabel: 'ممیزی',
        category: 'مشاوره',
        tagline: 'بررسی جامع وضعیت دیجیتال',
        longDescription: 'ممیزی کامل زیرساخت، محتوا و تجربه کاربری.',
        features: ['بررسی فنی', 'گزارش مدیریتی'],
        icon: 'shield-check',
        seoTitle: 'ممیزی دیجیتال',
        seoDescription: 'خدمات ممیزی دیجیتال برای کسب‌وکارها',
        seoKeywords: ['ممیزی', 'مشاوره'],
        basePrice: 5_000_000,
        billing: 'project',
      },
    })
    expect(create.statusCode).toBe(201)
    expect(create.json().service).toMatchObject({
      id: 'custom-audit',
      label: 'ممیزی اختصاصی',
      pricingMode: 'generic',
      basePrice: 5_000_000,
      active: true,
      features: ['بررسی فنی', 'گزارش مدیریتی'],
      seoKeywords: ['ممیزی', 'مشاوره'],
    })

    const duplicate = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/services',
      headers: authHeader(admin),
      payload: {
        id: 'custom-audit',
        label: 'تکراری',
        shortLabel: 'تکراری',
        category: 'مشاوره',
        basePrice: 1_000_000,
      },
    })
    expect(duplicate.statusCode).toBe(409)
    expect(duplicate.json().error.code).toBe('service_exists')

    const publicServices = await app.inject({ method: 'GET', url: '/api/v1/catalog/services' })
    expect(publicServices.json().items.some((item: { id: string }) => item.id === 'custom-audit')).toBe(true)

    const selectQuestion = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/questions',
      headers: authHeader(admin),
      payload: {
        serviceId: 'custom-audit',
        label: 'سطح ممیزی',
        type: 'select',
        options: ['پایه', 'جامع'],
        optionImpacts: { پایه: 0, جامع: 2_000_000 },
        defaultValue: 'پایه',
      },
    })
    expect(selectQuestion.statusCode).toBe(201)
    expect(selectQuestion.json().question.optionImpacts).toEqual({ جامع: 2_000_000 })

    const invalidImpact = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/questions',
      headers: authHeader(admin),
      payload: {
        serviceId: 'custom-audit',
        label: 'نامعتبر',
        type: 'select',
        options: ['الف'],
        optionImpacts: { ب: 1000 },
      },
    })
    expect(invalidImpact.statusCode).toBe(400)
    expect(invalidImpact.json().error.code).toBe('question_option_impact_invalid')

    const numericQuestion = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/questions',
      headers: authHeader(admin),
      payload: {
        serviceId: 'custom-audit',
        label: 'تعداد جلسات',
        type: 'number',
        min: 0,
        defaultValue: 0,
        priceImpact: 500_000,
      },
    })
    expect(numericQuestion.statusCode).toBe(201)

    const basic = await app.inject({
      method: 'POST',
      url: '/api/v1/quotes/calculate',
      payload: { selected: ['custom-audit'], answers: {}, plan: 'professional' },
    })
    expect(basic.statusCode).toBe(200)
    expect(basic.json().quote).toMatchObject({ total: 5_000_000, planLabel: 'حرفه‌ای' })

    const adminCatalog = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/catalog',
      headers: authHeader(admin),
    })
    const questions = adminCatalog.json().questions as { id: string; serviceId: string; type: string }[]
    const selectId = questions.find((item) => item.serviceId === 'custom-audit' && item.type === 'select')?.id
    const numberId = questions.find((item) => item.serviceId === 'custom-audit' && item.type === 'number')?.id
    expect(selectId).toBeTruthy()
    expect(numberId).toBeTruthy()

    const priced = await app.inject({
      method: 'POST',
      url: '/api/v1/quotes/calculate',
      payload: {
        selected: ['custom-audit'],
        answers: { 'custom-audit': { [selectId as string]: 'جامع', [numberId as string]: 2 } },
        plan: 'professional',
      },
    })
    expect(priced.statusCode).toBe(200)
    expect(priced.json().quote).toMatchObject({
      serviceTotal: 8_000_000,
      total: 8_000_000,
      monthly: 0,
    })
  })

  it('auto-generates ids, protects the last active service and blocks unsafe deletes', async () => {
    const admin = await adminToken()
    const auto = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/services',
      headers: authHeader(admin),
      payload: {
        label: 'خدمت آزمایشی',
        shortLabel: 'آزمایشی',
        category: 'آزمایش',
        basePrice: 1_000_000,
        billing: 'monthly',
      },
    })
    expect(auto.statusCode).toBe(201)
    const autoId = auto.json().service.id as string
    expect(autoId).toMatch(/^service-[a-z0-9]+$/)

    const removeDefault = await app.inject({
      method: 'DELETE',
      url: '/api/v1/admin/catalog/services/web-design',
      headers: authHeader(admin),
    })
    expect(removeDefault.statusCode).toBe(400)
    expect(removeDefault.json().error.code).toBe('default_service_locked')

    const canDeleteUnused = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/services',
      headers: authHeader(admin),
      payload: {
        label: 'خدمت موقت',
        shortLabel: 'موقت',
        category: 'آزمایش',
        basePrice: 0,
      },
    })
    const tempId = canDeleteUnused.json().service.id as string
    const removed = await app.inject({
      method: 'DELETE',
      url: `/api/v1/admin/catalog/services/${tempId}`,
      headers: authHeader(admin),
    })
    expect(removed.statusCode).toBe(200)

    for (const legacyId of LEGACY_SERVICE_IDS) {
      const disabled = await app.inject({
        method: 'PATCH',
        url: `/api/v1/admin/catalog/services/${legacyId}`,
        headers: authHeader(admin),
        payload: { active: false },
      })
      expect(disabled.statusCode).toBe(200)
    }

    const lastActive = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/catalog/services/${autoId}`,
      headers: authHeader(admin),
      payload: { active: false },
    })
    expect(lastActive.statusCode).toBe(400)
    expect(lastActive.json().error.code).toBe('last_active_service')

    const deleteLastActive = await app.inject({
      method: 'DELETE',
      url: `/api/v1/admin/catalog/services/${autoId}`,
      headers: authHeader(admin),
    })
    expect(deleteLastActive.statusCode).toBe(400)
    expect(deleteLastActive.json().error.code).toBe('last_active_service')

    // Re-activate a legacy service so the custom one can be tested for in-use deletion.
    await app.inject({
      method: 'PATCH',
      url: '/api/v1/admin/catalog/services/web-design',
      headers: authHeader(admin),
      payload: { active: true },
    })
    const estimate = await app.inject({
      method: 'POST',
      url: '/api/v1/estimates',
      headers: authHeader(admin),
      payload: { selected: [autoId], answers: {}, plan: 'professional' },
    })
    expect(estimate.statusCode).toBe(201)
    const inUse = await app.inject({
      method: 'DELETE',
      url: `/api/v1/admin/catalog/services/${autoId}`,
      headers: authHeader(admin),
    })
    expect(inUse.statusCode).toBe(409)
    expect(inUse.json().error.code).toBe('service_in_use')
  })
})

describe('dynamic plans', () => {
  it('creates and deletes plans, keeps a single featured plan and guards defaults and usage', async () => {
    const admin = await adminToken()
    const create = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/plans',
      headers: authHeader(admin),
      payload: {
        slug: 'gold',
        name: 'طلایی',
        english: 'GOLD',
        description: 'پلن ویژه',
        multiplier: 1.5,
        featured: true,
        bestFor: 'کسب‌وکارهای بزرگ',
        features: ['پشتیبانی ویژه'],
      },
    })
    expect(create.statusCode).toBe(201)
    expect(create.json().plan).toMatchObject({ slug: 'gold', name: 'طلایی', multiplier: 1.5, featured: true })

    const publicPlans = await app.inject({ method: 'GET', url: '/api/v1/catalog/plans' })
    const plans = publicPlans.json().items as { slug: string; featured: boolean }[]
    expect(plans.find((plan) => plan.slug === 'gold')?.featured).toBe(true)
    expect(plans.find((plan) => plan.slug === 'professional')?.featured).toBe(false)

    const duplicate = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/plans',
      headers: authHeader(admin),
      payload: { slug: 'gold', name: 'تکراری', english: 'DUP', multiplier: 1 },
    })
    expect(duplicate.statusCode).toBe(409)
    expect(duplicate.json().error.code).toBe('plan_exists')

    const auto = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/plans',
      headers: authHeader(admin),
      payload: { name: 'نقره‌ای', english: 'Silver Plan', multiplier: 1.1 },
    })
    expect(auto.statusCode).toBe(201)
    expect(auto.json().plan.slug).toBe('silver-plan')

    const quote = await app.inject({
      method: 'POST',
      url: '/api/v1/quotes/calculate',
      payload: { selected: ['seo'], answers: {}, plan: 'gold' },
    })
    expect(quote.statusCode).toBe(200)
    expect(quote.json().quote).toMatchObject({ plan: 'gold', planLabel: 'طلایی', planMultiplier: 1.5 })

    const removeDefault = await app.inject({
      method: 'DELETE',
      url: '/api/v1/admin/catalog/plans/essential',
      headers: authHeader(admin),
    })
    expect(removeDefault.statusCode).toBe(400)
    expect(removeDefault.json().error.code).toBe('default_plan_locked')

    const removeUnused = await app.inject({
      method: 'DELETE',
      url: '/api/v1/admin/catalog/plans/silver-plan',
      headers: authHeader(admin),
    })
    expect(removeUnused.statusCode).toBe(200)

    const estimate = await app.inject({
      method: 'POST',
      url: '/api/v1/estimates',
      headers: authHeader(admin),
      payload: { selected: ['seo'], answers: {}, plan: 'gold' },
    })
    expect(estimate.statusCode).toBe(201)
    const removeUsed = await app.inject({
      method: 'DELETE',
      url: '/api/v1/admin/catalog/plans/gold',
      headers: authHeader(admin),
    })
    expect(removeUsed.statusCode).toBe(409)
    expect(removeUsed.json().error.code).toBe('plan_in_use')

    const forbidden = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/catalog/plans',
      headers: authHeader((await login(app, '09121239999')).token),
      payload: { name: 'غیرمجاز', english: 'NOPE', multiplier: 1 },
    })
    expect(forbidden.statusCode).toBe(403)
  })
})
