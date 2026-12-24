import { useId, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, RotateCcw, X } from 'lucide-react'
import { formatMoney, type PortalPayment } from '../../data/portalOrder'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { useRequestRefund } from '../../hooks/useRefunds'
import { toApiError } from '../../lib/api/client'

export default function RefundRequestDialog({
  payment,
  onClose,
  onDone,
}: {
  payment: PortalPayment
  onClose: () => void
  onDone: (message: string) => void
}) {
  const remaining = Math.max(0, payment.amount - payment.refundedAmount)
  const [amount, setAmount] = useState(String(remaining))
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const amountRef = useRef<HTMLInputElement>(null)
  const titleId = useId()
  const dialogRef = useFocusTrap<HTMLDivElement>(true, onClose, { initialFocusRef: amountRef })
  const refundMutation = useRequestRefund()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const parsed = Number(amount.replace(/[,\s]/g, ''))
    if (!Number.isInteger(parsed) || parsed <= 0) {
      setError('مبلغ بازپرداخت باید عدد صحیح و بزرگ‌تر از صفر باشد.')
      return
    }
    if (parsed > remaining) {
      setError(`مبلغ درخواستی نمی‌تواند بیشتر از ${formatMoney(remaining)} باشد.`)
      return
    }
    if (reason.trim().length > 500) {
      setError('توضیح دلیل بازپرداخت حداکثر می‌تواند ۵۰۰ نویسه باشد.')
      return
    }
    try {
      await refundMutation.mutateAsync({
        paymentId: payment.id,
        input: { amount: parsed, reason: reason.trim() },
      })
      onDone(`درخواست بازپرداخت ${formatMoney(parsed)} ثبت شد و پس از بررسی کارشناس، نتیجه به شما اطلاع داده می‌شود.`)
    } catch (submitError) {
      setError(toApiError(submitError).message)
    }
  }

  return createPortal(
    <div
      className="portal-dialog-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !refundMutation.isPending) onClose()
      }}
    >
      <div ref={dialogRef} className="portal-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="portal-dialog-heading">
          <div>
            <span className="eyebrow">
              <i className="eyebrow-dot" />
              REFUND REQUEST
            </span>
            <h3 id={titleId}>درخواست بازپرداخت</h3>
          </div>
          <button type="button" className="icon-button" aria-label="بستن" onClick={onClose}>
            <X size={17} />
          </button>
        </div>
        <div className="portal-refund-summary">
          <span>پرداخت انتخاب‌شده</span>
          <strong>{formatMoney(payment.amount)}</strong>
          <small>
            {payment.method}
            {payment.receipt !== '—' ? ` · رسید ${payment.receipt}` : ''} · قابل بازپرداخت: {formatMoney(remaining)}
          </small>
        </div>
        <form className="portal-dialog-form" onSubmit={(event) => void submit(event)}>
          <label>
            مبلغ درخواستی (تومان)
            <input
              ref={amountRef}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              inputMode="numeric"
              dir="ltr"
              aria-describedby={`${titleId}-remaining`}
              disabled={refundMutation.isPending}
            />
            <small id={`${titleId}-remaining`}>حداکثر مبلغ قابل بازپرداخت این پرداخت: {formatMoney(remaining)}</small>
          </label>
          <label>
            دلیل درخواست (اختیاری)
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              maxLength={500}
              placeholder="توضیح کوتاهی درباره دلیل درخواست بازپرداخت بنویسید..."
              disabled={refundMutation.isPending}
            />
          </label>
          {error && (
            <div className="portal-inline-error" role="alert">
              <AlertCircle size={15} /> {error}
            </div>
          )}
          <div className="portal-dialog-actions">
            <button
              type="button"
              className="button button-outline"
              onClick={onClose}
              disabled={refundMutation.isPending}
            >
              انصراف
            </button>
            <button
              type="submit"
              className="button button-primary"
              disabled={refundMutation.isPending || remaining <= 0}
            >
              <RotateCcw size={15} />
              {refundMutation.isPending ? 'در حال ثبت...' : 'ثبت درخواست بازپرداخت'}
            </button>
          </div>
          <p className="portal-dialog-note">
            درخواست شما در وضعیت «در انتظار بررسی» ثبت می‌شود و پس از تأیید کارشناس، مبلغ به روش پرداخت اولیه بازگردانده
            می‌شود. وضعیت درخواست‌ها را می‌توانید در بخش{' '}
            <a href="/account/refunds" onClick={onClose}>
              بازپرداخت‌ها
            </a>{' '}
            پیگیری کنید.
          </p>
        </form>
      </div>
    </div>,
    document.body,
  )
}
