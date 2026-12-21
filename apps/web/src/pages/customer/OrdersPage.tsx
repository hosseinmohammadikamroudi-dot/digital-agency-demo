import { useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import type { PortalOrder } from '../../data/portalOrder'
import OrderRow, { EmptyState } from './PortalUi'

export default function OrdersPage({ orders }: { orders: PortalOrder[] }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const visibleOrders = useMemo(
    () =>
      orders
        .filter((order) =>
          `${order.code} ${order.title} ${order.business.name} ${order.business.industry}`
            .toLocaleLowerCase('fa-IR')
            .includes(query.trim().toLocaleLowerCase('fa-IR')),
        )
        .filter((order) => status === 'all' || order.status === status)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [orders, query, status],
  )
  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            پیگیری درخواست‌ها
          </span>
          <h2>سفارش‌های من</h2>
          <p>درخواست‌ها، وضعیت بررسی و مبلغ هر سفارش را مشاهده کنید.</p>
        </div>
        <a className="button button-primary" href="/estimate">
          سفارش جدید <Plus size={16} />
        </a>
      </div>
      <section className="portal-card">
        <div className="portal-card-heading phase-orders-heading">
          <div>
            <h3>فهرست سفارش‌ها</h3>
            <p>
              {visibleOrders.length.toLocaleString('fa-IR')} مورد از {orders.length.toLocaleString('fa-IR')} سفارش
            </p>
          </div>
          {orders.length > 0 && (
            <div className="phase-customer-filters">
              <label className="phase-customer-search">
                <Search size={16} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="جست‌وجو در سفارش‌ها..."
                  aria-label="جست‌وجوی سفارش‌ها"
                />
              </label>
              <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="فیلتر وضعیت سفارش">
                <option value="all">همه وضعیت‌ها</option>
                <option value="submitted">ثبت‌شده</option>
                <option value="reviewing">در حال بررسی</option>
                <option value="in_progress">در حال اجرا</option>
                <option value="completed">تحویل‌شده</option>
                <option value="cancelled">لغوشده</option>
              </select>
            </div>
          )}
        </div>
        {orders.length ? (
          visibleOrders.length ? (
            <div className="portal-order-list">
              {visibleOrders.map((order) => (
                <OrderRow order={order} key={order.id} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="سفارشی با این مشخصات پیدا نشد"
              description="عبارت جست‌وجو یا وضعیت انتخاب‌شده را تغییر دهید."
              actionHref="/account/orders"
              actionLabel="بازگشت به سفارش‌ها"
            />
          )
        ) : (
          <EmptyState
            title="فهرست سفارش‌ها خالی است"
            description="برای ایجاد اولین سفارش، ابتدا نیازمندی‌های پروژه را در ویزارد مشخص کنید."
          />
        )}
      </section>
    </>
  )
}
