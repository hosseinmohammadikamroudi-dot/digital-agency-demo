import { errorResponseSchema, refundListQuerySchema, refundsResponseSchema } from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { requireAuth } from '../lib/http'
import { listRefundsForCustomer } from '../services/refund.service'

export function registerRefundRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Refunds'],
        summary: 'فهرست درخواست‌های بازپرداخت مشتری جاری',
        security: [{ bearerAuth: [] }],
        querystring: refundListQuerySchema,
        response: {
          200: refundsResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request) => listRefundsForCustomer(app.deps, requireAuth(request), request.query),
  )
}
