import {
  contractReportQuerySchema,
  contractReportResponseSchema,
  errorResponseSchema,
  invoiceReportQuerySchema,
  invoiceReportResponseSchema,
  paymentReportQuerySchema,
  paymentReportResponseSchema,
  reportOverviewResponseSchema,
  reportRangeQuerySchema,
} from '@agency/shared'
import type { FastifyInstance, FastifyReply } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import {
  exportContractsCsv,
  exportInvoicesCsv,
  exportPaymentsCsv,
  getContractReport,
  getInvoiceReport,
  getPaymentReport,
  getReportOverview,
} from '../services/report.service'

function csvFilename(prefix: string): string {
  return `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`
}

function sendCsv(reply: FastifyReply, filename: string, csv: string): FastifyReply {
  return reply
    .header('Content-Type', 'text/csv; charset=utf-8')
    .header('Content-Disposition', `attachment; filename="${filename}"`)
    .send(csv)
}

export function registerAdminReportRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/overview',
    {
      preHandler: app.requirePermission('reports'),
      schema: {
        tags: ['Admin', 'Reports'],
        summary: 'خلاصه گزارش‌های مالی و عملیاتی در بازه تاریخ',
        security: [{ bearerAuth: [] }],
        querystring: reportRangeQuerySchema,
        response: {
          200: reportOverviewResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request) => getReportOverview(app.deps, request.query),
  )

  server.get(
    '/invoices',
    {
      preHandler: app.requirePermission('reports'),
      schema: {
        tags: ['Admin', 'Reports'],
        summary: 'گزارش فاکتورها با جمع‌بندی مالی',
        security: [{ bearerAuth: [] }],
        querystring: invoiceReportQuerySchema,
        response: {
          200: invoiceReportResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request) => getInvoiceReport(app.deps, request.query),
  )

  server.get(
    '/invoices.csv',
    {
      preHandler: app.requirePermission('reports'),
      schema: {
        tags: ['Admin', 'Reports'],
        summary: 'خروجی CSV فاکتورها (UTF-8 BOM با محافظت از فرمول تزریقی)',
        security: [{ bearerAuth: [] }],
        querystring: invoiceReportQuerySchema,
        response: {
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request, reply) => sendCsv(reply, csvFilename('invoices'), await exportInvoicesCsv(app.deps, request.query)),
  )

  server.get(
    '/payments',
    {
      preHandler: app.requirePermission('reports'),
      schema: {
        tags: ['Admin', 'Reports'],
        summary: 'گزارش پرداخت‌ها و بازپرداخت‌ها با جمع‌بندی درآمد خالص',
        security: [{ bearerAuth: [] }],
        querystring: paymentReportQuerySchema,
        response: {
          200: paymentReportResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request) => getPaymentReport(app.deps, request.query),
  )

  server.get(
    '/payments.csv',
    {
      preHandler: app.requirePermission('reports'),
      schema: {
        tags: ['Admin', 'Reports'],
        summary: 'خروجی CSV پرداخت‌ها',
        security: [{ bearerAuth: [] }],
        querystring: paymentReportQuerySchema,
        response: {
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request, reply) => sendCsv(reply, csvFilename('payments'), await exportPaymentsCsv(app.deps, request.query)),
  )

  server.get(
    '/contracts',
    {
      preHandler: app.requirePermission('reports'),
      schema: {
        tags: ['Admin', 'Reports'],
        summary: 'گزارش قراردادها با جمع‌بندی وضعیت امضا',
        security: [{ bearerAuth: [] }],
        querystring: contractReportQuerySchema,
        response: {
          200: contractReportResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request) => getContractReport(app.deps, request.query),
  )

  server.get(
    '/contracts.csv',
    {
      preHandler: app.requirePermission('reports'),
      schema: {
        tags: ['Admin', 'Reports'],
        summary: 'خروجی CSV قراردادها',
        security: [{ bearerAuth: [] }],
        querystring: contractReportQuerySchema,
        response: {
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request, reply) =>
      sendCsv(reply, csvFilename('contracts'), await exportContractsCsv(app.deps, request.query)),
  )
}
