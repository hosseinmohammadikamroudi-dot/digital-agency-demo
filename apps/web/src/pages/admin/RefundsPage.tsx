import { useId, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, Check, CircleSlash, RefreshCw, RotateCcw, ShieldCheck, X } from 'lucide-react'
import { REFUND_STATUS_LABELS, type AdminRefund, type RefundStatus } from '@agency/shared'
import { formatDateTime, formatMoney, PAYMENT_PROVIDER_LABELS } from '../../data/portalOrder'
import { useAdminRefunds, useApproveRefund, useRejectRefund } from '../../hooks/useRefunds'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { toApiError } from '../../lib/api/client'
import { EmptyPanel, PageHeading, TablePager } from './AdminUi'

const PAGE_SIZE = 20

function refundStatusClass(status: RefundStatus): string {
  if (status === 'approved') return 'status-completed'
  if (status === 'rejected') return 'status-cancelled'
  return 'status-reviewing'
}

function RefundReviewDialog({
  refund,
  mode,
  onClose,
  onDone,
}: {
  refund: AdminRefund
  mode: 'approve' | 'reject'
  onClose: () => void
  onDone: (message: string) => void
}) {
  const approve = useApproveRefund()
  const reject = useRejectRefund()
  const [providerRef, setProviderRef] = useState('')
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const titleId = useId()
  const dialogRef = useFocusTrap<HTMLDivElement>(true, onClose)
  const pending = approve.isPending || reject.isPending
  const remaining = Math.max(0, refund.payment.amount - refund.payment.refundedAmount)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    try {
      if (mode === 'approve') {
        const trimmedRef = providerRef.trim()
        const trimmedNote = note.trim()
        await approve.mutateAsync({
          id: refund.id,
          input: {
            ...(trimmedRef ? { providerRef: trimmedRef } : {}),
            ...(trimmedNote ? { note: trimmedNote } : {}),
          },
        })
        onDone(
          `بازپرداخت ${formatMoney(refund.amount)} تأیید شد${
            trimmedRef ? ` و کد پیگیری ${trimmedRef} ثبت گردید` : ''
          }.`,
        )
      } else {
        if (!reason.trim()) {
          setError('دلیل رد درخواست بازپرداخت را وارد کنید.')
          return
        }
        await reject.mutateAsync({ id: refund.id, input: { reason: reason.trim() } })
        onDone('درخواست بازپرداخت رد شد و دلیل آن برای مشتری ثبت گردید.')
      }
    } catch (submitError) {
      setError(toApiError(submitError).message)
    }
  }

  return createPortal(
    <div
      className="portal-dialog-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onClose()
      }}
    >
      <div ref={dialogRef} className="portal-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="portal-dialog-heading">
          <div>
            <span className="eyebrow">
              <i className="eyebrow-dot" />
              {mode === 'approve' ? 'APPROVE REFUND' : 'REJECT REFUND'}
            </span>
            <h3 id={titleId}>{mode === 'approve' ? 'تأیید درخواست بازپرداخت' : 'رد درخواست بازپرداخت'}</h3>
          </div>
          <button type="button" className="icon-button" aria-label="بستن" onClick={onClose} disabled={pending}>
            <X size={17} />
          </button>
        </div>
        <div className="portal-refund-summary">
          <span>
            {refund.order.code} · {refund.order.title}
          </span>
          <strong>{formatMoney(refund.amount)}</strong>
          <small>
            مشتری: {refund.order.customer.fullName || 'مشتری'} ·{' '}
            {PAYMENT_PROVIDER_LABELS[refund.payment.provider] ?? refund.payment.provider} · باقی‌مانده پرداخت:{' '}
            {formatMoney(remaining)}
          </small>
          {refund.reason && <small>دلیل درخواست مشتری: {refund.reason}</small>}
        </div>
        <form className="portal-dialog-form" onSubmit={(event) => void submit(event)}>
          {mode === 'approve' ? (
            <>
              <label>
                کد پیگیری بازپرداخت (برای پرداخت دستی الزامی است)
                <input
                  data-autofocus
                  value={providerRef}
                  onChange={(event) => setProviderRef(event.target.value)}
                  dir="ltr"
                  maxLength={200}
                  placeholder="مثلاً REF-123456"
                  disabled={pending}
                />
                <small>
                  اگر درگاه به بازپرداخت خودکار متصل باشد، می‌توانید این فیلد را خالی بگذارید؛ در غیر این صورت شناسه
                  پیگیری بازپرداخت دستی الزامی است.
                </small>
              </label>
              <label>
                یادداشت بررسی (اختیاری)
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={2}
                  maxLength={500}
                  placeholder="توضیح کوتاه برای گزارش داخلی یا مشتری..."
                  disabled={pending}
                />
              </label>
            </>
          ) : (
            <label>
              دلیل رد درخواست
              <textarea
                data-autofocus
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                rows={3}
                maxLength={500}
                required
                placeholder="دلیل رد درخواست بازپرداخت را بنویسید..."
                disabled={pending}
              />
            </label>
          )}
          {error && (
            <div className="portal-inline-error" role="alert">
              <AlertCircle size={15} /> {error}
            </div>
          )}
          <div className="portal-dialog-actions">
            <button type="button" className="button button-outline" onClick={onClose} disabled={pending}>
              انصراف
            </button>
            <button
              type="submit"
              className={`button ${mode === 'approve' ? 'button-primary' : 'admin-row-delete'}`}
              disabled={pending}
            >
              {mode === 'approve' ? <ShieldCheck size={15} /> : <CircleSlash size={15} />}
              {pending ? 'در حال ثبت...' : mode === 'approve' ? 'تأیید و ثبت بازپرداخت' : 'رد درخواست'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}

export default function AdminRefundsPage() {
  const [statusFilter, setStatusFilter] = useState<'' | RefundStatus>('')
  const [queryFilter, setQueryFilter] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<{ refund: AdminRefund; mode: 'approve' | 'reject' } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const params = {
    page,
    pageSize: PAGE_SIZE,
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(queryFilter.trim() ? { query: queryFilter.trim() } : {}),
  }
  const refundsQuery = useAdminRefunds(params)
  const refunds = refundsQuery.data?.items ?? []
  const pendingCount = refunds.filter((refund) => refund.status === 'pending').length

  const resetPage = () => setPage(1)

  return (
    <>
      <PageHeading
        eyebrow="REFUNDS & SETTLEMENTS"
        title="مدیریت بازپرداخت‌ها"
        description="بررسی درخواست‌های بازپرداخت مشتریان، تأیید از طریق درگاه (در صورت پشتیبانی) یا ثبت شناسه پیگیری دستی و رد درخواست با ذکر دلیل."
        action={
          <button
            type="button"
            className="button button-outline"
            onClick={() => void refundsQuery.refetch()}
            disabled={refundsQuery.isFetching}
          >
            <RefreshCw size={15} /> به‌روزرسانی
          </button>
        }
      />
      {error && (
        <div className="portal-error-banner" role="alert">
          <AlertCircle size={18} />
          <div>
            <strong>عملیات انجام نشد</strong>
            <span>{error}</span>
          </div>
        </div>
      )}
      {notice && (
        <div className="portal-success-banner" role="status">
          <Check size={18} />
          <div>
            <strong>{notice}</strong>
          </div>
        </div>
      )}
      <section className="portal-card admin-card">
        <div className="admin-billing-toolbar">
          <label>
            <span>وضعیت</span>
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as '' | RefundStatus)
                resetPage()
              }}
            >
              <option value="">همه وضعیت‌ها</option>
              <option value="pending">در انتظار بررسی</option>
              <option value="approved">تأییدشده</option>
              <option value="rejected">ردشده</option>
            </select>
          </label>
          <label>
            <span>جست‌وجو</span>
            <input
              value={queryFilter}
              onChange={(event) => {
                setQueryFilter(event.target.value)
                resetPage()
              }}
              placeholder="کد سفارش، نام مشتری، تلفن یا کد پیگیری"
            />
          </label>
          <span className="admin-toolbar-note">
            {refundsQuery.data ? `${refundsQuery.data.total.toLocaleString('fa-IR')} درخواست` : '—'}
            {pendingCount > 0 ? ` · ${pendingCount.toLocaleString('fa-IR')} در انتظار در این صفحه` : ''}
          </span>
        </div>
        {refundsQuery.isLoading ? (
          <div className="portal-loading-row">
            <span className="auth-gate-spinner" aria-hidden="true" />
            در حال دریافت درخواست‌های بازپرداخت...
          </div>
        ) : refundsQuery.isError ? (
          <EmptyPanel
            title="دریافت درخواست‌های بازپرداخت ناموفق بود"
            description={toApiError(refundsQuery.error).message}
            action={
              <button type="button" className="button button-primary" onClick={() => void refundsQuery.refetch()}>
                تلاش دوباره <RefreshCw size={15} />
              </button>
            }
          />
        ) : refunds.length === 0 ? (
          <EmptyPanel
            title="درخواست بازپرداختی یافت نشد"
            description="درخواست‌های ثبت‌شده توسط مشتریان از بخش پرداخت‌های جزئیات سفارش، پس از ثبت در این فهرست نمایش داده می‌شوند."
          />
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>سفارش / مشتری</th>
                    <th>پرداخت</th>
                    <th>مبلغ درخواستی</th>
                    <th>دلیل</th>
                    <th>وضعیت</th>
                    <th>تاریخ ثبت</th>
                    <th>عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {refunds.map((refund) => (
                    <tr key={refund.id}>
                      <td>
                        <strong>{refund.order.code}</strong>
                        <small>{refund.order.title}</small>
                        <small>
                          {refund.order.customer.fullName || 'مشتری'}
                          {refund.order.customer.phone ? ` · ${refund.order.customer.phone}` : ''}
                        </small>
                      </td>
                      <td>
                        <strong>{PAYMENT_PROVIDER_LABELS[refund.payment.provider] ?? refund.payment.provider}</strong>
                        <small dir="ltr">{refund.payment.receipt ?? refund.payment.id.slice(0, 8)}</small>
                        <small>
                          پرداخت: {formatMoney(refund.payment.amount)} · بازپرداخت‌شده:{' '}
                          {formatMoney(refund.payment.refundedAmount)}
                        </small>
                      </td>
                      <td>{formatMoney(refund.amount)}</td>
                      <td className="admin-wrap-cell">{refund.reason || '—'}</td>
                      <td>
                        <span className={`portal-status ${refundStatusClass(refund.status)}`}>
                          {REFUND_STATUS_LABELS[refund.status]}
                        </span>
                        {refund.providerRef && <small dir="ltr">کد پیگیری: {refund.providerRef}</small>}
                        {refund.reviewNote && <small>{refund.reviewNote}</small>}
                      </td>
                      <td>{formatDateTime(refund.createdAt)}</td>
                      <td>
                        {refund.status === 'pending' ? (
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="button button-primary admin-table-action"
                              onClick={() => {
                                setError(null)
                                setNotice(null)
                                setSelected({ refund, mode: 'approve' })
                              }}
                            >
                              <ShieldCheck size={14} /> تأیید
                            </button>
                            <button
                              type="button"
                              className="button button-outline admin-table-action"
                              onClick={() => {
                                setError(null)
                                setNotice(null)
                                setSelected({ refund, mode: 'reject' })
                              }}
                            >
                              <CircleSlash size={14} /> رد
                            </button>
                          </div>
                        ) : (
                          <small>
                            بررسی‌شده
                            {refund.reviewedAt ? ` در ${formatDateTime(refund.reviewedAt)}` : ''}
                          </small>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TablePager
              page={page}
              pageSize={PAGE_SIZE}
              total={refundsQuery.data?.total ?? 0}
              onPage={setPage}
              busy={refundsQuery.isFetching}
            />
          </>
        )}
      </section>
      <div className="portal-refund-note">
        <RotateCcw size={16} />
        <span>
          تأیید بازپرداخت برای درگاه‌های دارای قابلیت بازپرداخت خودکار از طریق درگاه انجام می‌شود؛ برای سایر پرداخت‌ها
          ثبت کد پیگیری بازپرداخت دستی الزامی است. هر دو عملیات تأیید و رد در گزارش ممیزی ثبت می‌شوند.
        </span>
      </div>
      {selected && (
        <RefundReviewDialog
          key={`${selected.mode}-${selected.refund.id}`}
          refund={selected.refund}
          mode={selected.mode}
          onClose={() => setSelected(null)}
          onDone={(message) => {
            setSelected(null)
            setNotice(message)
            setError(null)
            void refundsQuery.refetch()
          }}
        />
      )}
    </>
  )
}
