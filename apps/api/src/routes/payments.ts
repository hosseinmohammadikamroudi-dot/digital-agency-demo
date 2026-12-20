import { paymentCallbackQuerySchema } from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { handleIdpayCallback, handleZarinpalCallback } from '../services/payments.service'

export function registerPaymentRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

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
