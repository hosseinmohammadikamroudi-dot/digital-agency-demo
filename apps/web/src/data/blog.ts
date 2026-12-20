import { articles as staticArticles } from './siteContent'
import { getAdminArticles, type AdminArticle } from './adminStore'

export type BlogSection = { heading: string; body: string }

export type BlogArticle = {
  slug: string
  title: string
  category: string
  readingTime: string
  excerpt: string
  intro: string
  sections: BlogSection[]
  source: 'static' | 'admin'
  status: AdminArticle['status']
  updatedAt?: string
  views?: number
}

/**
 * Combines the built-in marketing articles with the admin content list.
 * Only published items are public. Admin-created entries without a full body
 * still render using their excerpt/summary so publishing from the panel works.
 */
export function mergeBlogArticles(staticList: typeof staticArticles, adminArticles: AdminArticle[]): BlogArticle[] {
  const adminById = new Map(adminArticles.map((article) => [article.id, article]))
  const merged: BlogArticle[] = []
  const staticSlugs = new Set<string>()

  for (const base of staticList) {
    staticSlugs.add(base.slug)
    const setting = adminById.get(base.slug)
    const status = setting?.status ?? 'published'
    if (status !== 'published') continue
    merged.push({
      slug: base.slug,
      title: setting?.title?.trim() || base.title,
      category: setting?.category?.trim() || base.category,
      readingTime: base.readingTime,
      excerpt: base.excerpt,
      intro: base.intro,
      sections: base.sections,
      source: 'static',
      status,
      updatedAt: setting?.updatedAt,
      views: setting?.views,
    })
  }

  for (const admin of adminArticles) {
    if (staticSlugs.has(admin.id) || admin.status !== 'published') continue
    const title = admin.title.trim() || 'مقاله بدون عنوان'
    const category = admin.category.trim() || 'یادداشت'
    const excerpt = admin.excerpt?.trim() || `یادداشت کوتاهی در دسته «${category}» که از پنل مدیریت منتشر شده است.`
    const intro =
      admin.excerpt?.trim() ||
      'این مقاله از پنل مدیریت ثبت و منتشر شده است؛ متن تکمیلی آن هنوز در نسخه نمایشی نوشته نشده است.'
    merged.push({
      slug: admin.id,
      title,
      category,
      readingTime: admin.readingTime?.trim() || '۲ دقیقه',
      excerpt,
      intro,
      sections: [{ heading: 'خلاصه یادداشت', body: intro }],
      source: 'admin',
      status: admin.status,
      updatedAt: admin.updatedAt,
      views: admin.views,
    })
  }

  return merged
}

export function getBlogArticles(): BlogArticle[] {
  return mergeBlogArticles(staticArticles, getAdminArticles())
}

export function getBlogArticle(slug: string): BlogArticle | undefined {
  return getBlogArticles().find((article) => article.slug === slug)
}
