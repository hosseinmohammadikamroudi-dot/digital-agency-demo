import { articleResponseSchema, articlesQuerySchema, articlesResponseSchema, errorResponseSchema } from '@agency/shared'
import type { FastifyInstance } from 'fastify'
import type { ZodTypeProvider } from 'fastify-type-provider-zod'
import { z } from 'zod'
import { getPublishedArticle, listPublishedArticles } from '../services/articles.service'

const slugParamsSchema = z.object({ slug: z.string().trim().min(1).max(160) })

export function registerArticleRoutes(app: FastifyInstance): void {
  const server = app.withTypeProvider<ZodTypeProvider>()

  server.get(
    '/',
    {
      schema: {
        tags: ['Articles'],
        summary: 'فهرست مقالات منتشرشده',
        querystring: articlesQuerySchema,
        response: { 200: articlesResponseSchema },
      },
    },
    async (request) => ({
      items: await listPublishedArticles(app.deps.db, request.query.category),
    }),
  )

  server.get(
    '/:slug',
    {
      schema: {
        tags: ['Articles'],
        summary: 'دریافت مقاله منتشرشده و افزایش بازدید',
        params: slugParamsSchema,
        response: {
          200: articleResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) => ({
      article: await getPublishedArticle(app.deps.db, request.params.slug),
    }),
  )
}
