import { Receipt } from 'lucide-react'
import { addDemoPayment, formatDate, formatMoney, getPaidTotal, type DemoOrder } from '../../data/demoStore'
import { EmptyState } from './PortalUi'

export default function InvoicesPage({ orders, onRefresh }: { orders: DemoOrder[]; onRefresh: () => void }) {
  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            مدارک مالی
          </span>
          <h2>فاکتورها</h2>
          <p>پیش‌نمایش فاکتور و مانده پرداخت هر سفارش.</p>
        </div>
      </div>
      {orders.length ? (
        <div className="portal-invoice-grid">
          {orders.map((order) => {
            const paid = getPaidTotal(order)
            const due = Math.max(0, order.total - paid)
            return (
              <article className="portal-invoice-card" key={order.id}>
                <div className="portal-invoice-head">
                  <span>
                    <Receipt size={19} />
                  </span>
                  <small>INV-{order.id.slice(-8)}</small>
                </div>
                <h3>{order.title}</h3>
                <p>
                  {order.id} · {formatDate(order.createdAt)}
                </p>
                <div className="portal-invoice-total">
                  <small>مبلغ کل</small>
                  <strong>{formatMoney(order.total)}</strong>
                </div>
                <div className="portal-invoice-foot">
                  <span>مانده: {formatMoney(due)}</span>
                  <button
                    className="button button-outline"
                    onClick={() => {
                      addDemoPayment(order.id)
                      onRefresh()
                    }}
                    disabled={due <= 0}
                  >
                    {due > 0 ? 'پرداخت آزمایشی' : 'تسویه‌شده'}
                  </button>
                </div>
                <small className="portal-disclaimer">پیش‌نمایش غیررسمی؛ فاقد شناسه مالیاتی و اعتبار حسابداری.</small>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="portal-card">
          <EmptyState
            title="فاکتوری ثبت نشده است"
            description="با ثبت سفارش، پیش‌نمایش فاکتور در این بخش ایجاد می‌شود."
          />
        </div>
      )}
    </>
  )
}
