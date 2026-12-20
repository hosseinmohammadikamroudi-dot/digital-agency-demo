import { useMemo, useState } from 'react'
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
  Sparkles,
  UserRound,
  Wallet,
} from 'lucide-react'
import { getDemoOrders, type DemoOrder } from '../data/demoStore'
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
  const [orders, setOrders] = useState<DemoOrder[]>(() => getDemoOrders())
  const segments = pathname.split('/').filter(Boolean)
  const detailOrderId = segments[1] === 'orders' && segments[2] ? segments[2] : null
  const detailOrder = detailOrderId ? orders.find((order) => order.id === detailOrderId) : undefined
  const currentPath = detailOrderId ? '/account/orders' : pathname
  const activeItem = navigation.find((item) => item.href === currentPath) || navigation[0]
  const refresh = () => setOrders(getDemoOrders())
  const pageTitle = useMemo(() => activeItem.label, [activeItem.label])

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
              این پنل به احراز هویت یا سرور متصل نیست؛ اطلاعات نمایشی در LocalStorage همین مرورگر ذخیره می‌شوند.
            </small>
          </div>
          <span className="portal-demo-label">
            <Sparkles size={14} /> محیط نمایشی
          </span>
        </div>
        <div className="portal-layout">
          <aside className="portal-sidebar">
            <div className="portal-user-card">
              <span className="portal-avatar">
                <UserRound size={23} />
              </span>
              <div>
                <strong>مشتری دمو</strong>
                <small>حساب نمایشی</small>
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
            {pathname === '/account' && <Dashboard orders={orders} />}
            {pathname === '/account/estimates' && <EstimatesPage />}
            {pathname === '/account/orders' && <OrdersPage orders={orders} />}
            {detailOrderId && detailOrder && <OrderDetail order={detailOrder} onRefresh={refresh} />}
            {detailOrderId && !detailOrder && (
              <div className="portal-card">
                <EmptyState
                  title="سفارش پیدا نشد"
                  description="ممکن است سفارش در این مرورگر ثبت نشده یا شناسه آن نادرست باشد."
                  actionHref="/account/orders"
                  actionLabel="بازگشت به سفارش‌ها"
                />
              </div>
            )}
            {pathname === '/account/projects' && <ProjectsPage orders={orders} />}
            {pathname === '/account/contracts' && <ContractsPage orders={orders} />}
            {pathname === '/account/invoices' && <InvoicesPage orders={orders} onRefresh={refresh} />}
            {pathname === '/account/payments' && <PaymentsPage orders={orders} />}
            {pathname === '/account/files' && <FilesPage orders={orders} />}
            {pathname === '/account/messages' && <MessagesPage orders={orders} onRefresh={refresh} />}
            {pathname === '/account/profile' && <ProfilePage />}
          </main>
        </div>
      </div>
    </section>
  )
}
