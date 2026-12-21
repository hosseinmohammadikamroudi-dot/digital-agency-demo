import { useMemo, useState, type ReactNode } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpLeft,
  BookOpen,
  BriefcaseBusiness,
  CircleDollarSign,
  ClipboardList,
  FolderOpen,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Moon,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react'
import type { OrderStatus } from '@agency/shared'
import { useAuth } from '../auth/useAuth'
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
import { toPortalOrder } from '../data/portalOrder'
import { statusForProgress } from '../data/orderWorkflow'
import { useCatalog } from '../hooks/useCatalog'
import { useConfirmPayment, useOrders, useUpdateOrderStatus } from '../hooks/useOrders'
import { toApiError } from '../lib/api/client'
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
  const { user, logout } = useAuth()
  const ordersQuery = useOrders()
  const catalogQuery = useCatalog()
  const updateStatus = useUpdateOrderStatus()
  const confirmPayment = useConfirmPayment()
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null)
  const [pendingPaymentId, setPendingPaymentId] = useState<string | null>(null)

  const [services, setServices] = useState<AdminService[]>(() => getAdminServices())
  const [questions, setQuestions] = useState<AdminQuestion[]>(() => getAdminQuestions())
  const [articles, setArticles] = useState<AdminArticle[]>(() => getAdminArticles())
  const [roles, setRoles] = useState<AdminRole[]>(() => getAdminRoles())
  const activeItem = navigation.find((item) => item.href === pathname) || navigation[0]
  const displayName = user?.fullName?.trim() || 'مدیر سیستم'

  const orders = useMemo(
    () => (ordersQuery.data ?? []).map((order) => toPortalOrder(order, catalogQuery.data?.services ?? [])),
    [ordersQuery.data, catalogQuery.data?.services],
  )

  const handleLogout = () => {
    void logout().then(() => window.location.assign('/'))
  }

  const changeStatus = (id: string, status: OrderStatus) => {
    setActionError(null)
    setBusyOrderId(id)
    updateStatus.mutate(
      { id, input: { status } },
      {
        onError: (error) => setActionError(toApiError(error).message),
        onSettled: () => setBusyOrderId((current) => (current === id ? null : current)),
      },
    )
  }

  const changeProgress = (id: string, progress: number) => {
    setActionError(null)
    setBusyOrderId(id)
    updateStatus.mutate(
      { id, input: { status: statusForProgress(progress), progress } },
      {
        onError: (error) => setActionError(toApiError(error).message),
        onSettled: () => setBusyOrderId((current) => (current === id ? null : current)),
      },
    )
  }

  const handleConfirmPayment = (orderId: string, paymentId: string) => {
    setActionError(null)
    setPendingPaymentId(paymentId)
    confirmPayment.mutate(
      { orderId, paymentId },
      {
        onError: (error) => setActionError(toApiError(error).message),
        onSettled: () => setPendingPaymentId((current) => (current === paymentId ? null : current)),
      },
    )
  }

  let page: ReactNode
  if (pathname === '/admin/services') {
    page = <ServicesPage services={services} setServices={setServices} />
  } else if (pathname === '/admin/pricing') {
    page = <PricingPage services={services} setServices={setServices} />
  } else if (pathname === '/admin/wizard') {
    page = <WizardBuilderPage questions={questions} setQuestions={setQuestions} services={services} />
  } else if (pathname === '/admin/content') {
    page = <ContentPage articles={articles} setArticles={setArticles} />
  } else if (pathname === '/admin/roles') {
    page = <RolesPage roles={roles} setRoles={setRoles} />
  } else if (pathname === '/admin/settings') {
    page = <SettingsPage />
  } else if (ordersQuery.isLoading) {
    page = (
      <section className="portal-card admin-card">
        <div className="portal-loading-row">
          <span className="auth-gate-spinner" aria-hidden="true" />
          در حال دریافت سفارش‌ها از سرور...
        </div>
      </section>
    )
  } else if (ordersQuery.isError) {
    page = (
      <section className="portal-card admin-card">
        <div className="admin-empty">
          <span>
            <RefreshCw size={23} />
          </span>
          <strong>دریافت سفارش‌ها ناموفق بود</strong>
          <p>ارتباط با سرور برقرار نشد یا دسترسی مدیریت شما معتبر نیست. دوباره تلاش کنید.</p>
          <button type="button" className="button button-primary" onClick={() => void ordersQuery.refetch()}>
            تلاش دوباره <RefreshCw size={15} />
          </button>
        </div>
      </section>
    )
  } else if (pathname === '/admin/customers') {
    page = <CustomersPage orders={orders} />
  } else if (pathname === '/admin/orders') {
    page = (
      <OrdersPage
        orders={orders}
        questions={catalogQuery.data?.questions ?? []}
        onChange={changeStatus}
        onConfirmPayment={handleConfirmPayment}
        busyOrderId={busyOrderId}
        pendingPaymentId={pendingPaymentId}
      />
    )
  } else if (pathname === '/admin/projects') {
    page = <ProjectsPage orders={orders} onProgress={changeProgress} busyOrderId={busyOrderId} />
  } else {
    page = <Dashboard orders={orders} />
  }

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
              <i /> محیط متصل
            </span>
            <button className="icon-button" onClick={onToggleTheme} aria-label="تغییر تم">
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <a className="admin-site-link" href="/">
              <ArrowLeft size={15} /> مشاهده وب‌سایت
            </a>
            <button
              type="button"
              className="icon-button header-logout"
              onClick={handleLogout}
              aria-label="خروج از حساب"
              title="خروج از حساب"
            >
              <LogOut size={17} />
            </button>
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
              <strong>{displayName}</strong>
              <small dir="ltr">{user?.phone}</small>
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
                <strong>{displayName}</strong>
                <small>{user?.roleId === 'super-admin' ? 'مدیر کل سیستم' : 'کاربر مدیریت'}</small>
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
            {actionError && (
              <div className="portal-error-banner" role="alert">
                <AlertCircle size={18} />
                <div>
                  <strong>عملیات انجام نشد</strong>
                  <span>{actionError}</span>
                </div>
              </div>
            )}
            {page}
          </main>
        </div>
        <footer className="admin-footer">
          <span>© استودیو دیجیتال · پنل مدیریت</span>
          <span>
            <LockKeyhole size={13} /> ورود امن با کد یک‌بارمصرف
          </span>
        </footer>
      </div>
    </section>
  )
}
