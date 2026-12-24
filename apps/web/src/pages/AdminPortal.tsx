import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpLeft,
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  CircleDollarSign,
  ClipboardList,
  FileCheck2,
  FolderOpen,
  History,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Moon,
  Receipt,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
  Users,
} from 'lucide-react'
import type { OrderStatus, Permission } from '@agency/shared'
import { useAuth } from '../auth/useAuth'
import { homePathForUser } from '../auth/permissions'
import { PhaseSixQuickTools } from '../components/PhaseSixTools'
import { toPortalOrder } from '../data/portalOrder'
import { statusForProgress } from '../data/orderWorkflow'
import { useCatalog } from '../hooks/useCatalog'
import { useConfirmPayment, useOrders, useUpdateOrderStatus } from '../hooks/useOrders'
import { toApiError } from '../lib/api/client'
const AuditLogsPage = lazy(() => import('./admin/AuditLogsPage'))
const ContentPage = lazy(() => import('./admin/ContentPage'))
const ContractsPage = lazy(() => import('./admin/ContractsPage'))
const CustomersPage = lazy(() => import('./admin/CustomersPage'))
const Dashboard = lazy(() => import('./admin/Dashboard'))
const InvoicesPage = lazy(() => import('./admin/InvoicesPage'))
const OrdersPage = lazy(() => import('./admin/OrdersPage'))
const PricingPage = lazy(() => import('./admin/PricingPage'))
const ProjectsPage = lazy(() => import('./admin/ProjectsPage'))
const RefundsPage = lazy(() => import('./admin/RefundsPage'))
const ReportsPage = lazy(() => import('./admin/ReportsPage'))
const RolesPage = lazy(() => import('./admin/RolesPage'))
const ServicesPage = lazy(() => import('./admin/ServicesPage'))
const SettingsPage = lazy(() => import('./admin/SettingsPage'))
const UsersPage = lazy(() => import('./admin/UsersPage'))
const WizardBuilderPage = lazy(() => import('./admin/WizardBuilderPage'))

type AdminNavigationItem = {
  href: string
  label: string
  icon: typeof LayoutDashboard
  permissions: readonly Permission[]
}

const navigation: AdminNavigationItem[] = [
  { href: '/admin', label: 'داشبورد', icon: LayoutDashboard, permissions: ['dashboard'] },
  { href: '/admin/customers', label: 'مشتریان', icon: Users, permissions: ['customers'] },
  { href: '/admin/orders', label: 'سفارش‌ها', icon: ClipboardList, permissions: ['orders'] },
  { href: '/admin/projects', label: 'پروژه‌ها', icon: FolderOpen, permissions: ['projects'] },
  { href: '/admin/contracts', label: 'قراردادها', icon: FileCheck2, permissions: ['contracts'] },
  { href: '/admin/invoices', label: 'فاکتورها', icon: Receipt, permissions: ['invoices'] },
  { href: '/admin/refunds', label: 'بازپرداخت‌ها', icon: RotateCcw, permissions: ['refunds'] },
  { href: '/admin/services', label: 'خدمات', icon: BriefcaseBusiness, permissions: ['services'] },
  { href: '/admin/pricing', label: 'تعرفه‌ها', icon: CircleDollarSign, permissions: ['pricing'] },
  { href: '/admin/wizard', label: 'فرم‌ساز ویزارد', icon: Sparkles, permissions: ['wizard'] },
  { href: '/admin/content', label: 'محتوا', icon: BookOpen, permissions: ['content'] },
  { href: '/admin/reports', label: 'گزارش‌ها', icon: BarChart3, permissions: ['reports'] },
  { href: '/admin/roles', label: 'نقش‌ها و دسترسی‌ها', icon: ShieldCheck, permissions: ['roles', 'users'] },
  { href: '/admin/users', label: 'کاربران', icon: UserRound, permissions: ['users'] },
  { href: '/admin/audit-logs', label: 'گزارش ممیزی', icon: History, permissions: ['settings'] },
  { href: '/admin/settings', label: 'تنظیمات', icon: Settings, permissions: ['settings'] },
]

const ORDERS_PAGES = new Set(['/admin', '/admin/customers', '/admin/orders', '/admin/projects'])

export default function AdminPortal({
  pathname,
  isDark,
  onToggleTheme,
}: {
  pathname: string
  isDark: boolean
  onToggleTheme: () => void
}) {
  const { user, hasPermission, logout } = useAuth()
  const requestedItem = navigation.find((item) => item.href === pathname) ?? navigation[0]
  const canAccessRequested = requestedItem.permissions.some((permission) => hasPermission(permission))
  const allowedNavigation = navigation.filter((item) =>
    item.permissions.some((permission) => hasPermission(permission)),
  )
  const activeItem = allowedNavigation.find((item) => item.href === requestedItem.href) ?? allowedNavigation[0]
  const needsOrders = canAccessRequested && ORDERS_PAGES.has(requestedItem.href) && hasPermission('orders')
  const ordersQuery = useOrders({ enabled: needsOrders })
  const catalogQuery = useCatalog()
  const updateStatus = useUpdateOrderStatus()
  const confirmPayment = useConfirmPayment()
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null)
  const [pendingPaymentId, setPendingPaymentId] = useState<string | null>(null)

  const displayName = user?.fullName?.trim() || 'مدیر سیستم'
  const homePath = homePathForUser(user)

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
  if (!canAccessRequested) {
    page = (
      <div className="auth-denied">
        <span>
          <ShieldAlert size={28} />
        </span>
        <h1>به این بخش دسترسی ندارید</h1>
        <p>
          نقش فعلی شما مجوز مشاهده این صفحه را ندارد. از منوی کناری فقط بخش‌هایی نمایش داده می‌شوند که برای نقش شما فعال
          شده‌اند.
        </p>
        <div className="auth-denied-actions">
          <a className="button button-primary" href={homePath}>
            بازگشت به بخش مجاز
          </a>
          <a className="button button-outline" href="/">
            مشاهده وب‌سایت
          </a>
        </div>
      </div>
    )
  } else if (requestedItem.href === '/admin/contracts') {
    page = <ContractsPage />
  } else if (requestedItem.href === '/admin/invoices') {
    page = <InvoicesPage />
  } else if (requestedItem.href === '/admin/refunds') {
    page = <RefundsPage />
  } else if (requestedItem.href === '/admin/reports') {
    page = <ReportsPage />
  } else if (requestedItem.href === '/admin/audit-logs') {
    page = <AuditLogsPage />
  } else if (requestedItem.href === '/admin/services') {
    page = <ServicesPage />
  } else if (requestedItem.href === '/admin/pricing') {
    page = <PricingPage />
  } else if (requestedItem.href === '/admin/wizard') {
    page = <WizardBuilderPage />
  } else if (requestedItem.href === '/admin/content') {
    page = <ContentPage />
  } else if (requestedItem.href === '/admin/roles') {
    page = <RolesPage />
  } else if (requestedItem.href === '/admin/users') {
    page = <UsersPage />
  } else if (requestedItem.href === '/admin/settings') {
    page = <SettingsPage />
  } else if (needsOrders && ordersQuery.isLoading) {
    page = (
      <section className="portal-card admin-card">
        <div className="portal-loading-row">
          <span className="auth-gate-spinner" aria-hidden="true" />
          در حال دریافت سفارش‌ها از سرور...
        </div>
      </section>
    )
  } else if (needsOrders && ordersQuery.isError) {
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
  } else if (requestedItem.href === '/admin/customers') {
    page = <CustomersPage orders={orders} />
  } else if (requestedItem.href === '/admin/orders') {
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
  } else if (requestedItem.href === '/admin/projects') {
    page = <ProjectsPage orders={orders} onProgress={changeProgress} busyOrderId={busyOrderId} />
  } else {
    page = <Dashboard orders={orders} />
  }

  return (
    <section className="portal-section admin-section">
      <div className="container admin-container">
        <div className="admin-topbar">
          <a className="admin-brand" href={homePath}>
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
              {allowedNavigation.map((item) => {
                const Icon = item.icon
                const active = item.href === (activeItem?.href ?? requestedItem.href)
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
          <main
            id="main-content"
            className="portal-content admin-content"
            aria-label={activeItem?.label ?? 'پنل مدیریت'}
          >
            {actionError && (
              <div className="portal-error-banner" role="alert">
                <AlertCircle size={18} />
                <div>
                  <strong>عملیات انجام نشد</strong>
                  <span>{actionError}</span>
                </div>
              </div>
            )}
            <Suspense
              fallback={
                <section className="portal-card admin-card">
                  <div className="portal-loading-row">
                    <span className="auth-gate-spinner" aria-hidden="true" />
                    در حال بارگذاری صفحه...
                  </div>
                </section>
              }
            >
              {page}
            </Suspense>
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
