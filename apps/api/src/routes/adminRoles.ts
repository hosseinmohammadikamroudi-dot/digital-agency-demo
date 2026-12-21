import {
  deleteResponseSchema,
  errorResponseSchema,
  roleCreateSchema,
  roleResponseSchema,
  roleUpdateSchema,
  rolesResponseSchema,
} from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { createRole, deleteRole, listRoles, updateRole } from '../services/roles.service'

const idParamsSchema = z.object({ id: z.string().trim().min(1).max(40) })

export function registerAdminRoleRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/',
    {
      preHandler: app.requireAnyPermission('roles', 'users'),
      schema: {
        tags: ['Admin'],
        summary: 'فهرست نقش‌ها و دسترسی‌ها',
        security: [{ bearerAuth: [] }],
        response: {
          200: rolesResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async () => ({ items: await listRoles(app.deps.db) }),
  )

  server.post(
    '/',
    {
      preHandler: app.requirePermission('roles'),
      schema: {
        tags: ['Admin'],
        summary: 'ایجاد نقش سفارشی',
        security: [{ bearerAuth: [] }],
        body: roleCreateSchema,
        response: {
          201: roleResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const role = await createRole(app.deps.db, request.body)
      return reply.code(201).send({ role })
    },
  )

  server.patch(
    '/:id',
    {
      preHandler: app.requirePermission('roles'),
      schema: {
        tags: ['Admin'],
        summary: 'ویرایش نقش و دسترسی‌ها',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        body: roleUpdateSchema,
        response: {
          200: roleResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      role: await updateRole(app.deps.db, request.params.id, request.body),
    }),
  )

  server.delete(
    '/:id',
    {
      preHandler: app.requirePermission('roles'),
      schema: {
        tags: ['Admin'],
        summary: 'حذف نقش سفارشی',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: deleteResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request) => {
      await deleteRole(app.deps.db, request.params.id)
      return { ok: true as const }
    },
  )
}
