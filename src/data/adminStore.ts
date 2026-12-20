export type AdminService = {
  id: string
  label: string
  category: string
  description: string
  basePrice: number
  billing: 'project' | 'monthly'
  active: boolean
}

export type AdminQuestion = {
  id: string
  serviceId: string
  label: string
  type: 'select' | 'number' | 'text'
  options: string[]
  min?: number
  max?: number
  required: boolean
  active: boolean
}

export type AdminArticle = {
  id: string
  title: string
  category: string
  status: 'published' | 'draft' | 'review'
  updatedAt: string
  views: number
}

export type AdminRole = {
  id: string
  label: string
  description: string
  permissions: string[]
}

const keys = {
  services: 'agency-admin-services',
  questions: 'agency-admin-questions',
  articles: 'agency-admin-articles',
  roles: 'agency-admin-roles',
}

const defaultServices: AdminService[] = [
  { id: 'web-design', label: 'طراحی و توسعه سایت', category: 'طراحی و توسعه', description: 'طراحی اختصاصی و پیاده‌سازی وب‌سایت', basePrice: 18_000_000, billing: 'project', active: true },
  { id: 'ui-ux', label: 'طراحی UI/UX', category: 'طراحی و توسعه', description: 'تحقیق، تجربه کاربری و طراحی رابط', basePrice: 9_000_000, billing: 'project', active: true },
  { id: 'seo', label: 'سئو', category: 'رشد دیجیتال', description: 'بهینه‌سازی فنی، داخلی و استراتژی محتوا', basePrice: 6_500_000, billing: 'monthly', active: true },
  { id: 'content', label: 'تولید محتوا', category: 'رشد دیجیتال', description: 'تولید و بارگذاری محتوای متنی', basePrice: 1_800_000, billing: 'monthly', active: true },
  { id: 'marketing', label: 'بازاریابی دیجیتال', category: 'رشد دیجیتال', description: 'مدیریت کمپین و کانال‌های بازاریابی', basePrice: 7_500_000, billing: 'monthly', active: true },
  { id: 'support', label: 'پشتیبانی', category: 'خدمات پس از تحویل', description: 'نگهداری فنی و پشتیبانی محتوایی', basePrice: 2_500_000, billing: 'monthly', active: true },
  { id: 'training', label: 'آموزش', category: 'خدمات پس از تحویل', description: 'جلسات آموزش و انتقال دانش', basePrice: 1_200_000, billing: 'project', active: true },
]

const defaultQuestions: AdminQuestion[] = [
  { id: 'siteType', serviceId: 'web-design', label: 'نوع وب‌سایت', type: 'select', options: ['شرکتی و معرفی', 'فروشگاهی', 'آموزشی', 'رزرو و نوبت‌دهی', 'سامانه اختصاصی'], required: true, active: true },
  { id: 'pageCount', serviceId: 'web-design', label: 'تعداد صفحات یا الگوهای اصلی', type: 'number', options: [], min: 3, max: 80, required: true, active: true },
  { id: 'complexity', serviceId: 'web-design', label: 'سطح امکانات', type: 'select', options: ['پایه', 'متوسط', 'پیشرفته'], required: true, active: true },
  { id: 'roles', serviceId: 'web-design', label: 'نقش‌های کاربری', type: 'select', options: ['فقط مدیر', 'مدیر و کاربر', 'چند نقش با دسترسی متفاوت'], required: true, active: true },
  { id: 'designScope', serviceId: 'ui-ux', label: 'دامنه طراحی', type: 'select', options: ['وب‌سایت', 'اپلیکیشن', 'داشبورد و پنل', 'محصول چندبخشی'], required: true, active: true },
  { id: 'screenCount', serviceId: 'ui-ux', label: 'تعداد صفحات یا صفحه‌الگوها', type: 'number', options: [], min: 2, max: 100, required: true, active: true },
  { id: 'prototype', serviceId: 'ui-ux', label: 'نمونه اولیه تعاملی', type: 'select', options: ['نیاز ندارم', 'نمونه اولیه ساده', 'پروتوتایپ کامل'], required: true, active: true },
  { id: 'seoSize', serviceId: 'seo', label: 'اندازه وب‌سایت', type: 'select', options: ['کمتر از ۲۰ صفحه', '۲۰ تا ۱۰۰ صفحه', 'بیش از ۱۰۰ صفحه'], required: true, active: true },
  { id: 'seoScope', serviceId: 'seo', label: 'دامنه رقابت', type: 'select', options: ['محلی', 'ملی', 'رقابت بالا یا چندمنطقه‌ای'], required: true, active: true },
  { id: 'seoDuration', serviceId: 'seo', label: 'مدت همکاری اولیه', type: 'select', options: ['یک ماه', 'سه ماه', 'شش ماه'], required: true, active: true },
]

const defaultArticles: AdminArticle[] = [
  { id: 'website-cost-guide', title: 'هزینه طراحی سایت چگونه مشخص می‌شود؟', category: 'راهنمای خرید', status: 'published', updatedAt: '2026-12-10', views: 1280 },
  { id: 'custom-design-vs-template', title: 'طراحی اختصاصی یا قالب آماده؛ کدام مناسب‌تر است؟', category: 'طراحی و توسعه', status: 'published', updatedAt: '2026-12-08', views: 940 },
  { id: 'seo-from-day-one', title: 'سئو از روز اول یعنی چه؟', category: 'سئو و محتوا', status: 'published', updatedAt: '2026-12-04', views: 720 },
]

const defaultRoles: AdminRole[] = [
  { id: 'super-admin', label: 'مدیر کل', description: 'دسترسی کامل به همه بخش‌ها', permissions: ['dashboard', 'customers', 'orders', 'projects', 'services', 'pricing', 'wizard', 'content', 'roles', 'settings'] },
  { id: 'sales-manager', label: 'مدیر فروش', description: 'پیگیری سرنخ‌ها، مشتریان و سفارش‌ها', permissions: ['dashboard', 'customers', 'orders', 'pricing'] },
  { id: 'project-manager', label: 'مدیر پروژه', description: 'مدیریت پروژه‌ها، مراحل و ارتباط با مشتری', permissions: ['dashboard', 'customers', 'orders', 'projects'] },
  { id: 'seo-specialist', label: 'کارشناس سئو', description: 'دسترسی به محتوای مرتبط و اطلاعات پروژه', permissions: ['dashboard', 'projects', 'content'] },
  { id: 'content-manager', label: 'مدیر محتوا', description: 'مدیریت مقالات و محتوای سایت', permissions: ['dashboard', 'content'] },
  { id: 'support-agent', label: 'کارشناس پشتیبانی', description: 'مشاهده مشتریان و پیگیری درخواست‌ها', permissions: ['dashboard', 'customers', 'orders', 'projects'] },
]

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) as T : fallback
  } catch {
    return fallback
  }
}

function write<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    window.dispatchEvent(new Event('agency-demo-data-changed'))
    return true
  } catch {
    return false
  }
}

export function getAdminServices(): AdminService[] {
  return read(keys.services, defaultServices)
}
export function saveAdminServices(value: AdminService[]): boolean {
  return write(keys.services, value)
}
export function getAdminQuestions(): AdminQuestion[] {
  return read(keys.questions, defaultQuestions)
}
export function saveAdminQuestions(value: AdminQuestion[]): boolean {
  return write(keys.questions, value)
}
export function getAdminArticles(): AdminArticle[] {
  return read(keys.articles, defaultArticles)
}
export function saveAdminArticles(value: AdminArticle[]): boolean {
  return write(keys.articles, value)
}
export function getAdminRoles(): AdminRole[] {
  return read(keys.roles, defaultRoles)
}
export function saveAdminRoles(value: AdminRole[]): boolean {
  return write(keys.roles, value)
}

export const adminPermissionLabels: Record<string, string> = {
  dashboard: 'داشبورد', customers: 'مشتریان', orders: 'سفارش‌ها', projects: 'پروژه‌ها',
  services: 'خدمات', pricing: 'تعرفه‌ها', wizard: 'فرم‌ساز ویزارد', content: 'محتوا',
  roles: 'نقش‌ها و دسترسی‌ها', settings: 'تنظیمات',
}
