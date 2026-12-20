import { ArrowUpLeft, FileText, Plus } from 'lucide-react'
import { formatDate, formatMoney } from '../../data/demoStore'
import { getSavedEstimates } from '../../data/estimates'
import { EmptyState } from './PortalUi'

export default function EstimatesPage() {
  const estimates = getSavedEstimates()
  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            پیشنهادهای ذخیره‌شده
          </span>
          <h2>برآوردهای من</h2>
          <p>برآوردهایی که از ویزارد در همین مرورگر ذخیره کرده‌اید.</p>
        </div>
        <a className="button button-primary" href="/estimate">
          برآورد جدید <Plus size={16} />
        </a>
      </div>
      <section className="portal-card">
        {estimates.length ? (
          <div className="portal-order-list">
            {estimates.map((estimate) => (
              <div className="portal-order-row" key={estimate.id}>
                <span className="portal-order-icon">
                  <FileText size={19} />
                </span>
                <span className="portal-order-main">
                  <strong>{estimate.business?.name || 'پروژه بدون نام'}</strong>
                  <small>
                    {estimate.id} · {formatDate(estimate.createdAt)} · {estimate.status || 'ذخیره‌شده'}
                    {estimate.plan ? ` · پلن ${estimate.plan}` : ''}
                  </small>
                </span>
                <strong className="portal-order-amount">{formatMoney(Number(estimate.quote?.total || 0))}</strong>
                <a
                  className="portal-inline-link"
                  href={`/estimate${estimate.planSlug ? `?plan=${estimate.planSlug}` : ''}`}
                >
                  ساخت سفارش <ArrowUpLeft size={14} />
                </a>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="برآورد ذخیره‌شده‌ای ندارید"
            description="در پایان ویزارد می‌توانید برآورد را ذخیره کنید یا مستقیماً از آن سفارش نمایشی بسازید."
          />
        )}
      </section>
    </>
  )
}
