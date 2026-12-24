import {
  errorResponseSchema,
  refundApproveSchema,
  refundListQuerySchema,
  refundRejectSchema,
  refundResponseSchema,
  refundsResponseSchema,
} from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { requireAuth } from '../lib/http'
import { approveRefund, listRefundsForAdmin, rejectRefund } from '../services/refund.service'

const idParamsSchema = z.object({ id: z.string().uuid() })

export function registerAdminRefundRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/',
    {
      preHandler: app.requirePermission('refunds'),
      schema: {
        tags: ['Admin', 'Refunds'],
        summary: 'فهرست درخواست‌های بازپرداخت با فیلتر و صفحه‌بندی',
        security: [{ bearerAuth: [] }],
        querystring: refundListQuerySchema,
        response: {
          200: refundsResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request) => listRefundsForAdmin(app.deps, request.query),
  )

  server.post(
    '/:id/approve',
    {
      preHandler: app.requirePermission('refunds'),
      config: { audit: { action: 'refund.approved', entityType: 'refund', entityParam: 'id' } },
      schema: {
        tags: ['Admin', 'Refunds'],
        summary: 'تأیید درخواست بازپرداخت (درگاه اختیاری یا ثبت شناسه پیگیری دستی)',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        body: refundApproveSchema,
        response: {
          200: refundResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
          502: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      refund: await approveRefund(app.deps, requireAuth(request), request.params.id, request.body),
    }),
  )

  server.post(
    '/:id/reject',
    {
      preHandler: app.requirePermission('refunds'),
      config: { audit: { action: 'refund.rejected', entityType: 'refund', entityParam: 'id' } },
      schema: {
        tags: ['Admin', 'Refunds'],
        summary: 'رد درخواست بازپرداخت با ذکر دلیل',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        body: refundRejectSchema,
        response: {
          200: refundResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      refund: await rejectRefund(app.deps, requireAuth(request), request.params.id, request.body),
    }),
  )
}
