import type { SeoJsonLd, SeoOptions } from '../hooks/useSeo'

const HOME_DESCRIPTION =
  'از طراحی اختصاصی وب‌سایت تا سئو و بازاریابی دیجیتال؛ مسیر رشد آنلاین کسب‌وکار شما از اینجا شروع می‌شود.'
const DEFAULT_DESCRIPTION =
  'خدمات طراحی وب‌سایت، UI/UX، سئو، تولید محتوا و بازاریابی دیجیتال با فرایند روشن و پیشنهاد متناسب با نیاز پروژه.'

type RouteSeo = {
  title: string
  description?: string
  noindex?: boolean
}

const PAGE_SEO: Record<string, RouteSeo> = {
  '/': { title: 'استودیو دیجیتال | از ایده تا رشد آنلاین', description: HOME_DESCRIPTION },
  '/services': {
    title: 'خدمات دیجیتال | استودیو دیجیتال',
    description:
      'مرور خدمات طراحی وب‌سایت، تجربه کاربری، سئو، تولید محتوا و بازاریابی دیجیتال در استودیو دیجیتال؛ هر خدمت با خروجی و محدوده مشخص.',
  },
  '/portfolio': {
    title: 'نمونه‌کارهای مفهومی | استودیو دیجیتال',
    description: 'نمونه‌کارهای مفهومی طراحی و توسعه برای آشنایی با رویکرد بصری و اجرایی استودیو دیجیتال.',
  },
  '/pricing': {
    title: 'تعرفه خدمات | استودیو دیجیتال',
    description: 'مقایسه پلن‌ها و تعرفه خدمات دیجیتال؛ مبلغ نهایی هر پروژه بر اساس نیازسنجی و دامنه کار مشخص می‌شود.',
  },
  '/estimate': {
    title: 'شروع برآورد پروژه | استودیو دیجیتال',
    description: 'نیازهای پروژه را انتخاب کنید و برآورد اولیه هزینه و زمان را دریافت کنید.',
  },
  '/process': {
    title: 'فرایند همکاری | استودیو دیجیتال',
    description: 'مراحل همکاری از نیازسنجی و طراحی مسیر تا اجرا، تحویل و پشتیبانی را بشناسید.',
  },
  '/about': {
    title: 'درباره ما | استودیو دیجیتال',
    description: 'آشنایی با رویکرد، ارزش‌ها و شیوه همکاری استودیو دیجیتال.',
  },
  '/blog': {
    title: 'وبلاگ و راهنما | استودیو دیجیتال',
    description:
      'راهنماهایی برای شناخت خدمات دیجیتال، انتخاب مسیر مناسب و تصمیم‌گیری آگاهانه درباره طراحی، محتوا و رشد آنلاین.',
  },
  '/faq': {
    title: 'پرسش‌های متداول | استودیو دیجیتال',
    description: 'پاسخ پرسش‌های پرتکرار درباره خدمات، فرایند همکاری، هزینه و زمان‌بندی پروژه.',
  },
  '/contact': {
    title: 'تماس با ما | استودیو دیجیتال',
    description: 'راه‌های ارتباط با استودیو دیجیتال برای مشاوره و شروع پروژه.',
  },
  '/login': { title: 'ورود به حساب | استودیو دیجیتال', noindex: true },
  '/account': { title: 'پنل مشتریان | استودیو دیجیتال', noindex: true },
  '/account/estimates': { title: 'برآوردهای من | استودیو دیجیتال', noindex: true },
  '/account/orders': { title: 'سفارش‌های من | استودیو دیجیتال', noindex: true },
  '/account/projects': { title: 'پروژه‌های من | استودیو دیجیتال', noindex: true },
  '/account/contracts': { title: 'قراردادها | استودیو دیجیتال', noindex: true },
  '/account/invoices': { title: 'فاکتورهای من | استودیو دیجیتال', noindex: true },
  '/account/payments': { title: 'پرداخت‌های من | استودیو دیجیتال', noindex: true },
  '/account/refunds': { title: 'بازپرداخت‌ها | استودیو دیجیتال', noindex: true },
  '/account/files': { title: 'فایل‌های من | استودیو دیجیتال', noindex: true },
  '/account/messages': { title: 'پیام‌های من | استودیو دیجیتال', noindex: true },
  '/account/profile': { title: 'پروفایل مشتری | استودیو دیجیتال', noindex: true },
  '/admin': { title: 'داشبورد مدیریت | استودیو دیجیتال', noindex: true },
  '/admin/customers': { title: 'مدیریت مشتریان | استودیو دیجیتال', noindex: true },
  '/admin/orders': { title: 'مدیریت سفارش‌ها | استودیو دیجیتال', noindex: true },
  '/admin/projects': { title: 'مدیریت پروژه‌ها | استودیو دیجیتال', noindex: true },
  '/admin/contracts': { title: 'مدیریت قراردادها | استودیو دیجیتال', noindex: true },
  '/admin/invoices': { title: 'مدیریت فاکتورها | استودیو دیجیتال', noindex: true },
  '/admin/refunds': { title: 'مدیریت بازپرداخت‌ها | استودیو دیجیتال', noindex: true },
  '/admin/reports': { title: 'گزارش‌ها | استودیو دیجیتال', noindex: true },
  '/admin/audit-logs': { title: 'گزارش ممیزی | استودیو دیجیتال', noindex: true },
  '/admin/services': { title: 'مدیریت خدمات | استودیو دیجیتال', noindex: true },
  '/admin/pricing': { title: 'مدیریت تعرفه‌ها | استودیو دیجیتال', noindex: true },
  '/admin/wizard': { title: 'فرم‌ساز ویزارد | استودیو دیجیتال', noindex: true },
  '/admin/content': { title: 'مدیریت محتوا | استودیو دیجیتال', noindex: true },
  '/admin/roles': { title: 'نقش‌ها و دسترسی‌ها | استودیو دیجیتال', noindex: true },
  '/admin/users': { title: 'مدیریت کاربران | استودیو دیجیتال', noindex: true },
  '/admin/settings': { title: 'تنظیمات مدیریت | استودیو دیجیتال', noindex: true },
}

const DYNAMIC_SEO_PREFIXES = ['/services/', '/portfolio/', '/blog/', '/contracts/verify/', '/account/orders/'] as const

export function hasDynamicSeo(pathname: string): boolean {
  return DYNAMIC_SEO_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

export function homeJsonLd(baseUrl: string): SeoJsonLd {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'استودیو دیجیتال',
      url: baseUrl,
      description: HOME_DESCRIPTION,
      areaServed: 'IR',
      inLanguage: 'fa-IR',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'استودیو دیجیتال',
      url: baseUrl,
      inLanguage: 'fa-IR',
      description: HOME_DESCRIPTION,
    },
  ]
}

/**
 * Returns static metadata for known routes. Dynamic route prefixes return null
 * so their page component can set content-specific SEO (service, article, etc.).
 */
export function getStaticSeo(pathname: string, baseUrl: string): SeoOptions | null {
  if (hasDynamicSeo(pathname)) return null
  const entry = PAGE_SEO[pathname]
  if (entry) {
    return {
      title: entry.title,
      description: entry.description ?? DEFAULT_DESCRIPTION,
      path: pathname,
      noindex: entry.noindex,
      jsonLd: pathname === '/' ? homeJsonLd(baseUrl) : undefined,
    }
  }
  if (pathname.startsWith('/admin')) {
    return {
      title: 'پنل مدیریت | استودیو دیجیتال',
      description: DEFAULT_DESCRIPTION,
      path: pathname,
      noindex: true,
    }
  }
  return {
    title: 'صفحه پیدا نشد | استودیو دیجیتال',
    description: DEFAULT_DESCRIPTION,
    path: pathname,
    noindex: true,
  }
}

export function truncateSeoDescription(value: string, maxLength = 160): string {
  const normalized = value.replace(/\s+/g, ' ').trim()
  if (normalized.length <= maxLength) return normalized
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`
}
