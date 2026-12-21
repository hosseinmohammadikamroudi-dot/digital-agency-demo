import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { formatDate, formatMoney, getPaidTotal, type PortalOrder } from '../../data/portalOrder'
import { EmptyPanel, PageHeading } from './AdminUi'

type CustomerRow = {
  key: string
  name: string
  phone: string
  businessName: string
  orderCount: number
  total: number
  paid: number
  last: string
}

export default function CustomersPage({ orders }: { orders: PortalOrder[] }) {
  const [query, setQuery] = useState('')
  const customers = useMemo<CustomerRow[]>(() => {
    const grouped = new Map<string, PortalOrder[]>()
    orders.forEach((order) => {
      const key = order.customer.id || order.customer.phone || 'unknown'
      grouped.set(key, [...(grouped.get(key) || []), order])
    })
    return [...grouped.entries()].map(([key, list]) => {
      const latest = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
      const firstName = latest.customer.fullName?.trim()
      const businessName = latest.business.name.trim()
      return {
        key,
        name: firstName || businessName || 'مشتری بدون نام',
        phone: latest.customer.phone || '—',
        businessName: businessName && businessName !== firstName ? businessName : '',
        orderCount: list.length,
        total: list.reduce((sum, order) => sum + order.total, 0),
        paid: list.reduce((sum, order) => sum + getPaidTotal(order), 0),
        last: list.reduce(
          (latestDate, order) => (order.createdAt > latestDate ? order.createdAt : latestDate),
          list[0].createdAt,
        ),
      }
    })
  }, [orders])
  const normalizedQuery = query.trim().toLowerCase()
  const filtered = customers.filter((customer) =>
    `${customer.name} ${customer.phone} ${customer.businessName}`.toLowerCase().includes(normalizedQuery),
  )

  return (
    <>
      <PageHeading
        eyebrow="CUSTOMER RELATIONSHIP"
        title="مدیریت مشتریان"
        description="مشتریان بر اساس حساب‌های کاربری و سفارش‌های ثبت‌شده در سرور شناسایی می‌شوند."
      />
      <section className="portal-card admin-card">
        <div className="portal-card-heading">
          <div>
            <h3>فهرست مشتریان</h3>
            <p>{customers.length.toLocaleString('fa-IR')} مشتری بر اساس حساب کاربری</p>
          </div>
          <label className="admin-search">
            <Search size={16} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="جست‌وجوی نام، کسب‌وکار یا شماره..."
              aria-label="جست‌وجوی مشتری"
            />
          </label>
        </div>
        {filtered.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>مشتری</th>
                  <th>شماره موبایل</th>
                  <th>تعداد سفارش</th>
                  <th>ارزش سفارش‌ها</th>
                  <th>پرداخت‌شده</th>
                  <th>آخرین درخواست</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => (
                  <tr key={customer.key}>
                    <td>
                      <span className="admin-customer-cell">
                        <i>{customer.name.slice(0, 1)}</i>
                        <strong>
                          {customer.name}
                          {customer.businessName && <small>{customer.businessName}</small>}
                        </strong>
                      </span>
                    </td>
                    <td dir="ltr">{customer.phone}</td>
                    <td>{customer.orderCount.toLocaleString('fa-IR')}</td>
                    <td>{formatMoney(customer.total)}</td>
                    <td className="admin-positive">{formatMoney(customer.paid)}</td>
                    <td>{formatDate(customer.last)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyPanel
            title="مشتری‌ای پیدا نشد"
            description={
              orders.length
                ? 'عبارت جست‌وجو را تغییر دهید.'
                : 'پس از ثبت اولین سفارش، اطلاعات مشتریان در این بخش ظاهر می‌شود.'
            }
          />
        )}
      </section>
    </>
  )
}
