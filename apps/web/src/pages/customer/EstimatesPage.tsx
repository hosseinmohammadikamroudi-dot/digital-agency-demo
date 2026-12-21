import { useState } from 'react'
import { AlertCircle, ArrowUpLeft, FileText, Plus, RefreshCw } from 'lucide-react'
import type { EstimateStatus } from '@agency/shared'
import { useEstimates } from '../../hooks/useEstimates'
import { useCreateOrder } from '../../hooks/useOrders'
import { toApiError } from '../../lib/api/client'
import { formatDate, formatMoney } from '../../data/portalOrder'
import { EmptyState } from './PortalUi'

const STATUS_LABELS: Record<EstimateStatus, string> = {
  draft: 'پیش‌نویس',
  saved: 'ذخیره‌شده',
  converted: 'تبدیل‌شده به سفارش',
  expired: 'منقضی‌شده',
}

const STATUS_CLASSES: Record<EstimateStatus, string> = {
  draft: 'status-submitted',
  saved: 'status-reviewing',
  converted: 'status-completed',
  expired: 'status-cancelled',
}

export default function EstimatesPage() {
  const estimatesQuery = useEstimates()
  const createOrder = useCreateOrder()
  const [convertingId, setConvertingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const convert = async (estimateId: string) => {
    setError(null)
    setConvertingId(estimateId)
    try {
      const order = await createOrder.mutateAsync({ estimateId })
      window.location.assign(`/account/orders/${order.id}?created=1`)
    } catch (requestError) {
      setError(toApiError(requestError).message)
      setConvertingId(null)
    }
  }

  const estimates = estimatesQuery.data ?? []

  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            پیشنهادهای ذخیره‌شده
          </span>
          <h2>برآوردهای من</h2>
          <p>برآوردهای ذخیره‌شده در حساب شما؛ هر برآورد را می‌توانید به سفارش تبدیل کنید.</p>
        </div>
        <a className="button button-primary" href="/estimate">
          برآورد جدید <Plus size={16} />
        </a>
      </div>
      {error && (
        <div className="portal-error-banner" role="alert">
          <AlertCircle size={18} />
          <div>
            <strong>تبدیل برآورد به سفارش انجام نشد</strong>
            <span>{error}</span>
          </div>
        </div>
      )}
      <section className="portal-card">
        {estimatesQuery.isLoading ? (
          <div className="portal-loading-row">
            <span className="auth-gate-spinner" aria-hidden="true" />
            در حال دریافت برآوردها...
          </div>
        ) : estimatesQuery.isError ? (
          <div className="portal-empty">
            <span>
              <RefreshCw size={27} />
            </span>
            <h3>دریافت برآوردها ناموفق بود</h3>
            <p>ارتباط با سرور برقرار نشد یا نشست شما منقضی شده است. دوباره تلاش کنید.</p>
            <button type="button" className="button button-primary" onClick={() => void estimatesQuery.refetch()}>
              تلاش دوباره <RefreshCw size={15} />
            </button>
          </div>
        ) : estimates.length ? (
          <div className="portal-order-list">
            {estimates.map((estimate) => {
              const busy = convertingId === estimate.id
              const convertible = estimate.status === 'saved' || estimate.status === 'draft'
              return (
                <div className="portal-order-row" key={estimate.id}>
                  <span className="portal-order-icon">
                    <FileText size={19} />
                  </span>
                  <span className="portal-order-main">
                    <strong>{estimate.business.name || 'پروژه بدون نام'}</strong>
                    <small>
                      {estimate.code} · {formatDate(estimate.createdAt)} · {estimate.planLabel} ·{' '}
                      <span className={`portal-status ${STATUS_CLASSES[estimate.status]}`}>
                        {STATUS_LABELS[estimate.status]}
                      </span>
                    </small>
                  </span>
                  <strong className="portal-order-amount">{formatMoney(estimate.total)}</strong>
                  {convertible ? (
                    <button
                      type="button"
                      className="button button-outline portal-estimate-convert"
                      onClick={() => void convert(estimate.id)}
                      disabled={busy}
                    >
                      {busy ? 'در حال ثبت سفارش...' : 'ثبت سفارش'}
                      <ArrowUpLeft size={14} />
                    </button>
                  ) : (
                    <span className="portal-document-note">
                      {estimate.status === 'converted' ? 'سفارش ثبت شده' : 'غیرقابل تبدیل'}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <EmptyState
            title="برآورد ذخیره‌شده‌ای ندارید"
            description="در پایان ویزارد می‌توانید برآورد را در حساب خود ذخیره کنید یا مستقیماً سفارش بسازید."
          />
        )}
      </section>
    </>
  )
}
