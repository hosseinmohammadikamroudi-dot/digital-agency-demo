import {
  errorResponseSchema,
  fileDownloadResponseSchema,
  invoiceCreateSchema,
  invoiceDetailResponseSchema,
  invoiceListQuerySchema,
  invoicesListResponseSchema,
} from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { requireAuth } from '../lib/http'
import {
  createInvoiceByAdmin,
  downloadInvoiceForAdmin,
  getInvoiceDetailForAdmin,
  listInvoicesForAdmin,
  regenerateInvoiceDocument,
  voidInvoice,
} from '../services/invoice.service'

const idParamsSchema = z.object({ id: z.string().uuid() })

export function registerAdminInvoiceRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/',
    {
      preHandler: app.requirePermission('invoices'),
      schema: {
        tags: ['Admin'],
        summary: 'فهرست فاکتورها با فیلتر و صفحه‌بندی',
        security: [{ bearerAuth: [] }],
        querystring: invoiceListQuerySchema,
        response: {
          200: invoicesListResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request) => listInvoicesForAdmin(app.deps, request.query),
  )

  server.post(
    '/',
    {
      preHandler: app.requirePermission('invoices'),
      schema: {
        tags: ['Admin'],
        summary: 'صدور دستی فاکتور برای سفارش',
        security: [{ bearerAuth: [] }],
        body: invoiceCreateSchema,
        response: {
          201: invoiceDetailResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
          503: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const invoice = await createInvoiceByAdmin(app.deps, request.body, requireAuth(request))
      return reply.code(201).send({ invoice })
    },
  )

  server.get(
    '/:id',
    {
      preHandler: app.requirePermission('invoices'),
      schema: {
        tags: ['Admin'],
        summary: 'جزئیات فاکتور',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: invoiceDetailResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({ invoice: await getInvoiceDetailForAdmin(app.deps, request.params.id) }),
  )

  server.get(
    '/:id/download',
    {
      preHandler: app.requirePermission('invoices'),
      schema: {
        tags: ['Admin'],
        summary: 'دریافت لینک دانلود فایل فاکتور',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: fileDownloadResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          503: errorResponseSchema,
        },
      },
    },
    async (request) => downloadInvoiceForAdmin(app.deps, request.params.id),
  )

  server.post(
    '/:id/regenerate',
    {
      preHandler: app.requirePermission('invoices'),
      schema: {
        tags: ['Admin'],
        summary: 'بازتولید فایل PDF یا HTML فاکتور',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: invoiceDetailResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          503: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      invoice: await regenerateInvoiceDocument(app.deps, request.params.id),
    }),
  )

  server.post(
    '/:id/void',
    {
      preHandler: app.requirePermission('invoices'),
      schema: {
        tags: ['Admin'],
        summary: 'ابطال فاکتور پرداخت‌نشده',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: invoiceDetailResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request) => ({ invoice: await voidInvoice(app.deps, request.params.id, requireAuth(request)) }),
  )
}
