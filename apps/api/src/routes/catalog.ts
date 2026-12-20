import {
  catalogQuestionsQuerySchema,
  plansResponseSchema,
  questionsResponseSchema,
  servicesResponseSchema,
} from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { getCatalog } from '../services/catalog.service'

export function registerCatalogRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/services',
    {
      schema: {
        tags: ['Catalog'],
        summary: 'فهرست خدمات فعال',
        response: { 200: servicesResponseSchema },
      },
    },
    async () => {
      const catalog = await getCatalog(app.deps.db)
      return { items: catalog.services }
    },
  )

  server.get(
    '/questions',
    {
      schema: {
        tags: ['Catalog'],
        summary: 'فهرست پرسش‌های فعال ویزارد',
        querystring: catalogQuestionsQuerySchema,
        response: { 200: questionsResponseSchema },
      },
    },
    async (request) => {
      const catalog = await getCatalog(app.deps.db)
      const { service } = request.query
      return {
        items: service ? catalog.questions.filter((question) => question.serviceId === service) : catalog.questions,
      }
    },
  )

  server.get(
    '/plans',
    {
      schema: {
        tags: ['Catalog'],
        summary: 'فهرست پلن‌های فعال',
        response: { 200: plansResponseSchema },
      },
    },
    async () => {
      const catalog = await getCatalog(app.deps.db)
      return { items: catalog.plans }
    },
  )
}
