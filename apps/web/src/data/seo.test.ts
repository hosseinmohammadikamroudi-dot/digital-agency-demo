import { describe, expect, it } from 'vitest'
import { getStaticSeo, hasDynamicSeo, truncateSeoDescription } from './seo'

describe('SEO helpers', () => {
  it('builds static metadata for known marketing routes and marks panel routes noindex', () => {
    const home = getStaticSeo('/', 'https://agency.example')
    expect(home?.path).toBe('/')
    expect(home?.jsonLd).toBeTruthy()

    const admin = getStaticSeo('/admin/reports', 'https://agency.example')
    expect(admin?.noindex).toBe(true)
    expect(admin?.title).toContain('گزارش‌ها')
  })

  it('returns null for dynamic routes so their page component can set content-specific metadata', () => {
    expect(hasDynamicSeo('/services/seo')).toBe(true)
    expect(hasDynamicSeo('/blog/guide')).toBe(true)
    expect(hasDynamicSeo('/portfolio/brand')).toBe(true)
    expect(getStaticSeo('/services/seo', 'https://agency.example')).toBeNull()
    expect(getStaticSeo('/blog/guide', 'https://agency.example')).toBeNull()
    expect(getStaticSeo('/portfolio/brand', 'https://agency.example')).toBeNull()
  })

  it('truncates long descriptions on word-safe boundaries with an ellipsis', () => {
    const long = 'طراحی '.repeat(80)
    const result = truncateSeoDescription(long, 40)
    expect(result.length).toBeLessThanOrEqual(40)
    expect(result.endsWith('…')).toBe(true)
    expect(truncateSeoDescription('  کوتاه  ')).toBe('کوتاه')
  })
})
