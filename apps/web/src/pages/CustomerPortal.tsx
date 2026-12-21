import { useMemo } from 'react'
import {
  ArrowUpLeft,
  BadgeCheck,
  BriefcaseBusiness,
  ClipboardList,
  FileCheck2,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LifeBuoy,
  MessageCircle,
  Receipt,
  RefreshCw,
  ShieldCheck,
  UserRound,
  Wallet,
} from 'lucide-react'
import { toPortalOrder } from '../data/portalOrder'
import { useAuth } from '../auth/useAuth'
import { useCatalog } from '../hooks/useCatalog'
import { useOrders } from '../hooks/useOrders'
import ContractsPage from './customer/ContractsPage'
import Dashboard from './customer/Dashboard'
import EstimatesPage from './customer/EstimatesPage'
import FilesPage from './customer/FilesPage'
import InvoicesPage from './customer/InvoicesPage'
import MessagesPage from './customer/MessagesPage'
import OrderDetail from './customer/OrderDetail'
import OrdersPage from './customer/OrdersPage'
import { EmptyState } from './customer/PortalUi'
import PaymentsPage from './customer/PaymentsPage'
import ProfilePage from './customer/ProfilePage'
import ProjectsPage from './customer/ProjectsPage'

const navigation = [
  { href: '/account', label: 'نمای کلی', icon: LayoutDashboard },
  { href: '/account/estimates', label: 'برآوردهای من', icon: FileText },
  { href: '/account/orders', label: 'سفارش‌های من', icon: ClipboardList },
  { href: '/account/projects', label: 'پروژه‌ها', icon: BriefcaseBusiness },
  { href: '/account/contracts', label: 'قراردادها', icon: FileCheck2 },
  { href: '/account/invoices', label: 'فاکتورها', icon: Receipt },
  { href: '/account/payments', label: 'پرداخت‌ها', icon: Wallet },
  { href: '/account/files', label: 'فایل‌ها', icon: FolderOpen },
  { href: '/account/messages', label: 'پیام‌ها', icon: MessageCircle },
  { href: '/account/profile', label: 'پروفایل', icon: UserRound },
]

export default function CustomerPortal({ pathname }: { pathname: string }) {
  const { user } = useAuth()
  const ordersQuery = useOrders()
  const catalogQuery = useCatalog()
  const segments = pathname.split('/').filter(Boolean)
  const detailOrderId = segments[1] === 'orders' && segments[2] ? segments[2] : null
  const currentPath = detailOrderId ? '/account/orders' : pathname
  const activeItem = navigation.find((item) => item.href === currentPath) || navigation[0]
  const pageTitle = activeItem.label

  const orders = useMemo(
    () => (ordersQuery.data ?? []).map((order) => toPortalOrder(order, catalogQuery.data?.services ?? [])),
    [ordersQuery.data, catalogQuery.data?.services],
  )
  const detailOrder = detailOrderId ? orders.find((order) => order.id === detailOrderId) : undefined
  const displayName = user?.fullName?.trim() || 'مشتری استودیو'

  const ordersUnavailable = ordersQuery.isError || catalogQuery.isError

  return (
    <section className="portal-section">
      <div className="container">
        <div className="portal-topline">
          <div>
            <span className="eyebrow">
              <i className="eyebrow-dot" />
              CUSTOMER WORKSPACE
            </span>
            <h1>پنل مشتریان</h1>
            <p>پیگیری سفارش، پروژه و ارتباط با استودیو در یک فضای یکپارچه.</p>
            <small className="portal-storage-note">
              اطلاعات این پنل از سرور استودیو خوانده می‌شود و فقط برای حساب شما نمایش داده می‌شود.
            </small>
          </div>
          <span className="portal-demo-label">
            <ShieldCheck size={14} /> حساب متصل
          </span>
        </div>
        <div className="portal-layout">
          <aside className="portal-sidebar">
            <div className="portal-user-card">
              <span className="portal-avatar">
                <UserRound size={23} />
              </span>
              <div>
                <strong>{displayName}</strong>
                <small dir="ltr">{user?.phone}</small>
              </div>
              <BadgeCheck size={17} />
            </div>
            <nav className="portal-nav" aria-label="منوی پنل مشتری">
              {navigation.map((item) => {
                const Icon = item.icon
                const active = item.href === currentPath
                return (
                  <a href={item.href} className={active ? 'active' : ''} key={item.href}>
                    <Icon size={17} />
                    <span>{item.label}</span>
                    {active && <i />}
                  </a>
                )
              })}
            </nav>
            <div className="portal-sidebar-help">
              <LifeBuoy size={18} />
              <strong>نیاز به راهنمایی دارید؟</strong>
              <p>پرسش خود را از بخش پیام‌ها برای سفارش ثبت‌شده ارسال کنید.</p>
              <a href="/account/messages">
                رفتن به پیام‌ها <ArrowUpLeft size={14} />
              </a>
            </div>
            <a className="portal-back-site" href="/">
              <ArrowUpLeft size={15} /> بازگشت به وب‌سایت
            </a>
          </aside>
          <main className="portal-content" aria-label={pageTitle}>
            {ordersUnavailable ? (
              <div className="portal-card">
                <div className="portal-empty">
                  <span>
                    <RefreshCw size={27} />
                  </span>
                  <h3>دریافت اطلاعات پنل ناموفق بود</h3>
                  <p>ارتباط با سرور برقرار نشد یا نشست شما منقضی شده است. دوباره تلاش کنید.</p>
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={() => {
                      void ordersQuery.refetch()
                      void catalogQuery.refetch()
                    }}
                  >
                    تلاش دوباره <RefreshCw size={15} />
                  </button>
                </div>
              </div>
            ) : pathname === '/account/estimates' ? (
              <EstimatesPage />
            ) : pathname === '/account/profile' ? (
              <ProfilePage />
            ) : ordersQuery.isLoading ? (
              <div className="portal-card">
                <div className="portal-loading-row">
                  <span className="auth-gate-spinner" aria-hidden="true" />
                  در حال دریافت سفارش‌ها...
                </div>
              </div>
            ) : (
              <>
                {pathname === '/account' && <Dashboard orders={orders} />}
                {pathname === '/account/orders' && <OrdersPage orders={orders} />}
                {detailOrderId && detailOrder && <OrderDetail order={detailOrder} />}
                {detailOrderId && !detailOrder && (
                  <div className="portal-card">
                    <EmptyState
                      title="سفارش پیدا نشد"
                      description="این سفارش وجود ندارد یا به حساب شما تعلق ندارد."
                      actionHref="/account/orders"
                      actionLabel="بازگشت به سفارش‌ها"
                    />
                  </div>
                )}
                {pathname === '/account/projects' && <ProjectsPage orders={orders} />}
                {pathname === '/account/contracts' && <ContractsPage orders={orders} />}
                {pathname === '/account/invoices' && <InvoicesPage orders={orders} />}
                {pathname === '/account/payments' && <PaymentsPage orders={orders} />}
                {pathname === '/account/files' && <FilesPage orders={orders} />}
                {pathname === '/account/messages' && <MessagesPage orders={orders} />}
              </>
            )}
          </main>
        </div>
      </div>
    </section>
  )
}
