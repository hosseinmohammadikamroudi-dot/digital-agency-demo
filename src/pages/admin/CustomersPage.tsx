import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { formatDate, formatMoney, type DemoOrder } from '../../data/demoStore'
import { EmptyPanel, PageHeading } from './AdminUi'

export default function CustomersPage({ orders }: { orders: DemoOrder[] }) {
  const [query, setQuery] = useState('')
  const customers = useMemo(() => {
    const grouped = new Map<string, DemoOrder[]>()
    orders.forEach((order) => {
      const key = order.business.name.trim() || 'مشتری بدون نام'
      grouped.set(key, [...(grouped.get(key) || []), order])
    })
    return [...grouped.entries()].map(([name, list]) => ({
      name,
      orders: list,
      amount: list.reduce((sum, order) => sum + order.total, 0),
      last: list.reduce((latest, order) => (order.createdAt > latest ? order.createdAt : latest), list[0].createdAt),
    }))
  }, [orders])
  const filtered = customers.filter((customer) => customer.name.toLowerCase().includes(query.toLowerCase()))

  return (
    <>
      <PageHeading
        eyebrow="CUSTOMER RELATIONSHIP"
        title="مدیریت مشتریان"
        description="مشتریان از روی سفارش‌های ثبت‌شده در همین مرورگر شناسایی می‌شوند."
      />
      <section className="portal-card admin-card">
        <div className="portal-card-heading">
          <div>
            <h3>فهرست مشتریان</h3>
            <p>{customers.length.toLocaleString('fa-IR')} مشتری بر اساس نام کسب‌وکار</p>
          </div>
          <label className="admin-search">
            <Search size={16} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="جست‌وجوی مشتری..." />
          </label>
        </div>
        {filtered.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>مشتری / کسب‌وکار</th>
                  <th>حوزه فعالیت</th>
                  <th>تعداد سفارش</th>
                  <th>ارزش سفارش‌ها</th>
                  <th>آخرین درخواست</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => (
                  <tr key={customer.name}>
                    <td>
                      <span className="admin-customer-cell">
                        <i>{customer.name.slice(0, 1)}</i>
                        <strong>{customer.name}</strong>
                      </span>
                    </td>
                    <td>{customer.orders[0].business.industry || '—'}</td>
                    <td>{customer.orders.length.toLocaleString('fa-IR')}</td>
                    <td>{formatMoney(customer.amount)}</td>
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
