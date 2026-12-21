import { ArrowUpLeft, Receipt } from 'lucide-react'
import { formatDate, formatMoney, getPaidTotal, type PortalOrder } from '../../data/portalOrder'
import { EmptyState } from './PortalUi'

const INVOICE_STATUS_LABELS: Record<string, string> = {
  draft: 'پیش‌نویس',
  issued: 'صادرشده',
  paid: 'پرداخت‌شده',
  overdue: 'سررسید گذشته',
  cancelled: 'لغوشده',
}

export default function InvoicesPage({ orders }: { orders: PortalOrder[] }) {
  const invoiceRows = orders.flatMap((order) => order.invoices.map((invoice) => ({ invoice, order })))

  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            مدارک مالی
          </span>
          <h2>فاکتورها</h2>
          <p>فاکتورهای صادرشده و مانده پرداخت هر سفارش را مشاهده کنید.</p>
        </div>
      </div>
      {invoiceRows.length > 0 ? (
        <div className="portal-invoice-grid">
          {invoiceRows.map(({ invoice, order }) => (
            <article className="portal-invoice-card" key={invoice.id}>
              <div className="portal-invoice-head">
                <span>
                  <Receipt size={19} />
                </span>
                <small>{invoice.number}</small>
              </div>
              <h3>{order.title}</h3>
              <p>
                {order.code} · صدور: {formatDate(invoice.issuedAt ?? invoice.createdAt)}
              </p>
              <div className="portal-invoice-total">
                <small>مبلغ فاکتور</small>
                <strong>{formatMoney(invoice.amount)}</strong>
              </div>
              <div className="portal-invoice-foot">
                <span>وضعیت: {INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status}</span>
                <a className="button button-outline" href={`/account/orders/${order.id}`}>
                  جزئیات سفارش <ArrowUpLeft size={14} />
                </a>
              </div>
              <small className="portal-disclaimer">
                این سند پیش‌نمایش داخلی است و فاکتور رسمی مالیاتی با شناسه یکتا محسوب نمی‌شود.
              </small>
            </article>
          ))}
        </div>
      ) : orders.length ? (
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
                  <small>پیش‌نمایش {order.code}</small>
                </div>
                <h3>{order.title}</h3>
                <p>
                  {order.code} · {formatDate(order.createdAt)}
                </p>
                <div className="portal-invoice-total">
                  <small>مبلغ کل سفارش</small>
                  <strong>{formatMoney(order.total)}</strong>
                </div>
                <div className="portal-invoice-foot">
                  <span>
                    پرداخت‌شده: {formatMoney(paid)} · مانده: {formatMoney(due)}
                  </span>
                  <a className="button button-outline" href={`/account/orders/${order.id}`}>
                    {due > 0 ? 'پرداخت در سفارش' : 'مشاهده سفارش'} <ArrowUpLeft size={14} />
                  </a>
                </div>
                <small className="portal-disclaimer">
                  فاکتور پس از تأیید پرداخت در همین بخش صادر می‌شود؛ این پیش‌نمایش فاقد اعتبار مالیاتی است.
                </small>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="portal-card">
          <EmptyState
            title="فاکتوری ثبت نشده است"
            description="با ثبت سفارش، پیش‌نمایش مالی و پس از پرداخت، فاکتور در این بخش نمایش داده می‌شود."
          />
        </div>
      )}
    </>
  )
}
