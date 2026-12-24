import { and, desc, eq } from 'drizzle-orm'
import { articles, services } from '../db/schema'
import { escapeHtml } from '../lib/html'
import type { AppDeps } from './context'

export const PUBLIC_STATIC_ROUTES = [
  '/',
  '/services',
  '/portfolio',
  '/pricing',
  '/estimate',
  '/process',
  '/about',
  '/blog',
  '/faq',
  '/contact',
] as const

function siteUrl(deps: AppDeps): string {
  return deps.config.PUBLIC_WEB_URL.replace(/\/+$/, '')
}

export function buildRobotsTxt(deps: AppDeps): string {
  const base = siteUrl(deps)
  if (!deps.config.SEO_INDEXING_ENABLED) {
    return ['User-agent: *', 'Disallow: /', ''].join('\n')
  }
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /account',
    'Disallow: /admin',
    'Disallow: /login',
    'Disallow: /api/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n')
}

function urlEntry(loc: string, lastmod?: string | null, changefreq?: string, priority?: number): string {
  const parts = [`<loc>${escapeHtml(loc)}</loc>`]
  if (lastmod) parts.push(`<lastmod>${escapeHtml(lastmod)}</lastmod>`)
  if (changefreq) parts.push(`<changefreq>${escapeHtml(changefreq)}</changefreq>`)
  if (priority !== undefined) parts.push(`<priority>${priority.toFixed(1)}</priority>`)
  return `<url>${parts.join('')}</url>`
}

export async function buildSitemapXml(deps: AppDeps): Promise<string> {
  if (!deps.config.SEO_INDEXING_ENABLED) {
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n'
  }
  const base = siteUrl(deps)
  const [serviceRows, articleRows] = await Promise.all([
    deps.db.select({ id: services.id, updatedAt: services.updatedAt }).from(services).where(eq(services.active, true)),
    deps.db
      .select({ slug: articles.slug, updatedAt: articles.updatedAt, publishedAt: articles.publishedAt })
      .from(articles)
      .where(eq(articles.status, 'published'))
      .orderBy(desc(articles.publishedAt), desc(articles.createdAt)),
  ])

  const entries: string[] = []
  for (const route of PUBLIC_STATIC_ROUTES) {
    entries.push(urlEntry(`${base}${route === '/' ? '/' : route}`, undefined, undefined, route === '/' ? 1 : 0.8))
  }
  for (const row of serviceRows) {
    entries.push(urlEntry(`${base}/services/${encodeURIComponent(row.id)}`, row.updatedAt.toISOString(), 'weekly', 0.7))
  }
  for (const row of articleRows) {
    entries.push(
      urlEntry(
        `${base}/blog/${encodeURIComponent(row.slug)}`,
        (row.updatedAt ?? row.publishedAt ?? new Date()).toISOString(),
        'monthly',
        0.6,
      ),
    )
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n')
}

export async function listIndexablePaths(deps: AppDeps): Promise<string[]> {
  const [serviceRows, articleRows] = await Promise.all([
    deps.db.select({ id: services.id }).from(services).where(eq(services.active, true)),
    deps.db
      .select({ slug: articles.slug })
      .from(articles)
      .where(and(eq(articles.status, 'published')))
      .orderBy(desc(articles.publishedAt)),
  ])
  return [
    ...PUBLIC_STATIC_ROUTES,
    ...serviceRows.map((row) => `/services/${row.id}`),
    ...articleRows.map((row) => `/blog/${row.slug}`),
  ]
}
