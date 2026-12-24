import {
  contractListQuerySchema,
  contractResponseSchema,
  contractSignConfirmSchema,
  contractSignOtpRequestSchema,
  contractSignOtpResponseSchema,
  contractSignResponseSchema,
  contractVerifyResponseSchema,
  contractsListResponseSchema,
  errorResponseSchema,
  fileDownloadResponseSchema,
} from '@agency/shared'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { requireAuth } from '../lib/http'
import {
  confirmContractSign,
  downloadContractForAuth,
  getContractForAuth,
  listContractsForCustomer,
  requestContractSignOtp,
  verifyContractByHash,
} from '../services/contract.service'

const idParamsSchema = z.object({ id: z.string().uuid() })
const hashParamsSchema = z.object({ hash: z.string().trim().min(1).max(128) })

function requestMeta(request: FastifyRequest): { ip?: string; userAgent?: string } {
  return {
    ip: request.ip,
    userAgent: typeof request.headers['user-agent'] === 'string' ? request.headers['user-agent'] : undefined,
  }
}

export function registerContractRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/verify/:hash',
    {
      config: {
        rateLimit: {
          max: app.deps.config.VERIFY_RATE_LIMIT_MAX,
          timeWindow: '1 minute',
          keyGenerator: (request) => `verify:${request.ip}`,
        },
      },
      schema: {
        tags: ['Contracts'],
        summary: 'اعتبارسنجی عمومی قرارداد امضاشده با اثر انگشت محتوا',
        params: hashParamsSchema,
        response: { 200: contractVerifyResponseSchema },
      },
    },
    async (request) => verifyContractByHash(app.deps, request.params.hash),
  )

  server.get(
    '/',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Contracts'],
        summary: 'فهرست قراردادهای مشتری',
        security: [{ bearerAuth: [] }],
        querystring: contractListQuerySchema,
        response: {
          200: contractsListResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request) => listContractsForCustomer(app.deps, requireAuth(request), request.query),
  )

  server.get(
    '/:id',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Contracts'],
        summary: 'جزئیات قرارداد همراه با رویدادها و رهگیری امضا',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: contractResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      contract: await getContractForAuth(app.deps, requireAuth(request), request.params.id),
    }),
  )

  server.get(
    '/:id/download',
    {
      preHandler: app.authenticate,
      schema: {
        tags: ['Contracts'],
        summary: 'دریافت لینک دانلود PDF یا HTML قابل چاپ قرارداد',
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
    async (request) => downloadContractForAuth(app.deps, requireAuth(request), request.params.id),
  )

  server.post(
    '/:id/sign/otp',
    {
      preHandler: app.authenticate,
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '1 hour',
          keyGenerator: (request) => `sign-otp:${request.auth?.user.id ?? request.ip}`,
        },
      },
      schema: {
        tags: ['Contracts'],
        summary: 'درخواست کد تأیید پیامکی برای امضای الکترونیکی قرارداد',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        body: contractSignOtpRequestSchema,
        response: {
          200: contractSignOtpResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
          429: errorResponseSchema,
        },
      },
    },
    async (request) =>
      requestContractSignOtp(app.deps, requireAuth(request), request.params.id, request.body, requestMeta(request)),
  )

  server.post(
    '/:id/sign/confirm',
    {
      preHandler: app.authenticate,
      config: {
        rateLimit: {
          max: 20,
          timeWindow: '1 hour',
          keyGenerator: (request) => `sign-confirm:${request.auth?.user.id ?? request.ip}`,
        },
      },
      schema: {
        tags: ['Contracts'],
        summary: 'تأیید کد پیامکی و ثبت امضای الکترونیکی ساده قرارداد',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        body: contractSignConfirmSchema,
        response: {
          200: contractSignResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
          429: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      contract: await confirmContractSign(
        app.deps,
        requireAuth(request),
        request.params.id,
        request.body,
        requestMeta(request),
      ),
    }),
  )
}
