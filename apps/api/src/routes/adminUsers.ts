import {
  adminUserResponseSchema,
  adminUserUpdateSchema,
  adminUsersQuerySchema,
  adminUsersResponseSchema,
  errorResponseSchema,
} from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { requireAuth } from '../lib/http'
import { listAdminUsers, updateAdminUser } from '../services/users.service'

const idParamsSchema = z.object({ id: z.string().uuid() })

export function registerAdminUserRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/',
    {
      preHandler: app.requirePermission('users'),
      schema: {
        tags: ['Admin'],
        summary: 'فهرست کاربران با فیلتر و صفحه‌بندی',
        security: [{ bearerAuth: [] }],
        querystring: adminUsersQuerySchema,
        response: {
          200: adminUsersResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async (request) => listAdminUsers(app.deps.db, request.query),
  )

  server.patch(
    '/:id',
    {
      preHandler: app.requirePermission('users'),
      schema: {
        tags: ['Admin'],
        summary: 'ویرایش نقش، وضعیت و نام کاربر',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        body: adminUserUpdateSchema,
        response: {
          200: adminUserResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      user: await updateAdminUser(app.deps.db, requireAuth(request), request.params.id, request.body),
    }),
  )
}
