import {
  contractCreateSchema,
  contractListQuerySchema,
  contractResponseSchema,
  contractUpdateSchema,
  contractsListResponseSchema,
  errorResponseSchema,
  fileDownloadResponseSchema,
} from '@agency/shared'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { requireAuth } from '../lib/http'
import {
  cancelContract,
  createContract,
  downloadContractForAdmin,
  getContractDetailForAdmin,
  listContractsForAdmin,
  regenerateContractDocument,
  sendContract,
  updateContract,
} from '../services/contract.service'

const idParamsSchema = z.object({ id: z.string().uuid() })

function requestMeta(request: FastifyRequest): { ip?: string; userAgent?: string } {
  return {
    ip: request.ip,
    userAgent: typeof request.headers['user-agent'] === 'string' ? request.headers['user-agent'] : undefined,
  }
}

export function registerAdminContractRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/',
    {
      preHandler: app.requirePermission('contracts'),
      schema: {
        tags: ['Admin'],
        summary: 'فهرست قراردادها با فیلتر و صفحه‌بندی',
        security: [{ bearerAuth: [] }],
        querystring: contractListQuerySchema,
        response: {
          200: contractsListResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request) => listContractsForAdmin(app.deps, request.query),
  )

  server.post(
    '/',
    {
      preHandler: app.requirePermission('contracts'),
      schema: {
        tags: ['Admin'],
        summary: 'ایجاد قرارداد از سفارش (با متن پیش‌فرض یا متن سفارشی)',
        security: [{ bearerAuth: [] }],
        body: contractCreateSchema,
        response: {
          201: contractResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const contract = await createContract(app.deps, requireAuth(request), request.body, requestMeta(request))
      return reply.code(201).send({ contract })
    },
  )

  server.get(
    '/:id',
    {
      preHandler: app.requirePermission('contracts'),
      schema: {
        tags: ['Admin'],
        summary: 'جزئیات قرارداد همراه با رویدادهای ممیزی',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: contractResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({ contract: await getContractDetailForAdmin(app.deps, request.params.id) }),
  )

  server.patch(
    '/:id',
    {
      preHandler: app.requirePermission('contracts'),
      schema: {
        tags: ['Admin'],
        summary: 'ویرایش قرارداد پیش‌نویس',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        body: contractUpdateSchema,
        response: {
          200: contractResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      contract: await updateContract(
        app.deps,
        requireAuth(request),
        request.params.id,
        request.body,
        requestMeta(request),
      ),
    }),
  )

  server.post(
    '/:id/send',
    {
      preHandler: app.requirePermission('contracts'),
      schema: {
        tags: ['Admin'],
        summary: 'ارسال قرارداد برای امضای مشتری',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: contractResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      contract: await sendContract(app.deps, requireAuth(request), request.params.id, requestMeta(request)),
    }),
  )

  server.post(
    '/:id/cancel',
    {
      preHandler: app.requirePermission('contracts'),
      schema: {
        tags: ['Admin'],
        summary: 'لغو قرارداد امضانشده',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: contractResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      contract: await cancelContract(app.deps, requireAuth(request), request.params.id, requestMeta(request)),
    }),
  )

  server.get(
    '/:id/download',
    {
      preHandler: app.requirePermission('contracts'),
      schema: {
        tags: ['Admin'],
        summary: 'دریافت لینک دانلود فایل قرارداد',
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
    async (request) => downloadContractForAdmin(app.deps, requireAuth(request), request.params.id),
  )

  server.post(
    '/:id/regenerate',
    {
      preHandler: app.requirePermission('contracts'),
      schema: {
        tags: ['Admin'],
        summary: 'بازتولید فایل PDF یا HTML قرارداد',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: contractResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          503: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      contract: await regenerateContractDocument(app.deps, requireAuth(request), request.params.id),
    }),
  )
}
