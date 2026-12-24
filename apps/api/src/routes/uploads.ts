import { errorResponseSchema, presignUploadResponseSchema, presignUploadSchema } from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { requireAuth } from '../lib/http'
import { presignOrderUpload } from '../services/orders.service'

export function registerUploadRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.post(
    '/presign',
    {
      preHandler: app.authenticate,
      config: {
        rateLimit: {
          max: app.deps.config.UPLOAD_RATE_LIMIT_MAX,
          timeWindow: '1 hour',
          keyGenerator: (request) => `upload:${request.auth?.user.id ?? request.ip}`,
        },
      },
      schema: {
        tags: ['Uploads'],
        summary: 'دریافت لینک امضاشده برای آپلود مستقیم فایل روی S3',
        security: [{ bearerAuth: [] }],
        body: presignUploadSchema,
        response: {
          200: presignUploadResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => presignOrderUpload(app.deps, requireAuth(request), request.body),
  )
}
