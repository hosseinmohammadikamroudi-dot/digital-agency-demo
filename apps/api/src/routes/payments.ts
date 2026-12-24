import {
  errorResponseSchema,
  paymentCallbackQuerySchema,
  refundRequestSchema,
  refundResponseSchema,
} from '@agency/shared'
import { createHash } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { requireAuth } from '../lib/http'
import { requestRefund } from '../services/refund.service'
import { handleIdpayCallback, handleZarinpalCallback } from '../services/payments.service'

const paymentParamsSchema = z.object({ paymentId: z.string().uuid() })

export function registerPaymentRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.post(
    '/:paymentId/refunds',
    {
      preHandler: app.authenticate,
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '1 hour',
          keyGenerator: (request) => {
            const authorization = request.headers.authorization
            if (authorization) {
              return `refund:${createHash('sha256').update(authorization).digest('hex').slice(0, 24)}`
            }
            return `refund:${request.ip}`
          },
        },
      },
      schema: {
        tags: ['Payments', 'Refunds'],
        summary: 'ثبت درخواست بازپرداخت توسط مشتری برای پرداخت خود',
        security: [{ bearerAuth: [] }],
        params: paymentParamsSchema,
        body: refundRequestSchema,
        response: {
          201: refundResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
          429: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const refund = await requestRefund(app.deps, requireAuth(request), request.params.paymentId, request.body)
      return reply.code(201).send({ refund })
    },
  )

  server.get(
    '/callback/zarinpal',
    {
      schema: {
        tags: ['Payments'],
        summary: 'بازگشت از درگاه زرین‌پال و تأیید پرداخت',
        querystring: paymentCallbackQuerySchema,
      },
    },
    async (request, reply) => {
      const redirectUrl = await handleZarinpalCallback(app.deps, request.query)
      return reply.code(302).header('Location', redirectUrl).send()
    },
  )

  server.get(
    '/callback/idpay',
    {
      schema: {
        tags: ['Payments'],
        summary: 'بازگشت از درگاه آیدی‌پی و تأیید پرداخت',
        querystring: paymentCallbackQuerySchema,
      },
    },
    async (request, reply) => {
      const redirectUrl = await handleIdpayCallback(app.deps, request.query)
      return reply.code(302).header('Location', redirectUrl).send()
    },
  )
}
