import { errorResponseSchema, quoteInputSchema, quoteResponseSchema } from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { calculateQuoteFromCatalog } from '../services/catalog.service'

export function registerQuoteRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.post(
    '/calculate',
    {
      schema: {
        tags: ['Quotes'],
        summary: 'محاسبه برآورد قیمت بر اساس خدمات و پاسخ‌های ویزارد',
        body: quoteInputSchema,
        response: {
          200: quoteResponseSchema,
          400: errorResponseSchema,
        },
      },
    },
    async (request) => {
      const result = await calculateQuoteFromCatalog(app.deps.db, request.body)
      return { quote: result.quote, lineItems: result.lineItems }
    },
  )
}
