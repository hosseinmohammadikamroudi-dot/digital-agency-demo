import {
  catalogResponseSchema,
  deleteResponseSchema,
  errorResponseSchema,
  planCreateSchema,
  planResponseSchema,
  planSlugSchema,
  planUpdateSchema,
  questionCreateSchema,
  questionResponseSchema,
  questionUpdateSchema,
  serviceCreateSchema,
  serviceIdSchema,
  servicePricingUpdateSchema,
  serviceResponseSchema,
  serviceUpdateSchema,
} from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import {
  createPlan,
  createQuestion,
  createService,
  deletePlan,
  deleteQuestion,
  deleteService,
  getAdminCatalog,
  updatePlan,
  updateQuestion,
  updateService,
  updateServicePricing,
} from '../services/catalog.service'

const serviceParamsSchema = z.object({ id: serviceIdSchema })
const questionParamsSchema = z.object({ id: z.string().trim().min(1).max(120) })
const planParamsSchema = z.object({ slug: planSlugSchema })

export function registerAdminCatalogRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/',
    {
      preHandler: app.requireAnyPermission('services', 'pricing', 'wizard'),
      schema: {
        tags: ['Admin'],
        summary: 'دریافت کامل کاتالوگ شامل موارد غیرفعال (مدیریت)',
        security: [{ bearerAuth: [] }],
        response: {
          200: catalogResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async () => getAdminCatalog(app.deps.db),
  )

  server.post(
    '/services',
    {
      preHandler: app.requirePermission('services'),
      schema: {
        tags: ['Admin'],
        summary: 'ایجاد خدمت جدید در کاتالوگ',
        security: [{ bearerAuth: [] }],
        body: serviceCreateSchema,
        response: {
          201: serviceResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const service = await createService(app.deps.db, request.body)
      return reply.code(201).send({ service })
    },
  )

  server.patch(
    '/services/:id',
    {
      preHandler: app.requirePermission('services'),
      schema: {
        tags: ['Admin'],
        summary: 'ویرایش مشخصات خدمت',
        security: [{ bearerAuth: [] }],
        params: serviceParamsSchema,
        body: serviceUpdateSchema,
        response: {
          200: serviceResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      service: await updateService(app.deps.db, request.params.id, request.body),
    }),
  )

  server.patch(
    '/services/:id/pricing',
    {
      preHandler: app.requirePermission('pricing'),
      schema: {
        tags: ['Admin'],
        summary: 'ویرایش قیمت پایه خدمت',
        security: [{ bearerAuth: [] }],
        params: serviceParamsSchema,
        body: servicePricingUpdateSchema,
        response: {
          200: serviceResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      service: await updateServicePricing(app.deps.db, request.params.id, request.body),
    }),
  )

  server.delete(
    '/services/:id',
    {
      preHandler: app.requirePermission('services'),
      schema: {
        tags: ['Admin'],
        summary: 'حذف خدمت سفارشی بدون سابقه استفاده',
        security: [{ bearerAuth: [] }],
        params: serviceParamsSchema,
        response: {
          200: deleteResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request) => {
      await deleteService(app.deps.db, request.params.id)
      return { ok: true as const }
    },
  )

  server.post(
    '/questions',
    {
      preHandler: app.requirePermission('wizard'),
      schema: {
        tags: ['Admin'],
        summary: 'ایجاد پرسش جدید ویزارد',
        security: [{ bearerAuth: [] }],
        body: questionCreateSchema,
        response: {
          201: questionResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const question = await createQuestion(app.deps.db, request.body)
      return reply.code(201).send({ question })
    },
  )

  server.patch(
    '/questions/:id',
    {
      preHandler: app.requirePermission('wizard'),
      schema: {
        tags: ['Admin'],
        summary: 'ویرایش پرسش ویزارد',
        security: [{ bearerAuth: [] }],
        params: questionParamsSchema,
        body: questionUpdateSchema,
        response: {
          200: questionResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      question: await updateQuestion(app.deps.db, request.params.id, request.body),
    }),
  )

  server.delete(
    '/questions/:id',
    {
      preHandler: app.requirePermission('wizard'),
      schema: {
        tags: ['Admin'],
        summary: 'حذف پرسش سفارشی ویزارد',
        security: [{ bearerAuth: [] }],
        params: questionParamsSchema,
        response: {
          200: deleteResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => {
      await deleteQuestion(app.deps.db, request.params.id)
      return { ok: true as const }
    },
  )

  server.post(
    '/plans',
    {
      preHandler: app.requirePermission('pricing'),
      schema: {
        tags: ['Admin'],
        summary: 'ایجاد پلن جدید و ضریب قیمت',
        security: [{ bearerAuth: [] }],
        body: planCreateSchema,
        response: {
          201: planResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const plan = await createPlan(app.deps.db, request.body)
      return reply.code(201).send({ plan })
    },
  )

  server.patch(
    '/plans/:slug',
    {
      preHandler: app.requirePermission('pricing'),
      schema: {
        tags: ['Admin'],
        summary: 'ویرایش پلن و ضریب قیمت',
        security: [{ bearerAuth: [] }],
        params: planParamsSchema,
        body: planUpdateSchema,
        response: {
          200: planResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      plan: await updatePlan(app.deps.db, request.params.slug, request.body),
    }),
  )

  server.delete(
    '/plans/:slug',
    {
      preHandler: app.requirePermission('pricing'),
      schema: {
        tags: ['Admin'],
        summary: 'حذف پلن سفارشی بدون سابقه استفاده',
        security: [{ bearerAuth: [] }],
        params: planParamsSchema,
        response: {
          200: deleteResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request) => {
      await deletePlan(app.deps.db, request.params.slug)
      return { ok: true as const }
    },
  )
}
