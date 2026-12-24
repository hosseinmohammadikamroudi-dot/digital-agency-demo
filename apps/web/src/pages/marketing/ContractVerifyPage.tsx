import { AlertCircle, BadgeCheck, FileCheck2, RefreshCw, ShieldAlert } from 'lucide-react'
import { contractStatusLabel } from '../../data/billing'
import { formatDateTime } from '../../data/portalOrder'
import { useContractVerify } from '../../hooks/useBilling'
import { useSeo } from '../../hooks/useSeo'
import { toApiError } from '../../lib/api/client'
import { Breadcrumb, PageHero } from './MarketingUi'

export default function ContractVerifyPage({ hash }: { hash: string }) {
  const verifyQuery = useContractVerify(hash)
  const result = verifyQuery.data
  useSeo({
    title: 'اعتبارسنجی قرارداد | استودیو دیجیتال',
    description: 'استعلام اصالت و وضعیت امضای الکترونیکی قرارداد بر اساس اثر انگشت SHA-256 محتوا در استودیو دیجیتال.',
    path: `/contracts/verify/${encodeURIComponent(hash)}`,
    noindex: true,
  })

  return (
    <>
      <PageHero
        compact
        eyebrow="اعتبارسنجی قرارداد / VERIFY"
        title={
          <>
            استعلام اصالت
            <br />
            <span>قرارداد امضاشده</span>
          </>
        }
        description="با اثر انگشت محتوای قرارداد (SHA-256) می‌توانید اصالت و وضعیت امضای نسخه ثبت‌شده را بررسی کنید."
      />
      <Breadcrumb current="اعتبارسنجی قرارداد" />
      <section className="marketing-section">
        <div className="container">
          <div className="portal-card contract-verify-card">
            {verifyQuery.isLoading ? (
              <div className="portal-loading-row">
                <span className="auth-gate-spinner" aria-hidden="true" />
                در حال بررسی اثر انگشت قرارداد...
              </div>
            ) : verifyQuery.isError ? (
              <div className="portal-error-banner" role="alert">
                <AlertCircle size={18} />
                <div>
                  <strong>بررسی قرارداد ناموفق بود</strong>
                  <span>{toApiError(verifyQuery.error).message}</span>
                  <button
                    type="button"
                    className="button button-outline admin-save-button"
                    onClick={() => void verifyQuery.refetch()}
                  >
                    تلاش دوباره <RefreshCw size={14} />
                  </button>
                </div>
              </div>
            ) : result?.valid && result.contract ? (
              <div className="contract-verify-result is-valid">
                <span className="contract-verify-icon">
                  <BadgeCheck size={30} />
                </span>
                <h2>این قرارداد معتبر است</h2>
                <p>اثر انگشت ارائه‌شده با نسخه ثبت‌شده و امضاشده قرارداد در سامانه مطابقت دارد.</p>
                <dl className="contract-verify-list">
                  <div>
                    <dt>عنوان قرارداد</dt>
                    <dd>{result.contract.title}</dd>
                  </div>
                  <div>
                    <dt>وضعیت</dt>
                    <dd>{contractStatusLabel(result.contract.status)}</dd>
                  </div>
                  <div>
                    <dt>امضاکننده</dt>
                    <dd>{result.contract.signerName || '—'}</dd>
                  </div>
                  <div>
                    <dt>زمان امضا</dt>
                    <dd>{result.contract.signedAt ? formatDateTime(result.contract.signedAt) : '—'}</dd>
                  </div>
                  <div>
                    <dt>تاریخ ایجاد</dt>
                    <dd>{formatDateTime(result.contract.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>اثر انگشت محتوا</dt>
                    <dd dir="ltr" className="contract-meta-hash">
                      {result.contract.contentHash}
                    </dd>
                  </div>
                </dl>
                <small className="portal-disclaimer">
                  این استعلام صرفاً یکپارچگی محتوای ثبت‌شده و امضای الکترونیکی ساده سامانه را نشان می‌دهد و جایگزین
                  استعلام رسمی یا گواهی امضای دیجیتال نیست.
                </small>
              </div>
            ) : (
              <div className="contract-verify-result is-invalid">
                <span className="contract-verify-icon">
                  <ShieldAlert size={30} />
                </span>
                <h2>قرارداد معتبری پیدا نشد</h2>
                <p>
                  برای این اثر انگشت قرارداد امضاشده‌ای در سامانه ثبت نشده است. از درستی نشانی یا کد اثر انگشت اطمینان
                  حاصل کنید.
                </p>
                <code dir="ltr">{hash}</code>
              </div>
            )}
            <div className="contract-verify-foot">
              <FileCheck2 size={16} />
              <span>اعتبارسنجی از طریق نشانی عمومی سامانه و بدون نیاز به ورود به حساب انجام می‌شود.</span>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
