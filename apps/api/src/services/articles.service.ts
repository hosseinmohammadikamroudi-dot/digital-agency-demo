import { randomUUID } from 'node:crypto'
import { and, desc, eq, ne, sql } from 'drizzle-orm'
import type { z } from 'zod'
import type { ArticleCreateInput, ArticleUpdateInput, articleSchema } from '@agency/shared'
import type { Database } from '../db/client'
import { articles, type ArticleRow } from '../db/schema'
import { ConflictError, NotFoundError } from '../lib/errors'

export type ArticleDto = z.infer<typeof articleSchema>

function toArticleDto(row: ArticleRow): ArticleDto {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    status: row.status,
    excerpt: row.excerpt,
    readingTime: row.readingTime,
    body: Array.isArray(row.body) ? row.body : [],
    views: row.views,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export async function listPublishedArticles(db: Database, category?: string): Promise<ArticleDto[]> {
  const conditions = [eq(articles.status, 'published')]
  if (category) conditions.push(eq(articles.category, category))
  const rows = await db
    .select()
    .from(articles)
    .where(and(...conditions))
    .orderBy(desc(articles.publishedAt), desc(articles.createdAt))
  return rows.map(toArticleDto)
}

export async function getPublishedArticle(db: Database, slug: string): Promise<ArticleDto> {
  const [updated] = await db
    .update(articles)
    .set({ views: sql`${articles.views} + 1` })
    .where(and(eq(articles.slug, slug), eq(articles.status, 'published')))
    .returning()
  if (!updated) {
    throw new NotFoundError('مقاله موردنظر پیدا نشد.')
  }
  return toArticleDto(updated)
}

export async function listAdminArticles(db: Database): Promise<ArticleDto[]> {
  const rows = await db.select().from(articles).orderBy(desc(articles.updatedAt), desc(articles.createdAt))
  return rows.map(toArticleDto)
}

async function ensureSlugAvailable(db: Database, slug: string, exceptId?: string): Promise<void> {
  const conditions = [eq(articles.slug, slug)]
  if (exceptId) conditions.push(ne(articles.id, exceptId))
  const [existing] = await db
    .select({ id: articles.id })
    .from(articles)
    .where(and(...conditions))
    .limit(1)
  if (existing) {
    throw new ConflictError('article_slug_taken', 'نامک مقاله قبلاً استفاده شده است.')
  }
}

export async function createArticle(db: Database, input: ArticleCreateInput): Promise<ArticleDto> {
  const slug = input.slug ?? `article-${randomUUID().slice(0, 8)}`
  await ensureSlugAvailable(db, slug)
  const now = new Date()
  const [created] = await db
    .insert(articles)
    .values({
      id: `article-${randomUUID().slice(0, 12)}`,
      slug,
      title: input.title,
      category: input.category,
      status: input.status,
      excerpt: input.excerpt ?? null,
      readingTime: input.readingTime ?? null,
      body: input.body,
      publishedAt: input.status === 'published' ? now : null,
    })
    .returning()
  return toArticleDto(created)
}

export async function updateArticle(db: Database, id: string, input: ArticleUpdateInput): Promise<ArticleDto> {
  const [existing] = await db.select().from(articles).where(eq(articles.id, id)).limit(1)
  if (!existing) {
    throw new NotFoundError('مقاله موردنظر پیدا نشد.')
  }
  if (input.slug !== undefined && input.slug !== existing.slug) {
    await ensureSlugAvailable(db, input.slug, id)
  }

  const now = new Date()
  const updates: Partial<typeof articles.$inferInsert> = { updatedAt: now }
  if (input.title !== undefined) updates.title = input.title
  if (input.slug !== undefined) updates.slug = input.slug
  if (input.category !== undefined) updates.category = input.category
  if (input.status !== undefined) {
    updates.status = input.status
    if (input.status === 'published' && !existing.publishedAt) updates.publishedAt = now
  }
  if (input.excerpt !== undefined) updates.excerpt = input.excerpt
  if (input.readingTime !== undefined) updates.readingTime = input.readingTime
  if (input.body !== undefined) updates.body = input.body

  const [updated] = await db.update(articles).set(updates).where(eq(articles.id, id)).returning()
  return toArticleDto(updated)
}

export async function deleteArticle(db: Database, id: string): Promise<void> {
  const [deleted] = await db.delete(articles).where(eq(articles.id, id)).returning({ id: articles.id })
  if (!deleted) {
    throw new NotFoundError('مقاله موردنظر پیدا نشد.')
  }
}
