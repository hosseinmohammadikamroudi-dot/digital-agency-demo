import { formatDate, formatMoney, type DemoOrder } from '../../data/demoStore'
import { EmptyState } from './PortalUi'

export default function PaymentsPage({ orders }: { orders: DemoOrder[] }) {
  const payments = orders
    .flatMap((order) => order.payments.map((payment) => ({ ...payment, orderTitle: order.title, orderId: order.id })))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            تراکنش‌ها
          </span>
          <h2>پرداخت‌ها</h2>
          <p>رسیدهای ایجادشده در محیط نمایشی.</p>
        </div>
      </div>
      <section className="portal-card">
        {payments.length ? (
          <div className="portal-table-wrap">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>رسید</th>
                  <th>سفارش</th>
                  <th>تاریخ</th>
                  <th>روش</th>
                  <th>مبلغ</th>
                  <th>وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{payment.receipt}</td>
                    <td>
                      <a href={`/account/orders/${payment.orderId}`}>{payment.orderTitle}</a>
                    </td>
                    <td>{formatDate(payment.createdAt)}</td>
                    <td>{payment.method}</td>
                    <td>{formatMoney(payment.amount)}</td>
                    <td>
                      <span className="portal-status status-completed">موفق · دمو</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="تراکنشی وجود ندارد"
            description="در جزئیات سفارش یا بخش فاکتورها می‌توانید پرداخت آزمایشی ثبت کنید."
            actionHref="/account/orders"
            actionLabel="مشاهده سفارش‌ها"
          />
        )}
      </section>
    </>
  )
}
