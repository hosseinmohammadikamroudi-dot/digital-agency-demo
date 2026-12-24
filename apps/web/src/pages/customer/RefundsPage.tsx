import { useState } from 'react'
import { AlertCircle, RefreshCw, RotateCcw } from 'lucide-react'
import { REFUND_STATUS_LABELS, type PaymentProvider, type RefundStatus } from '@agency/shared'
import { formatDateTime, formatMoney, PAYMENT_PROVIDER_LABELS } from '../../data/portalOrder'
import { useCustomerRefunds } from '../../hooks/useRefunds'
import { toApiError } from '../../lib/api/client'
import { EmptyState } from './PortalUi'

const FILTERS: Array<{ value: '' | RefundStatus; label: string }> = [
  { value: '', label: 'همه' },
  { value: 'pending', label: 'در انتظار بررسی' },
  { value: 'approved', label: 'تأییدشده' },
  { value: 'rejected', label: 'ردشده' },
]

function refundStatusClass(status: RefundStatus): string {
  if (status === 'approved') return 'status-completed'
  if (status === 'rejected') return 'status-cancelled'
  return 'status-reviewing'
}

export default function RefundsPage() {
  const [status, setStatus] = useState<'' | RefundStatus>('')
  const params = { pageSize: 50, ...(status ? { status } : {}) }
  const refundsQuery = useCustomerRefunds(params)
  const refunds = refundsQuery.data?.items ?? []

  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            REFUND REQUESTS
          </span>
          <h2>بازپرداخت‌ها</h2>
          <p>
            درخواست‌های بازپرداخت ثبت‌شده برای پرداخت‌های سفارش‌های شما و وضعیت بررسی آن‌ها. برای ثبت درخواست جدید، از
            بخش پرداخت‌های جزئیات سفارش اقدام کنید.
          </p>
        </div>
      </div>
      <section className="portal-card">
        <div className="portal-card-heading">
          <div>
            <h3>فهرست درخواست‌ها</h3>
            <p>{refundsQuery.data ? `${refundsQuery.data.total.toLocaleString('fa-IR')} درخواست ثبت‌شده` : '—'}</p>
          </div>
          <div className="portal-filter-tabs" role="tablist" aria-label="فیلتر وضعیت بازپرداخت">
            {FILTERS.map((filter) => (
              <button
                key={filter.value || 'all'}
                type="button"
                role="tab"
                aria-selected={status === filter.value}
                className={status === filter.value ? 'active' : ''}
                onClick={() => setStatus(filter.value)}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
        {refundsQuery.isLoading ? (
          <div className="portal-loading-row">
            <span className="auth-gate-spinner" aria-hidden="true" />
            در حال دریافت درخواست‌های بازپرداخت...
          </div>
        ) : refundsQuery.isError ? (
          <div className="portal-empty" role="alert">
            <span>
              <AlertCircle size={27} />
            </span>
            <h3>دریافت درخواست‌ها ناموفق بود</h3>
            <p>{toApiError(refundsQuery.error).message}</p>
            <button type="button" className="button button-primary" onClick={() => void refundsQuery.refetch()}>
              تلاش دوباره <RefreshCw size={15} />
            </button>
          </div>
        ) : refunds.length ? (
          <div className="portal-table-wrap">
            <table className="portal-table">
              <thead>
                <tr>
                  <th>سفارش</th>
                  <th>پرداخت</th>
                  <th>مبلغ درخواستی</th>
                  <th>دلیل</th>
                  <th>وضعیت</th>
                  <th>تاریخ ثبت</th>
                  <th>نتیجه بررسی</th>
                </tr>
              </thead>
              <tbody>
                {refunds.map((refund) => (
                  <tr key={refund.id}>
                    <td>
                      <a href={`/account/orders/${refund.orderId}`}>
                        {refund.order.title}
                        <small className="portal-cell-sub">{refund.order.code}</small>
                      </a>
                    </td>
                    <td>
                      {PAYMENT_PROVIDER_LABELS[refund.payment.provider as PaymentProvider] ?? refund.payment.provider}
                      <small className="portal-cell-sub">{refund.payment.receipt ?? '—'}</small>
                    </td>
                    <td>{formatMoney(refund.amount)}</td>
                    <td>{refund.reason || '—'}</td>
                    <td>
                      <span className={`portal-status ${refundStatusClass(refund.status)}`}>
                        {REFUND_STATUS_LABELS[refund.status]}
                      </span>
                    </td>
                    <td>{formatDateTime(refund.createdAt)}</td>
                    <td>
                      {refund.status === 'pending' ? (
                        'در انتظار بررسی کارشناس'
                      ) : (
                        <>
                          {refund.providerRef && (
                            <small className="portal-cell-sub" dir="ltr">
                              کد پیگیری: {refund.providerRef}
                            </small>
                          )}
                          {refund.reviewNote && <small className="portal-cell-sub">{refund.reviewNote}</small>}
                          {refund.reviewedAt && (
                            <small className="portal-cell-sub">{formatDateTime(refund.reviewedAt)}</small>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={status ? 'درخواستی با این وضعیت وجود ندارد' : 'درخواست بازپرداختی ثبت نشده است'}
            description="برای ثبت درخواست بازپرداخت، وارد جزئیات سفارش شوید و از بخش پرداخت‌ها اقدام کنید."
            actionHref="/account/orders"
            actionLabel="مشاهده سفارش‌ها"
          />
        )}
      </section>
      <div className="portal-refund-note">
        <RotateCcw size={16} />
        <span>
          بازپرداخت پس از تأیید کارشناس انجام می‌شود؛ برای درگاه‌های متصل، مبلغ به حساب شما بازمی‌گردد و برای پرداخت‌های
          دستی، کد پیگیری بازپرداخت توسط استودیو ثبت می‌شود.
        </span>
      </div>
    </>
  )
}
