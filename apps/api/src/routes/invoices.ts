import {
  errorResponseSchema,
  fileDownloadResponseSchema,
  invoiceDetailResponseSchema,
  invoiceListQuerySchema,
  invoicesListResponseSchema,
} from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { requireAuth } from '../lib/http'
import { downloadInvoiceForAuth, getInvoiceForAuth, listInvoicesForCustomer } from '../services/invoice.service'

const idParamsSchema = z.object({ id: z.string().uuid() })

export function registerInvoiceRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Invoices'],
        summary: 'فهرست فاکتورهای مشتری',
        security: [{ bearerAuth: [] }],
        querystring: invoiceListQuerySchema,
        response: {
          200: invoicesListResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request) => listInvoicesForCustomer(app.deps, requireAuth(request), request.query),
  )

  server.get(
    '/:id',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Invoices'],
        summary: 'جزئیات فاکتور همراه با ریز اقلام و مالیات',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: invoiceDetailResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      invoice: await getInvoiceForAuth(app.deps, requireAuth(request), request.params.id),
    }),
  )

  server.get(
    '/:id/download',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Invoices'],
        summary: 'دریافت لینک دانلود نسخه PDF یا HTML قابل چاپ فاکتور',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: fileDownloadResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
          503: errorResponseSchema,
        },
      },
    },
    async (request) => downloadInvoiceForAuth(app.deps, requireAuth(request), request.params.id),
  )
}
