import {
  articleCreateSchema,
  articleResponseSchema,
  articleUpdateSchema,
  articlesResponseSchema,
  deleteResponseSchema,
  errorResponseSchema,
} from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { createArticle, deleteArticle, listAdminArticles, updateArticle } from '../services/articles.service'

const idParamsSchema = z.object({ id: z.string().trim().min(1).max(120) })

export function registerAdminArticleRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/',
    {
      preHandler: app.requirePermission('content'),
      schema: {
        tags: ['Admin'],
        summary: 'فهرست همه مقالات (مدیریت)',
        security: [{ bearerAuth: [] }],
        response: {
          200: articlesResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
        },
      },
    },
    async () => ({ items: await listAdminArticles(app.deps.db) }),
  )

  server.post(
    '/',
    {
      preHandler: app.requirePermission('content'),
      schema: {
        tags: ['Admin'],
        summary: 'ایجاد مقاله جدید',
        security: [{ bearerAuth: [] }],
        body: articleCreateSchema,
        response: {
          201: articleResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const article = await createArticle(app.deps.db, request.body)
      return reply.code(201).send({ article })
    },
  )

  server.patch(
    '/:id',
    {
      preHandler: app.requirePermission('content'),
      schema: {
        tags: ['Admin'],
        summary: 'ویرایش مقاله',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        body: articleUpdateSchema,
        response: {
          200: articleResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      article: await updateArticle(app.deps.db, request.params.id, request.body),
    }),
  )

  server.delete(
    '/:id',
    {
      preHandler: app.requirePermission('content'),
      schema: {
        tags: ['Admin'],
        summary: 'حذف مقاله',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        response: {
          200: deleteResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => {
      await deleteArticle(app.deps.db, request.params.id)
      return { ok: true as const }
    },
  )
}
