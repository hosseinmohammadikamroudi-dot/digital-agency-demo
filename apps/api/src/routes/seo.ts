import type { FastifyInstance } from 'fastify'
import { buildRobotsTxt, buildSitemapXml } from '../services/seo.service'

export function registerSeoRoutes(app: FastifyInstance): void {
  app.get(
    '/robots.txt',
    {
      schema: {
        tags: ['SEO'],
        summary: 'فایل robots.txt پویا بر اساس تنظیمات ایندکس',
      },
    },
    async (_request, reply) => {
      return reply.type('text/plain; charset=utf-8').send(buildRobotsTxt(app.deps))
    },
  )

  app.get(
    '/sitemap.xml',
    {
      schema: {
        tags: ['SEO'],
        summary: 'نقشه سایت XML شامل مسیرهای عمومی، خدمات فعال و مقالات منتشرشده',
      },
    },
    async (_request, reply) => {
      return reply.type('application/xml; charset=utf-8').send(await buildSitemapXml(app.deps))
    },
  )
}
