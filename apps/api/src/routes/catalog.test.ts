import { DEFAULT_QUESTIONS, DEFAULT_SERVICES, calculateQuote, quoteToLineItems, resolveAnswers } from '@agency/shared'
import { eq } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { services } from '../db/schema'
import { createTestApp, resetTestState } from '../test/helpers'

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

describe('catalog endpoints', () => {
  it('lists active services ordered by sort order', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/catalog/services' })
    expect(response.statusCode).toBe(200)
    const body = response.json()
    expect(body.items).toHaveLength(DEFAULT_SERVICES.length)
    expect(body.items.map((item: { id: string }) => item.id)).toEqual(DEFAULT_SERVICES.map((service) => service.id))
    expect(body.items[0]).toMatchObject({
      id: 'web-design',
      basePrice: 18_000_000,
      billing: 'project',
      active: true,
    })
  })

  it('filters questions by service', async () => {
    const all = await app.inject({ method: 'GET', url: '/api/v1/catalog/questions' })
    expect(all.statusCode).toBe(200)
    expect(all.json().items.length).toBe(DEFAULT_QUESTIONS.length)

    const seo = await app.inject({ method: 'GET', url: '/api/v1/catalog/questions?service=seo' })
    expect(seo.statusCode).toBe(200)
    const items = seo.json().items as { serviceId: string; options: string[] }[]
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((item) => item.serviceId === 'seo')).toBe(true)
    expect(items[0].options.length).toBeGreaterThan(0)

    const unknown = await app.inject({ method: 'GET', url: '/api/v1/catalog/questions?service=unknown' })
    expect(unknown.statusCode).toBe(200)
    expect(unknown.json().items).toEqual([])

    const invalid = await app.inject({ method: 'GET', url: '/api/v1/catalog/questions?service=Invalid%20Service' })
    expect(invalid.statusCode).toBe(400)
    expect(invalid.json().error.code).toBe('validation_error')
  })

  it('lists plans with multipliers', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/catalog/plans' })
    expect(response.statusCode).toBe(200)
    const items = response.json().items as { slug: string; multiplier: number; featured: boolean }[]
    expect(items.map((item) => item.slug)).toEqual(['essential', 'professional', 'enterprise'])
    expect(items.map((item) => item.multiplier)).toEqual([0.9, 1, 1.3])
    expect(items.find((item) => item.slug === 'professional')?.featured).toBe(true)
  })
})

describe('quote calculation', () => {
  it('matches the shared pricing engine using catalog data', async () => {
    const payload = {
      selected: ['web-design', 'seo'],
      answers: {
        'web-design': { pageCount: 8, complexity: 'متوسط', roles: 'چند نقش با دسترسی متفاوت' },
        seo: { seoScope: 'ملی' },
      },
      selectedExtras: ['pwa', 'priority'],
      plan: 'professional',
    }

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/quotes/calculate',
      payload,
    })
    expect(response.statusCode).toBe(200)
    const body = response.json()

    const resolved = resolveAnswers(
      ['web-design', 'seo'],
      DEFAULT_QUESTIONS,
      payload.answers as Record<string, Record<string, string | number | boolean>>,
    )
    const expected = calculateQuote({
      selected: ['web-design', 'seo'],
      answers: resolved,
      selectedExtras: payload.selectedExtras,
      plan: 'professional',
      services: DEFAULT_SERVICES,
      questions: DEFAULT_QUESTIONS,
    })

    expect(body.quote).toEqual(expected)
    expect(body.lineItems).toEqual(quoteToLineItems(expected))
    expect(body.quote.discountRate).toBe(0.03)
    expect(body.quote.discount).toBeGreaterThan(0)
    expect(body.lineItems.some((line: { id: string }) => line.id === 'package-discount')).toBe(true)
    expect(body.quote.selectedExtras).toEqual(['pwa', 'priority'])
    expect(body.quote.extras).toHaveLength(1)
    expect(body.quote.monthly).toBeGreaterThan(0)
  })

  it('rejects invalid quote inputs', async () => {
    const unknownService = await app.inject({
      method: 'POST',
      url: '/api/v1/quotes/calculate',
      payload: { selected: ['not-a-service'] },
    })
    expect(unknownService.statusCode).toBe(400)
    expect(unknownService.json().error.code).toBe('service_unavailable')

    const malformedService = await app.inject({
      method: 'POST',
      url: '/api/v1/quotes/calculate',
      payload: { selected: ['Not A Service'] },
    })
    expect(malformedService.statusCode).toBe(400)
    expect(malformedService.json().error.code).toBe('validation_error')

    const invalidPlan = await app.inject({
      method: 'POST',
      url: '/api/v1/quotes/calculate',
      payload: { selected: ['seo'], plan: 'gold' },
    })
    expect(invalidPlan.statusCode).toBe(400)
    expect(invalidPlan.json().error.code).toBe('plan_unavailable')
  })

  it('rejects inactive services with a domain error', async () => {
    await app.deps.db.update(services).set({ active: false }).where(eq(services.id, 'training'))
    try {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/quotes/calculate',
        payload: { selected: ['training'] },
      })
      expect(response.statusCode).toBe(400)
      expect(response.json().error).toMatchObject({
        code: 'service_unavailable',
        details: { services: ['training'] },
      })
    } finally {
      await app.deps.db.update(services).set({ active: true }).where(eq(services.id, 'training'))
    }
  })
})
