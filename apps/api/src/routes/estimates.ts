import {
  errorResponseSchema,
  estimateInputSchema,
  estimateResponseSchema,
  estimatesResponseSchema,
} from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { requireAuth } from '../lib/http'
import { createEstimate, getEstimate, listEstimates } from '../services/estimates.service'

const idParamsSchema = z.object({ id: z.string().uuid() })

export function registerEstimateRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.post(
    '/',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Estimates'],
        summary: 'ثبت برآورد جدید برای کاربر جاری',
        security: [{ bearerAuth: [] }],
        body: estimateInputSchema,
        response: {
          201: estimateResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const estimate = await createEstimate(app.deps, requireAuth(request), request.body)
      return reply.code(201).send({ estimate })
    },
  )

  server.get(
    '/',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Estimates'],
        summary: 'فهرست برآوردهای کاربر جاری',
        security: [{ bearerAuth: [] }],
        response: {
          200: estimatesResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request) => ({ items: await listEstimates(app.deps, requireAuth(request)) }),
  )

  server.get(
    '/:id',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Estimates'],
        summary: 'دریافت یک برآورد',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: estimateResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      estimate: await getEstimate(app.deps, requireAuth(request), request.params.id),
    }),
  )
}
