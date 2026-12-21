import {
  ArrowUpLeft,
  BriefcaseBusiness,
  ClipboardList,
  CreditCard,
  FolderOpen,
  MessageCircle,
  Plus,
  Receipt,
  Wallet,
} from 'lucide-react'
import { getPaidTotal, formatMoney, type PortalOrder } from '../../data/portalOrder'
import OrderRow, { EmptyState } from './PortalUi'

export default function Dashboard({ orders }: { orders: PortalOrder[] }) {
  const totalPaid = orders.reduce((sum, order) => sum + getPaidTotal(order), 0)
  const outstanding = orders.reduce((sum, order) => sum + Math.max(0, order.total - getPaidTotal(order)), 0)
  const active = orders.filter((order) => order.status !== 'completed' && order.status !== 'cancelled').length
  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            خوش آمدید
          </span>
          <h2>نمای کلی حساب شما</h2>
          <p>وضعیت سفارش‌ها، پروژه‌ها و امور مالی را از یکجا پیگیری کنید.</p>
        </div>
        <a className="button button-primary" href="/estimate">
          ثبت درخواست جدید <Plus size={16} />
        </a>
      </div>
      <div className="portal-stats-grid">
        <article className="portal-stat">
          <span className="portal-stat-icon">
            <ClipboardList size={19} />
          </span>
          <small>کل سفارش‌ها</small>
          <strong>{orders.length.toLocaleString('fa-IR')}</strong>
          <span>درخواست‌های ثبت‌شده</span>
        </article>
        <article className="portal-stat">
          <span className="portal-stat-icon">
            <BriefcaseBusiness size={19} />
          </span>
          <small>پروژه‌های فعال</small>
          <strong>{active.toLocaleString('fa-IR')}</strong>
          <span>در حال پیگیری</span>
        </article>
        <article className="portal-stat">
          <span className="portal-stat-icon">
            <CreditCard size={19} />
          </span>
          <small>پرداخت‌شده</small>
          <strong>{formatMoney(totalPaid)}</strong>
          <span>پرداخت‌های تأییدشده</span>
        </article>
        <article className="portal-stat">
          <span className="portal-stat-icon">
            <Wallet size={19} />
          </span>
          <small>مانده برآوردها</small>
          <strong>{formatMoney(outstanding)}</strong>
          <span>مبلغ پرداخت‌نشده</span>
        </article>
      </div>
      <section className="portal-card">
        <div className="portal-card-heading">
          <div>
            <h3>آخرین سفارش‌ها</h3>
            <p>آخرین درخواست‌هایی که ثبت کرده‌اید.</p>
          </div>
          <a href="/account/orders" className="portal-inline-link">
            همه سفارش‌ها <ArrowUpLeft size={15} />
          </a>
        </div>
        {orders.length ? (
          <div className="portal-order-list">
            {orders.slice(0, 4).map((order) => (
              <OrderRow order={order} key={order.id} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="هنوز سفارشی ثبت نکرده‌اید"
            description="پس از تکمیل برآورد و ثبت درخواست، وضعیت سفارش شما در همین بخش نمایش داده می‌شود."
          />
        )}
      </section>
      <div className="portal-shortcuts-grid">
        <a href="/account/invoices">
          <Receipt size={19} />
          <strong>فاکتورها و پرداخت‌ها</strong>
          <span>مشاهده فاکتورها و وضعیت مالی</span>
        </a>
        <a href="/account/messages">
          <MessageCircle size={19} />
          <strong>مرکز پیام‌ها</strong>
          <span>پیگیری گفت‌وگوهای مرتبط با سفارش</span>
        </a>
        <a href="/account/files">
          <FolderOpen size={19} />
          <strong>فایل‌های پروژه</strong>
          <span>فهرست فایل‌های پیوست‌شده</span>
        </a>
      </div>
    </>
  )
}
