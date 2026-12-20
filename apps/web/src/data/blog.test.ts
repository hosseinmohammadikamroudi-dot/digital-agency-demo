import { describe, expect, it } from 'vitest'
import { articles as staticArticles } from './siteContent'
import { mergeBlogArticles } from './blog'
import type { AdminArticle } from './adminStore'

describe('mergeBlogArticles', () => {
  it('returns built-in published articles when there are no admin overrides', () => {
    const result = mergeBlogArticles(staticArticles, [])
    expect(result).toHaveLength(staticArticles.length)
    expect(result.every((article) => article.source === 'static')).toBe(true)
    expect(result.every((article) => article.status === 'published')).toBe(true)
  })

  it('hides static articles marked as draft or review and applies published overrides', () => {
    const admin: AdminArticle[] = [
      {
        id: 'website-cost-guide',
        title: 'عنوان جدید',
        category: 'دسته جدید',
        status: 'draft',
        updatedAt: '2026-12-19',
        views: 10,
      },
      {
        id: 'custom-design-vs-template',
        title: 'در انتظار',
        category: 'طراحی',
        status: 'review',
        updatedAt: '2026-12-19',
        views: 10,
      },
      {
        id: 'seo-from-day-one',
        title: 'سئو از روز اول',
        category: 'سئو',
        status: 'published',
        updatedAt: '2026-12-19',
        views: 42,
      },
    ]
    const result = mergeBlogArticles(staticArticles, admin)
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({
      slug: 'seo-from-day-one',
      title: 'سئو از روز اول',
      category: 'سئو',
      status: 'published',
      source: 'static',
    })
  })

  it('renders published admin-created articles and hides drafts/review items', () => {
    const admin: AdminArticle[] = [
      { id: 'draft-1', title: 'مقاله پیش‌نویس', category: 'سئو', status: 'draft', updatedAt: '2026-12-19', views: 0 },
      { id: 'review-1', title: 'مقاله در بررسی', category: 'سئو', status: 'review', updatedAt: '2026-12-19', views: 0 },
      {
        id: 'draft-2',
        title: 'راهنمای تازه',
        category: 'بازاریابی دیجیتال',
        status: 'published',
        updatedAt: '2026-12-19',
        views: 5,
        excerpt: 'خلاصه تازه',
        readingTime: '۳ دقیقه',
      },
    ]
    const result = mergeBlogArticles(staticArticles, admin)
    expect(result).toHaveLength(staticArticles.length + 1)
    const created = result.find((article) => article.slug === 'draft-2')
    expect(created).toMatchObject({
      title: 'راهنمای تازه',
      category: 'بازاریابی دیجیتال',
      excerpt: 'خلاصه تازه',
      readingTime: '۳ دقیقه',
      source: 'admin',
      status: 'published',
    })
    expect(created?.sections.length).toBe(1)
    expect(result.some((article) => article.slug === 'draft-1' || article.slug === 'review-1')).toBe(false)
  })

  it('generates fallback summary content for published admin articles without an excerpt', () => {
    const admin: AdminArticle[] = [
      {
        id: 'draft-9',
        title: 'مقاله بدون خلاصه',
        category: 'آموزش',
        status: 'published',
        updatedAt: '2026-12-19',
        views: 0,
      },
    ]
    const created = mergeBlogArticles(staticArticles, admin).find((article) => article.slug === 'draft-9')
    expect(created?.excerpt).toContain('آموزش')
    expect(created?.intro.length).toBeGreaterThan(0)
    expect(created?.sections).toHaveLength(1)
    expect(created?.readingTime).toBe('۲ دقیقه')
  })
})
