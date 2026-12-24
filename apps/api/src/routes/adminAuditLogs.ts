import { auditLogQuerySchema, auditLogsResponseSchema, errorResponseSchema } from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { listAuditLogs } from '../services/audit.service'

export function registerAdminAuditLogRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/',
    {
      preHandler: app.requirePermission('settings'),
      schema: {
        tags: ['Admin'],
        summary: 'مشاهده گزارش ممیزی عملیات مدیریتی',
        description: 'دسترسی به گزارش ممیزی با مجوز settings کنترل می‌شود.',
        security: [{ bearerAuth: [] }],
        querystring: auditLogQuerySchema,
        response: {
          200: auditLogsResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request) => listAuditLogs(app.deps, request.query),
  )
}
