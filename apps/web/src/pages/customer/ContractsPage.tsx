import { useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Check,
  Download,
  FileCheck2,
  FileSignature,
  History,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react'
import type { ContractSignOtpResponse } from '@agency/shared'
import { useAuth } from '../../auth/useAuth'
import { formatDate, formatDateTime } from '../../data/portalOrder'
import { contractEventLabels, contractStatusClass, contractStatusLabel, openFileDownload } from '../../data/billing'
import {
  useConfirmContractSign,
  useContractDetail,
  useContractDownload,
  useContracts,
  useRequestContractSignOtp,
} from '../../hooks/useBilling'
import { toApiError } from '../../lib/api/client'
import { EmptyState } from './PortalUi'

export default function ContractsPage() {
  const { user } = useAuth()
  const contractsQuery = useContracts({ pageSize: 50 })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [code, setCode] = useState('')
  const [otp, setOtp] = useState<ContractSignOtpResponse | null>(null)

  const downloadContract = useContractDownload()
  const requestOtp = useRequestContractSignOtp()
  const confirmSign = useConfirmContractSign()

  const items = contractsQuery.data?.items ?? []
  const effectiveId = selectedId ?? items[0]?.id ?? null
  const detailQuery = useContractDetail(effectiveId)
  const detail = detailQuery.data
  const selectedListItem = items.find((item) => item.id === effectiveId)

  const selectContract = (id: string) => {
    setSelectedId(id)
    setActionError(null)
    setNotice(null)
    setOtp(null)
    setCode('')
  }

  const download = async (id: string) => {
    setActionError(null)
    setNotice(null)
    try {
      const response = await downloadContract.mutateAsync({ id })
      openFileDownload(response)
      setNotice(
        response.format === 'pdf'
          ? 'فایل PDF قرارداد آماده شد و در زبانه جدید باز شد.'
          : 'نسخه HTML قابل چاپ قرارداد آماده شد و در زبانه جدید باز شد.',
      )
    } catch (error) {
      setActionError(toApiError(error).message)
    }
  }

  const sendOtp = async () => {
    if (!effectiveId) return
    setActionError(null)
    setNotice(null)
    try {
      const trimmed = fullName.trim()
      const response = await requestOtp.mutateAsync({
        id: effectiveId,
        input: trimmed.length >= 2 ? { fullName: trimmed } : {},
      })
      setOtp(response)
      setCode('')
      setNotice(
        `کد تأیید به شماره موبایل شما ارسال شد و تا ${Math.round(response.expiresInSeconds / 60).toLocaleString('fa-IR')} دقیقه معتبر است.`,
      )
    } catch (error) {
      setActionError(toApiError(error).message)
    }
  }

  const submitSign = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!effectiveId) return
    setActionError(null)
    setNotice(null)
    if (!/^\d{6}$/.test(code.trim())) {
      setActionError('کد تأیید باید شش رقم باشد.')
      return
    }
    try {
      await confirmSign.mutateAsync({ id: effectiveId, input: { code: code.trim() } })
      setOtp(null)
      setCode('')
      setNotice('قرارداد با موفقیت امضا شد و نسخه امضاشده در سوابق ثبت گردید.')
    } catch (error) {
      setActionError(toApiError(error).message)
    }
  }

  const signing = detail?.status === 'pending_signature'

  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            اسناد همکاری
          </span>
          <h2>قراردادها</h2>
          <p>متن قرارداد، رویدادهای ممیزی، امضای الکترونیکی با کد پیامکی و نسخه قابل دانلود اسناد را مشاهده کنید.</p>
        </div>
        <button
          type="button"
          className="button button-outline"
          onClick={() => void contractsQuery.refetch()}
          disabled={contractsQuery.isFetching}
        >
          <RefreshCw size={15} /> به‌روزرسانی
        </button>
      </div>
      {actionError && (
        <div className="portal-error-banner" role="alert">
          <AlertCircle size={18} />
          <div>
            <strong>عملیات انجام نشد</strong>
            <span>{actionError}</span>
          </div>
        </div>
      )}
      {notice && (
        <div className="portal-success-banner" role="status">
          <Check size={18} />
          <div>
            <strong>{notice}</strong>
            {otp?.devCode && (
              <span>
                کد تأیید نمایشی (محیط توسعه): <code dir="ltr">{otp.devCode}</code>
              </span>
            )}
          </div>
        </div>
      )}
      <section className="portal-card">
        {contractsQuery.isLoading ? (
          <div className="portal-loading-row">
            <span className="auth-gate-spinner" aria-hidden="true" />
            در حال دریافت قراردادها...
          </div>
        ) : contractsQuery.isError ? (
          <div className="portal-empty">
            <span>
              <AlertCircle size={27} />
            </span>
            <h3>دریافت قراردادها ناموفق بود</h3>
            <p>{toApiError(contractsQuery.error).message}</p>
            <button type="button" className="button button-primary" onClick={() => void contractsQuery.refetch()}>
              تلاش دوباره <RefreshCw size={15} />
            </button>
          </div>
        ) : items.length ? (
          <div className="portal-order-list">
            {items.map((contract) => (
              <div
                className={`portal-order-row billing-contract-row ${contract.id === effectiveId ? 'is-selected' : ''}`}
                key={contract.id}
              >
                <span className="portal-order-icon">
                  <FileCheck2 size={19} />
                </span>
                <span className="portal-order-main">
                  <strong>{contract.title}</strong>
                  <small>
                    {contract.order.code} · {contract.order.title}
                    {contract.signedAt ? ` · امضا ${formatDate(contract.signedAt)}` : ''}
                  </small>
                </span>
                <span className={`portal-status ${contractStatusClass(contract.status)}`}>
                  {contractStatusLabel(contract.status)}
                </span>
                <button
                  type="button"
                  className="button button-outline admin-save-button"
                  onClick={() => selectContract(contract.id)}
                >
                  جزئیات و امضا
                </button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="قراردادی برای نمایش وجود ندارد"
            description="پس از ثبت سفارش و تنظیم قرارداد توسط استودیو، اسناد در این بخش قابل مشاهده و امضا هستند."
          />
        )}
      </section>

      {effectiveId && (
        <section className="portal-card billing-detail-card" aria-label="جزئیات قرارداد">
          <div className="portal-card-heading">
            <div>
              <span className="portal-card-eyebrow">جزئیات قرارداد</span>
              <h3>{detail?.title ?? selectedListItem?.title ?? '—'}</h3>
              <p>
                {selectedListItem
                  ? `${selectedListItem.order.code} · ${selectedListItem.order.title}`
                  : detailQuery.isLoading
                    ? 'در حال دریافت اطلاعات...'
                    : ''}
              </p>
            </div>
            <div className="admin-row-actions">
              {detail && (
                <span className={`portal-status ${contractStatusClass(detail.status)}`}>
                  {contractStatusLabel(detail.status)}
                </span>
              )}
              <button
                type="button"
                className="button button-primary admin-save-button"
                disabled={downloadContract.isPending}
                onClick={() => void download(effectiveId)}
              >
                <Download size={15} /> دانلود PDF / نسخه چاپی
              </button>
            </div>
          </div>
          {detailQuery.isLoading ? (
            <div className="portal-loading-row">
              <span className="auth-gate-spinner" aria-hidden="true" />
              در حال دریافت متن و رویدادهای قرارداد...
            </div>
          ) : detailQuery.isError ? (
            <div className="portal-error-banner" role="alert">
              <AlertCircle size={18} />
              <div>
                <strong>دریافت جزئیات قرارداد ناموفق بود</strong>
                <span>{toApiError(detailQuery.error).message}</span>
              </div>
            </div>
          ) : detail ? (
            <div className="billing-detail-body">
              {signing && (
                <div className="contract-sign-panel">
                  <div className="contract-sign-head">
                    <span>
                      <FileSignature size={19} />
                    </span>
                    <div>
                      <strong>امضای الکترونیکی ساده قرارداد</strong>
                      <p>
                        برای ثبت امضا، کد تأیید شش‌رقمی به شماره موبایل حساب شما ارسال می‌شود. با تأیید کد، نام شما،
                        زمان، نشانی IP و اثر انگشت محتوای قرارداد در سابقه ممیزی ثبت می‌گردد.
                      </p>
                    </div>
                  </div>
                  <div className="contract-sign-steps">
                    <label>
                      نام و نام خانوادگی امضاکننده
                      <input
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        placeholder="نام کامل شما"
                      />
                    </label>
                    <button
                      type="button"
                      className="button button-primary admin-save-button"
                      disabled={requestOtp.isPending}
                      onClick={() => void sendOtp()}
                    >
                      <Send size={15} /> {requestOtp.isPending ? 'در حال ارسال کد...' : 'دریافت کد تأیید پیامکی'}
                    </button>
                  </div>
                  {otp && (
                    <form className="contract-sign-steps contract-sign-confirm" onSubmit={submitSign}>
                      <label>
                        کد تأیید شش‌رقمی
                        <input
                          dir="ltr"
                          inputMode="numeric"
                          maxLength={6}
                          value={code}
                          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="------"
                        />
                      </label>
                      <button
                        type="submit"
                        className="button button-primary admin-save-button"
                        disabled={confirmSign.isPending || code.length !== 6}
                      >
                        <Check size={15} /> {confirmSign.isPending ? 'در حال ثبت امضا...' : 'تأیید و امضای قرارداد'}
                      </button>
                    </form>
                  )}
                  <small className="portal-disclaimer">
                    این امضا از نوع «الکترونیکی ساده» مبتنی بر کد یک‌بارمصرف پیامکی است و امضای الکترونیکی مطمئن یا
                    گواهی شده با گواهی دیجیتال (CA) محسوب نمی‌شود.
                  </small>
                </div>
              )}

              {detail.status === 'signed' && (
                <div className="contract-signed-box">
                  <span>
                    <ShieldCheck size={20} />
                  </span>
                  <div>
                    <strong>این قرارداد به‌صورت الکترونیکی امضا شده است.</strong>
                    <p>
                      امضاکننده: {detail.signerName || '—'} · شماره: <span dir="ltr">{detail.signerPhone || '—'}</span>{' '}
                      · زمان امضا: {detail.signedAt ? formatDateTime(detail.signedAt) : '—'}
                    </p>
                    <p>
                      روش امضا:{' '}
                      {detail.signatureMethod === 'sms_otp'
                        ? 'کد یک‌بارمصرف پیامکی (SMS OTP)'
                        : detail.signatureMethod || '—'}
                    </p>
                    {detail.contentHash && (
                      <p className="contract-hash-line">
                        اثر انگشت محتوا (SHA-256): <code dir="ltr">{detail.contentHash}</code>{' '}
                        <a href={`/contracts/verify/${detail.contentHash}`} target="_blank" rel="noreferrer">
                          استعلام اعتبار قرارداد
                        </a>
                      </p>
                    )}
                  </div>
                </div>
              )}

              {detail.body && (
                <div className="contract-body-block">
                  <h4>متن قرارداد</h4>
                  <div className="contract-body-text">{detail.body}</div>
                </div>
              )}

              <div className="contract-meta-grid">
                <div>
                  <span>تاریخ ایجاد</span>
                  <strong>{formatDateTime(detail.createdAt)}</strong>
                </div>
                {detail.sentAt && (
                  <div>
                    <span>تاریخ ارسال برای امضا</span>
                    <strong>{formatDateTime(detail.sentAt)}</strong>
                  </div>
                )}
                {detail.signedAt && (
                  <div>
                    <span>تاریخ امضا</span>
                    <strong>{formatDateTime(detail.signedAt)}</strong>
                  </div>
                )}
                {detail.contentHash && (
                  <div>
                    <span>اثر انگشت محتوا</span>
                    <strong dir="ltr" className="contract-meta-hash">
                      {detail.contentHash}
                    </strong>
                  </div>
                )}
                {detail.signerIp && (
                  <div>
                    <span>نشانی IP امضاکننده</span>
                    <strong dir="ltr">{detail.signerIp}</strong>
                  </div>
                )}
              </div>

              <div className="contract-events-block">
                <h4>
                  <History size={15} /> سابقه رویدادها و ممیزی
                </h4>
                <div className="contract-events-list">
                  {detail.events.map((event) => (
                    <div className="contract-event-row" key={event.id}>
                      <span className="contract-event-dot" />
                      <div>
                        <strong>{contractEventLabels[event.type] ?? event.type}</strong>
                        <small>{formatDateTime(event.createdAt)}</small>
                        {(event.ip || event.userAgent) && (
                          <small className="contract-event-meta" dir="ltr">
                            {[event.ip, event.userAgent].filter(Boolean).join(' · ')}
                          </small>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <small className="portal-disclaimer">
                نسخه امضاشده قرارداد غیرقابل ویرایش است. در صورت نیاز به تغییر متن، قرارداد جدیدی تنظیم و ارسال می‌شود.
              </small>
            </div>
          ) : null}
        </section>
      )}

      <div className="portal-warning-note">
        <ShieldCheck size={18} />
        <p>
          قراردادهای این بخش با امضای الکترونیکی ساده (کد تأیید پیامکی) ثبت می‌شوند و امضای الکترونیکی مطمئن یا
          گواهی‌شده با مرجع صدور گواهی (CA) نیستند. اعتبارسنجی عمومی هر قرارداد امضاشده از طریق اثر انگشت محتوای آن
          امکان‌پذیر است.
        </p>
      </div>
    </>
  )
}
