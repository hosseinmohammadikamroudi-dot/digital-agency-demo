import { useState } from 'react'
import {
  ArrowLeft,
  ArrowUpLeft,
  BookOpen,
  BriefcaseBusiness,
  CircleDollarSign,
  ClipboardList,
  FolderOpen,
  LayoutDashboard,
  LockKeyhole,
  Moon,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react'
import { PhaseSixQuickTools } from '../components/PhaseSixTools'
import {
  getAdminArticles,
  getAdminQuestions,
  getAdminRoles,
  getAdminServices,
  type AdminArticle,
  type AdminQuestion,
  type AdminRole,
  type AdminService,
} from '../data/adminStore'
import {
  createDemoOrder,
  getDemoOrders,
  persistDemoOrder,
  type DemoOrder,
  type DemoOrderStatus,
} from '../data/demoStore'
import { buildProgressUpdate, buildStatusUpdate } from '../data/orderWorkflow'
import ContentPage from './admin/ContentPage'
import CustomersPage from './admin/CustomersPage'
import Dashboard from './admin/Dashboard'
import OrdersPage from './admin/OrdersPage'
import PricingPage from './admin/PricingPage'
import ProjectsPage from './admin/ProjectsPage'
import RolesPage from './admin/RolesPage'
import ServicesPage from './admin/ServicesPage'
import SettingsPage from './admin/SettingsPage'
import WizardBuilderPage from './admin/WizardBuilderPage'

const navigation = [
  { href: '/admin', label: 'داشبورد', icon: LayoutDashboard },
  { href: '/admin/customers', label: 'مشتریان', icon: Users },
  { href: '/admin/orders', label: 'سفارش‌ها', icon: ClipboardList },
  { href: '/admin/projects', label: 'پروژه‌ها', icon: FolderOpen },
  { href: '/admin/services', label: 'خدمات', icon: BriefcaseBusiness },
  { href: '/admin/pricing', label: 'تعرفه‌ها', icon: CircleDollarSign },
  { href: '/admin/wizard', label: 'فرم‌ساز ویزارد', icon: Sparkles },
  { href: '/admin/content', label: 'محتوا', icon: BookOpen },
  { href: '/admin/roles', label: 'نقش‌ها و دسترسی‌ها', icon: ShieldCheck },
  { href: '/admin/settings', label: 'تنظیمات', icon: Settings },
]

export default function AdminPortal({
  pathname,
  isDark,
  onToggleTheme,
}: {
  pathname: string
  isDark: boolean
  onToggleTheme: () => void
}) {
  const [orders, setOrders] = useState<DemoOrder[]>(() => getDemoOrders())
  const [services, setServices] = useState<AdminService[]>(() => getAdminServices())
  const [questions, setQuestions] = useState<AdminQuestion[]>(() => getAdminQuestions())
  const [articles, setArticles] = useState<AdminArticle[]>(() => getAdminArticles())
  const [roles, setRoles] = useState<AdminRole[]>(() => getAdminRoles())
  const activeItem = navigation.find((item) => item.href === pathname) || navigation[0]

  const refreshOrders = () => setOrders(getDemoOrders())
  const changeStatus = (id: string, status: DemoOrderStatus) => {
    const order = orders.find((item) => item.id === id)
    if (!order) return
    persistDemoOrder(buildStatusUpdate(order, status, new Date().toISOString()))
    refreshOrders()
  }
  const changeProgress = (id: string, progress: number) => {
    const order = orders.find((item) => item.id === id)
    if (!order) return
    persistDemoOrder(buildProgressUpdate(order, progress, new Date().toISOString()))
    refreshOrders()
  }
  const createSampleOrder = () => {
    createDemoOrder({
      business: {
        name: 'فروشگاه نمونه آبی',
        industry: 'فروش آنلاین',
        audience: 'مخاطبان عمومی',
        goal: 'راه‌اندازی فروشگاه آزمایشی برای نمایش پنل',
        currentSite: 'ندارد',
        notes: 'این سفارش به‌صورت داده آزمایشی توسط مدیر ایجاد شده است.',
      },
      services: ['طراحی و توسعه وب‌سایت', 'طراحی UI/UX', 'سئو'],
      lineItems: [
        { id: 'web-design', label: 'طراحی و توسعه وب‌سایت', amount: 18_000_000 },
        { id: 'ui-ux', label: 'طراحی UI/UX', amount: 9_000_000 },
        { id: 'seo', label: 'سئو', amount: 6_500_000 },
        { id: 'package-discount', label: 'تخفیف بسته چندخدمتی نمایشی', amount: -2_345_000 },
      ],
      total: 31_155_000,
      monthly: 6_500_000,
      plan: 'حرفه‌ای',
      budget: 'flexible',
      urgency: 'normal',
    })
    refreshOrders()
  }

  const page =
    pathname === '/admin/customers' ? (
      <CustomersPage orders={orders} />
    ) : pathname === '/admin/orders' ? (
      <OrdersPage orders={orders} questions={questions} onChange={changeStatus} />
    ) : pathname === '/admin/projects' ? (
      <ProjectsPage orders={orders} onProgress={changeProgress} />
    ) : pathname === '/admin/services' ? (
      <ServicesPage services={services} setServices={setServices} />
    ) : pathname === '/admin/pricing' ? (
      <PricingPage services={services} setServices={setServices} />
    ) : pathname === '/admin/wizard' ? (
      <WizardBuilderPage questions={questions} setQuestions={setQuestions} services={services} />
    ) : pathname === '/admin/content' ? (
      <ContentPage articles={articles} setArticles={setArticles} />
    ) : pathname === '/admin/roles' ? (
      <RolesPage roles={roles} setRoles={setRoles} />
    ) : pathname === '/admin/settings' ? (
      <SettingsPage />
    ) : (
      <Dashboard orders={orders} onSeed={createSampleOrder} />
    )

  return (
    <section className="portal-section admin-section">
      <div className="container admin-container">
        <div className="admin-topbar">
          <a className="admin-brand" href="/admin">
            <span className="brand-mark">
              <span />
            </span>
            <span>
              <strong>استودیو دیجیتال</strong>
              <small>پنل مدیریت</small>
            </span>
          </a>
          <div className="admin-top-actions">
            <PhaseSixQuickTools />
            <span className="admin-environment">
              <i /> محیط نمایشی
            </span>
            <button className="icon-button" onClick={onToggleTheme} aria-label="تغییر تم">
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <a className="admin-site-link" href="/">
              <ArrowLeft size={15} /> مشاهده وب‌سایت
            </a>
          </div>
        </div>
        <div className="portal-topline admin-welcome">
          <div>
            <span className="eyebrow">
              <i className="eyebrow-dot" />
              ADMINISTRATION / WORKSPACE
            </span>
            <h1>فضای مدیریت</h1>
            <p>مدیریت مشتریان، سفارش‌ها و عملیات استودیو در یک محیط یکپارچه.</p>
          </div>
          <div className="admin-top-user">
            <span>
              <Users size={18} />
            </span>
            <div>
              <strong>مدیر کل</strong>
              <small>حساب نمایشی</small>
            </div>
          </div>
        </div>
        <div className="portal-layout admin-layout">
          <aside className="portal-sidebar admin-sidebar">
            <div className="portal-user-card">
              <span className="portal-avatar">
                <ShieldCheck size={22} />
              </span>
              <div>
                <strong>مدیر کل</strong>
                <small>Administrator</small>
              </div>
              <span className="admin-online-dot" />
            </div>
            <nav className="portal-nav admin-nav" aria-label="منوی مدیریت">
              {navigation.map((item) => {
                const Icon = item.icon
                const active = item.href === pathname
                return (
                  <a href={item.href} className={active ? 'active' : ''} key={item.href}>
                    <Icon size={17} />
                    <span>{item.label}</span>
                    {active && <i />}
                  </a>
                )
              })}
            </nav>
            <a className="portal-back-site" href="/">
              <ArrowUpLeft size={15} /> بازگشت به وب‌سایت
            </a>
          </aside>
          <main id="main-content" className="portal-content admin-content" aria-label={activeItem.label}>
            {page}
          </main>
        </div>
        <footer className="admin-footer">
          <span>© استودیو دیجیتال · نسخه نمایشی مدیریت</span>
          <span>
            <LockKeyhole size={13} /> بدون احراز هویت واقعی
          </span>
        </footer>
      </div>
    </section>
  )
}
