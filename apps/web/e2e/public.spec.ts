import { expect, test } from '@playwright/test'

test.describe('صفحات عمومی، سئوی پویا و فایل‌های خزش', () => {
  test('صفحه اصلی عنوان، توضیحات، canonical و JSON-LD دارد', async ({ page }) => {
    await page.goto('/')

    await expect(page).toHaveTitle(/استودیو دیجیتال/)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /طراحی اختصاصی/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/$/)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow')

    const jsonLd = page.locator('script#seo-jsonld')
    await expect(jsonLd).toBeAttached()
    const jsonLdBody = (await jsonLd.textContent()) ?? ''
    expect(jsonLdBody).toContain('"@type":"Organization"')
    expect(jsonLdBody).toContain('"@type":"WebSite"')
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  })

  test('صفحه خدمت پویا متادیتای اختصاصی و JSON-LD نوع Service دریافت می‌کند', async ({ page }) => {
    await page.goto('/services/web-design')

    await expect(page).toHaveTitle(/طراحی و توسعه وب‌سایت/)
    const jsonLd = page.locator('script#seo-jsonld')
    await expect(jsonLd).toBeAttached()
    expect((await jsonLd.textContent()) ?? '').toContain('"@type":"Service"')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/services\/web-design$/)
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  })

  test('مسیر ناشناخته صفحه ۴۰۴ با noindex نمایش می‌دهد', async ({ page }) => {
    await page.goto('/this-route-does-not-exist')

    await expect(page.getByRole('heading', { name: 'این صفحه پیدا نشد.' })).toBeVisible()
    await expect(page).toHaveTitle(/صفحه پیدا نشد/)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
  })

  test('robots.txt و sitemap.xml از طریق پروکسی وب سرو می‌شوند', async ({ request }) => {
    const robots = await request.get('/robots.txt')
    expect(robots.ok()).toBeTruthy()
    expect(robots.headers()['content-type']).toContain('text/plain')
    const robotsBody = await robots.text()
    expect(robotsBody).toContain('Sitemap:')
    expect(robotsBody).toContain('/sitemap.xml')

    const sitemap = await request.get('/sitemap.xml')
    expect(sitemap.ok()).toBeTruthy()
    expect(sitemap.headers()['content-type']).toContain('xml')
    const sitemapBody = await sitemap.text()
    expect(sitemapBody).toContain('<urlset')
    expect(sitemapBody).toContain('/services')
  })
})
