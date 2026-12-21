import {
  PAYMENT_STATUS_LABELS,
  formatDate,
  formatDateTime,
  formatMoney,
  paymentStatusClass,
  type PortalOrder,
} from '../../data/portalOrder'
import { EmptyState } from './PortalUi'

export default function PaymentsPage({ orders }: { orders: PortalOrder[] }) {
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
          <p>فهرست پرداخت‌های آنلاین و درخواست‌های پرداخت دستی ثبت‌شده برای سفارش‌های شما.</p>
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
                  <th>تاریخ ثبت</th>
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
                    <td>{formatDateTime(payment.createdAt)}</td>
                    <td>{payment.method}</td>
                    <td>{formatMoney(payment.amount)}</td>
                    <td>
                      <span className={`portal-status ${paymentStatusClass(payment.status)}`}>
                        {PAYMENT_STATUS_LABELS[payment.status]}
                      </span>
                      {payment.paidAt && (
                        <small className="portal-payment-date">تأیید: {formatDate(payment.paidAt)}</small>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="تراکنشی وجود ندارد"
            description="برای ثبت پرداخت، وارد جزئیات سفارش شوید و از بخش وضعیت مالی اقدام کنید."
            actionHref="/account/orders"
            actionLabel="مشاهده سفارش‌ها"
          />
        )}
      </section>
    </>
  )
}
