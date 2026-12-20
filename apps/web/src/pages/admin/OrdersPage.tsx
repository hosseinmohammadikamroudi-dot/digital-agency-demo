import { useMemo, useState } from 'react'
import { Activity, ArrowUpLeft, ListFilter, Search, ShieldCheck } from 'lucide-react'
import {
  formatDate,
  formatMoney,
  getOrderStatusLabel,
  getPaidTotal,
  type DemoOrder,
  type DemoOrderStatus,
} from '../../data/demoStore'
import { describeOrderAnswers } from '../../data/orderAnswers'
import type { PricingQuestion } from '../../data/pricing'
import { filterOrders, type OrderFilterState, type OrderPaymentFilter, type OrderSort } from '../../lib/orderFilters'
import { EmptyPanel, PageHeading } from './AdminUi'
import { serviceLabel, statusClass, statusOptions } from './adminUiHelpers'

function SelectedOrderPanel({
  order,
  questions,
  onChange,
}: {
  order: DemoOrder
  questions: PricingQuestion[]
  onChange: (id: string, status: DemoOrderStatus) => void
}) {
  const paid = getPaidTotal(order)
  const due = Math.max(0, order.total - paid)
  const answerGroups = useMemo(() => describeOrderAnswers(order.answers, questions), [order.answers, questions])

  return (
    <section className="portal-card admin-card admin-selected-order" aria-label={`جزئیات سفارش ${order.id}`}>
      <div className="portal-card-heading">
        <div>
          <span className="portal-card-eyebrow">سفارش انتخاب‌شده · {order.id}</span>
          <h3>{order.title}</h3>
          <p>
            {order.business.name || 'مشتری بدون نام'} · {formatDate(order.createdAt)} ·{' '}
            <span className={`portal-status ${statusClass(order.status)}`}>{getOrderStatusLabel(order.status)}</span>
          </p>
        </div>
        <div className="admin-selected-actions">
          <select
            className="admin-status-select"
            value={order.status}
            onChange={(event) => onChange(order.id, event.target.value as DemoOrderStatus)}
            aria-label="تغییر وضعیت سفارش انتخاب‌شده"
          >
            {statusOptions.map((item) => (
              <option value={item.value} key={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <a className="button button-outline" href={`/account/orders/${order.id}`}>
            پنل مشتری <ArrowUpLeft size={14} />
          </a>
          <a className="button button-ghost" href="/admin/orders">
            بستن
          </a>
        </div>
      </div>
      <dl className="portal-info-list admin-selected-info">
        <div>
          <dt>وضعیت</dt>
          <dd>{getOrderStatusLabel(order.status)}</dd>
        </div>
        <div>
          <dt>پیشرفت</dt>
          <dd>{order.progress.toLocaleString('fa-IR')}٪</dd>
        </div>
        <div>
          <dt>مبلغ کل</dt>
          <dd>{formatMoney(order.total)}</dd>
        </div>
        <div>
          <dt>پرداخت‌شده</dt>
          <dd>{formatMoney(paid)}</dd>
        </div>
        <div>
          <dt>مانده</dt>
          <dd>{formatMoney(due)}</dd>
        </div>
        <div>
          <dt>پلن انتخابی</dt>
          <dd>{order.plan}</dd>
        </div>
        <div>
          <dt>حوزه فعالیت</dt>
          <dd>{order.business.industry || '—'}</dd>
        </div>
        <div>
          <dt>خدمات</dt>
          <dd>{order.services.join('، ') || '—'}</dd>
        </div>
      </dl>
      <div className="portal-progress-track">
        <span style={{ width: `${order.progress}%` }} />
      </div>
      <p className="portal-next-action">
        <Activity size={16} />
        {order.nextAction}
      </p>
      <h4>اقلام مالی</h4>
      <div className="portal-line-items">
        {order.lineItems.map((item) => (
          <div className="portal-finance-line" key={item.id}>
            <span>{item.label}</span>
            <strong>{item.amount < 0 ? `− ${formatMoney(Math.abs(item.amount))}` : formatMoney(item.amount)}</strong>
          </div>
        ))}
        <div className="portal-finance-line portal-line-total">
          <span>جمع برآورد اولیه</span>
          <strong>{formatMoney(order.total)}</strong>
        </div>
      </div>
      {answerGroups.length > 0 && (
        <>
          <h4>پاسخ‌های نیازسنجی</h4>
          <div className="admin-answer-groups">
            {answerGroups.map((group) => (
              <div className="admin-answer-group" key={group.serviceId}>
                <strong>{group.serviceLabel}</strong>
                <dl className="portal-info-list">
                  {group.items.map((item) => (
                    <div key={item.questionId}>
                      <dt>{item.label}</dt>
                      <dd>{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

export default function OrdersPage({
  orders,
  questions,
  onChange,
}: {
  orders: DemoOrder[]
  questions: PricingQuestion[]
  onChange: (id: string, status: DemoOrderStatus) => void
}) {
  const [filters, setFilters] = useState<OrderFilterState>({
    query: '',
    status: 'all',
    payment: 'all',
    period: 'all',
    sort: 'newest',
  })
  const [now] = useState(() => Date.now())
  const [selectedId] = useState<string | null>(() => new URLSearchParams(window.location.search).get('selected'))

  const filtered = useMemo(() => filterOrders(orders, filters, now), [orders, filters, now])
  const selectedOrder = selectedId ? orders.find((order) => order.id === selectedId) : undefined

  const setFilter = <Key extends keyof OrderFilterState>(key: Key, value: OrderFilterState[Key]) =>
    setFilters((current) => ({ ...current, [key]: value }))
  const clearFilters = () => setFilters({ query: '', status: 'all', payment: 'all', period: 'all', sort: 'newest' })

  return (
    <>
      <PageHeading
        eyebrow="ORDER MANAGEMENT"
        title="مدیریت سفارش‌ها"
        description="درخواست‌ها را بررسی کنید و با فیلترهای وضعیت، پرداخت و بازه زمانی سریع‌تر به سفارش موردنظر برسید."
      />
      {selectedOrder && <SelectedOrderPanel order={selectedOrder} questions={questions} onChange={onChange} />}
      {selectedId && !selectedOrder && (
        <div className="admin-note">
          <ShieldCheck size={17} />
          <span>سفارشی با شناسه «{selectedId}» در این مرورگر ثبت نشده است.</span>
          <a className="portal-inline-link" href="/admin/orders">
            بستن
          </a>
        </div>
      )}
      <section className="portal-card admin-card">
        <div className="portal-card-heading">
          <div>
            <h3>همه سفارش‌ها</h3>
            <p>
              {filtered.length.toLocaleString('fa-IR')} از {orders.length.toLocaleString('fa-IR')} سفارش مطابق فیلتر
              فعلی
            </p>
          </div>
          <div className="admin-toolbar phase-admin-filter-toolbar">
            <label className="admin-search">
              <Search size={16} />
              <input
                value={filters.query}
                onChange={(event) => setFilter('query', event.target.value)}
                placeholder="شناسه، نام یا حوزه فعالیت"
                aria-label="جست‌وجوی سفارش"
              />
            </label>
            <label className="admin-select-wrap">
              <ListFilter size={15} />
              <select
                value={filters.status}
                onChange={(event) => setFilter('status', event.target.value)}
                aria-label="فیلتر وضعیت"
              >
                <option value="all">همه وضعیت‌ها</option>
                {statusOptions.map((item) => (
                  <option value={item.value} key={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-select-wrap">
              <select
                value={filters.payment}
                onChange={(event) => setFilter('payment', event.target.value as OrderPaymentFilter)}
                aria-label="فیلتر پرداخت"
              >
                <option value="all">همه پرداخت‌ها</option>
                <option value="paid">تسویه‌شده</option>
                <option value="unpaid">دارای مانده</option>
              </select>
            </label>
            <label className="admin-select-wrap">
              <select
                value={filters.period}
                onChange={(event) => setFilter('period', event.target.value)}
                aria-label="بازه زمانی"
              >
                <option value="all">همه تاریخ‌ها</option>
                <option value="7">۷ روز اخیر</option>
                <option value="30">۳۰ روز اخیر</option>
                <option value="90">۹۰ روز اخیر</option>
              </select>
            </label>
            <label className="admin-select-wrap">
              <select
                value={filters.sort}
                onChange={(event) => setFilter('sort', event.target.value as OrderSort)}
                aria-label="ترتیب سفارش‌ها"
              >
                <option value="newest">جدیدترین</option>
                <option value="oldest">قدیمی‌ترین</option>
              </select>
            </label>
            <button type="button" className="button button-outline phase-filter-clear" onClick={clearFilters}>
              پاک‌کردن فیلترها
            </button>
          </div>
        </div>
        {filtered.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>سفارش</th>
                  <th>خدمات</th>
                  <th>مبلغ کل</th>
                  <th>پرداخت‌شده</th>
                  <th>وضعیت</th>
                  <th>جزئیات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => (
                  <tr key={order.id} className={selectedId === order.id ? 'is-selected' : ''}>
                    <td>
                      <strong>{order.title}</strong>
                      <small>
                        <code>{order.id}</code> · {formatDate(order.createdAt)}
                      </small>
                    </td>
                    <td className="admin-services-cell">{serviceLabel(order)}</td>
                    <td>{formatMoney(order.total)}</td>
                    <td className="admin-positive">{formatMoney(getPaidTotal(order))}</td>
                    <td>
                      <select
                        className="admin-status-select"
                        value={order.status}
                        onChange={(event) => onChange(order.id, event.target.value as DemoOrderStatus)}
                      >
                        {statusOptions.map((item) => (
                          <option value={item.value} key={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <span className="admin-row-links">
                        <a className="portal-inline-link" href={`/admin/orders?selected=${order.id}`}>
                          بررسی <ArrowUpLeft size={13} />
                        </a>
                        <a className="portal-inline-link" href={`/account/orders/${order.id}`}>
                          پنل مشتری <ArrowUpLeft size={13} />
                        </a>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyPanel
            title="سفارشی با این فیلترها پیدا نشد"
            description="عبارت جست‌وجو یا فیلترهای وضعیت، پرداخت و تاریخ را تغییر دهید."
            action={
              <button type="button" className="button button-outline" onClick={clearFilters}>
                حذف فیلترها
              </button>
            }
          />
        )}
      </section>
    </>
  )
}
