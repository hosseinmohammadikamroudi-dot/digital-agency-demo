import { getEffectiveQuestions, getEffectiveServices, type PricingQuestion, type ServicePricing } from './pricing'

export type AdminService = ServicePricing
export type AdminQuestion = PricingQuestion

export type AdminArticle = {
  id: string
  title: string
  category: string
  status: 'published' | 'draft' | 'review'
  updatedAt: string
  views: number
  excerpt?: string
  readingTime?: string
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

const defaultArticles: AdminArticle[] = [
  {
    id: 'website-cost-guide',
    title: 'هزینه طراحی سایت چگونه مشخص می‌شود؟',
    category: 'راهنمای خرید',
    status: 'published',
    updatedAt: '2026-12-10',
    views: 1280,
  },
  {
    id: 'custom-design-vs-template',
    title: 'طراحی اختصاصی یا قالب آماده؛ کدام مناسب‌تر است؟',
    category: 'طراحی و توسعه',
    status: 'published',
    updatedAt: '2026-12-08',
    views: 940,
  },
  {
    id: 'seo-from-day-one',
    title: 'سئو از روز اول یعنی چه؟',
    category: 'سئو و محتوا',
    status: 'published',
    updatedAt: '2026-12-04',
    views: 720,
  },
]

const defaultRoles: AdminRole[] = [
  {
    id: 'super-admin',
    label: 'مدیر کل',
    description: 'دسترسی کامل به همه بخش‌ها',
    permissions: [
      'dashboard',
      'customers',
      'orders',
      'projects',
      'services',
      'pricing',
      'wizard',
      'content',
      'roles',
      'settings',
    ],
  },
  {
    id: 'sales-manager',
    label: 'مدیر فروش',
    description: 'پیگیری سرنخ‌ها، مشتریان و سفارش‌ها',
    permissions: ['dashboard', 'customers', 'orders', 'pricing'],
  },
  {
    id: 'project-manager',
    label: 'مدیر پروژه',
    description: 'مدیریت پروژه‌ها، مراحل و ارتباط با مشتری',
    permissions: ['dashboard', 'customers', 'orders', 'projects'],
  },
  {
    id: 'seo-specialist',
    label: 'کارشناس سئو',
    description: 'دسترسی به محتوای مرتبط و اطلاعات پروژه',
    permissions: ['dashboard', 'projects', 'content'],
  },
  {
    id: 'content-manager',
    label: 'مدیر محتوا',
    description: 'مدیریت مقالات و محتوای سایت',
    permissions: ['dashboard', 'content'],
  },
  {
    id: 'support-agent',
    label: 'کارشناس پشتیبانی',
    description: 'مشاهده مشتریان و پیگیری درخواست‌ها',
    permissions: ['dashboard', 'customers', 'orders', 'projects'],
  },
]

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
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
  return getEffectiveServices(read<unknown>(keys.services, null))
}
export function saveAdminServices(value: AdminService[]): boolean {
  return write(keys.services, value)
}
export function getAdminQuestions(): AdminQuestion[] {
  return getEffectiveQuestions(read<unknown>(keys.questions, null))
}
export function saveAdminQuestions(value: AdminQuestion[]): boolean {
  return write(keys.questions, value)
}
export function getAdminArticles(): AdminArticle[] {
  const value = read<unknown>(keys.articles, null)
  return Array.isArray(value) ? (value as AdminArticle[]) : defaultArticles
}
export function saveAdminArticles(value: AdminArticle[]): boolean {
  return write(keys.articles, value)
}
export function getAdminRoles(): AdminRole[] {
  const value = read<unknown>(keys.roles, null)
  return Array.isArray(value) ? (value as AdminRole[]) : defaultRoles
}
export function saveAdminRoles(value: AdminRole[]): boolean {
  return write(keys.roles, value)
}

export const adminPermissionLabels: Record<string, string> = {
  dashboard: 'داشبورد',
  customers: 'مشتریان',
  orders: 'سفارش‌ها',
  projects: 'پروژه‌ها',
  services: 'خدمات',
  pricing: 'تعرفه‌ها',
  wizard: 'فرم‌ساز ویزارد',
  content: 'محتوا',
  roles: 'نقش‌ها و دسترسی‌ها',
  settings: 'تنظیمات',
}
