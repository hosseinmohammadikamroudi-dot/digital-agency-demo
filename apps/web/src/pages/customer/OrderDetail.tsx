import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  Activity,
  AlertCircle,
  BadgeCheck,
  Bell,
  Check,
  ChevronLeft,
  ClipboardList,
  CreditCard,
  Download,
  FileText,
  MessageCircle,
  Paperclip,
  RotateCcw,
  Send,
  Upload,
} from 'lucide-react'
import { useCatalog } from '../../hooks/useCatalog'
import { useOrderStream } from '../../hooks/useOrderStream'
import { useCreatePayment, useDownloadOrderFile, useSendOrderMessage, useUploadOrderFile } from '../../hooks/useOrders'
import { useSeo } from '../../hooks/useSeo'
import { toApiError } from '../../lib/api/client'
import {
  PAYMENT_STATUS_LABELS,
  formatDate,
  formatDateTime,
  formatFileSize,
  formatMoney,
  getPaidTotal,
  orderEventDetail,
  orderEventLabel,
  paymentStatusClass,
  type PortalOrder,
  type PortalPayment,
} from '../../data/portalOrder'
import { describeOrderAnswers } from '../../data/orderAnswers'
import RefundRequestDialog from './RefundRequestDialog'
import { budgetLabels, statusClass, statusText, urgencyLabels } from './portalUiHelpers'

const PAYMENT_FAILURE_REASONS: Record<string, string> = {
  cancelled: 'پرداخت توسط شما لغو شد یا ناموفق بود.',
  verify_failed: 'تأیید پرداخت توسط درگاه ناموفق بود.',
  verify_error: 'خطایی در ارتباط با درگاه هنگام تأیید پرداخت رخ داد.',
  gateway_not_configured: 'درگاه پرداخت در حال حاضر پیکربندی نشده است.',
  payment_not_found: 'تراکنش پرداخت پیدا نشد.',
  missing_authority: 'پاسخ درگاه ناقص بود.',
  missing_payment_id: 'شناسه پرداخت از سوی درگاه ارسال نشد.',
  order_mismatch: 'اطلاعات سفارش با تراکنش هم‌خوانی ندارد.',
}

function senderLabel(sender: PortalOrder['messages'][number]['sender']): string {
  if (sender === 'customer') return 'شما'
  if (sender === 'system') return 'سیستم'
  return 'استودیو دیجیتال'
}

export default function OrderDetail({ order }: { order: PortalOrder }) {
  const [message, setMessage] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [refundPayment, setRefundPayment] = useState<PortalPayment | null>(null)
  const catalogQuery = useCatalog()
  const sendMessage = useSendOrderMessage(order.id)
  const uploadFile = useUploadOrderFile(order.id)
  const createPayment = useCreatePayment(order.id)
  const downloadFile = useDownloadOrderFile(order.id)
  const stream = useOrderStream(order.id)
  useSeo({
    title: `سفارش ${order.code} | استودیو دیجیتال`,
    description: `جزئیات سفارش «${order.title}» شامل وضعیت پیشرفت، پرداخت‌ها، پیام‌ها، فایل‌ها و رویدادهای زنده.`,
    path: `/account/orders/${order.id}`,
    noindex: true,
  })

  const events = useMemo(() => [...order.events].sort((a, b) => b.seq - a.seq), [order.events])
  const questions = useMemo(() => catalogQuery.data?.questions ?? [], [catalogQuery.data])
  const pricingServices = catalogQuery.data?.pricingServices
  const paid = getPaidTotal(order)
  const due = Math.max(0, order.total - paid)
  const nextInstallment = order.payments.length + 1
  const answerGroups = useMemo(
    () => describeOrderAnswers(order.answers, questions, pricingServices),
    [order.answers, questions, pricingServices],
  )

  const query = useMemo(() => new URLSearchParams(window.location.search), [])
  const justCreated = query.get('created') === '1'
  const paymentResult = query.get('payment')
  const paymentReason = query.get('reason')
  const paymentRef = query.get('ref')

  const run = async (action: () => Promise<void>) => {
    setLocalError(null)
    try {
      await action()
    } catch (error) {
      setLocalError(toApiError(error).message)
    }
  }

  const startPayment = () =>
    run(async () => {
      setNotice(null)
      const result = await createPayment.mutateAsync({})
      if (result.paymentUrl) {
        window.location.assign(result.paymentUrl)
        return
      }
      setNotice('درخواست پرداخت دستی ثبت شد. پس از تأیید کارشناس، وضعیت پرداخت و فاکتور به‌روزرسانی می‌شود.')
    })

  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = message.trim()
    if (!value) return
    void run(async () => {
      await sendMessage.mutateAsync(value)
      setMessage('')
      setNotice('پیام شما ارسال شد.')
    })
  }

  const upload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    void run(async () => {
      setNotice(null)
      await uploadFile.mutateAsync(file)
      setNotice(`فایل «${file.name}» با موفقیت پیوست شد.`)
    })
  }

  const download = (fileId: string) =>
    run(async () => {
      const url = await downloadFile.mutateAsync(fileId)
      window.open(url, '_blank', 'noopener,noreferrer')
    })

  return (
    <>
      {justCreated && (
        <div className="portal-success-banner">
          <Check size={18} />
          <div>
            <strong>سفارش شما با موفقیت ثبت شد.</strong>
            <span>شناسه پیگیری {order.code} است. کارشناسان ما به‌زودی برای هماهنگی با شما تماس می‌گیرند.</span>
          </div>
        </div>
      )}
      {paymentResult === 'success' && (
        <div className="portal-success-banner">
          <BadgeCheck size={18} />
          <div>
            <strong>پرداخت با موفقیت تأیید شد.</strong>
            <span>{paymentRef ? `کد پیگیری پرداخت: ${paymentRef}` : 'فاکتور پرداخت‌شده در بخش فاکتورها ثبت شد.'}</span>
          </div>
        </div>
      )}
      {paymentResult === 'failed' && (
        <div className="portal-error-banner" role="alert">
          <AlertCircle size={18} />
          <div>
            <strong>پرداخت انجام نشد.</strong>
            <span>
              {PAYMENT_FAILURE_REASONS[paymentReason ?? ''] ?? 'تراکنش ناموفق بود. می‌توانید دوباره تلاش کنید.'}
            </span>
          </div>
        </div>
      )}
      {localError && (
        <div className="portal-error-banner" role="alert">
          <AlertCircle size={18} />
          <div>
            <strong>خطا در انجام عملیات</strong>
            <span>{localError}</span>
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
      <div className="portal-breadcrumb">
        <a href="/account/orders">سفارش‌ها</a>
        <ChevronLeft size={14} />
        <span>{order.code}</span>
      </div>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            جزئیات سفارش
          </span>
          <h2>{order.title}</h2>
          <p>
            {order.code} · ثبت‌شده در {formatDate(order.createdAt)}
          </p>
        </div>
        <span className={`portal-status ${statusClass(order.status)}`}>{statusText(order.status)}</span>
      </div>
      <div className="portal-detail-grid">
        <div className="portal-detail-main">
          <section className="portal-card">
            <div className="portal-card-heading">
              <div>
                <h3>پیشرفت و مراحل پروژه</h3>
                <p>وضعیت فعلی درخواست در مسیر همکاری</p>
              </div>
              <strong className="portal-progress-value">{order.progress.toLocaleString('fa-IR')}٪</strong>
            </div>
            <div className="portal-progress-track">
              <span style={{ width: `${order.progress}%` }} />
            </div>
            <p className="portal-next-action">
              <Bell size={16} />
              {order.nextAction}
            </p>
            <div className="portal-timeline">
              {order.milestones.map((stage) => (
                <div className={`portal-timeline-item ${stage.status}`} key={stage.id}>
                  <span className="portal-timeline-marker">{stage.status === 'done' ? <Check size={14} /> : null}</span>
                  <div>
                    <strong>{stage.title}</strong>
                    <p>{stage.detail}</p>
                    <small>{stage.dateLabel}</small>
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section className="portal-card">
            <div className="portal-card-heading">
              <div>
                <h3>رویدادهای سفارش</h3>
                <p>آخرین تغییرات وضعیت، گفت‌وگو، پرداخت و اسناد این سفارش.</p>
              </div>
              <span className={`portal-live-badge ${stream.mode}`} aria-live="polite">
                <Activity size={14} />
                {stream.mode === 'live'
                  ? 'اتصال زنده'
                  : stream.mode === 'polling'
                    ? 'به‌روزرسانی خودکار'
                    : stream.mode === 'connecting'
                      ? 'در حال اتصال...'
                      : 'غیرفعال'}
              </span>
            </div>
            {events.length ? (
              <ol className="portal-event-list" aria-label="رویدادهای سفارش">
                {events.map((event) => {
                  const detail = orderEventDetail(event)
                  return (
                    <li key={event.id} className={`portal-event-item event-${event.type}`}>
                      <span className="portal-event-dot" aria-hidden="true" />
                      <div>
                        <strong>{orderEventLabel(event)}</strong>
                        {detail && <p>{detail}</p>}
                        <small>{formatDateTime(event.createdAt)}</small>
                      </div>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <div className="portal-inline-empty">
                <Activity size={18} />
                <span>هنوز رویدادی برای این سفارش ثبت نشده است.</span>
              </div>
            )}
          </section>
          <section className="portal-card">
            <div className="portal-card-heading">
              <div>
                <h3>اقلام و خدمات سفارش</h3>
                <p>خلاصه مالی ثبت‌شده هنگام ارسال درخواست.</p>
              </div>
              <FileText size={18} />
            </div>
            <div className="portal-line-items">
              {order.lineItems.map((item) => (
                <div className="portal-finance-line" key={item.id}>
                  <span>{item.label}</span>
                  <strong>
                    {item.amount < 0 ? `− ${formatMoney(Math.abs(item.amount))}` : formatMoney(item.amount)}
                  </strong>
                </div>
              ))}
              <div className="portal-finance-line portal-line-total">
                <span>جمع برآورد اولیه</span>
                <strong>{formatMoney(order.total)}</strong>
              </div>
              {order.monthly > 0 && (
                <p className="portal-recurring-note">
                  سهم دوره‌ای تقریبی خدمات: {formatMoney(order.monthly)} در ماه؛ مبلغ نهایی به دامنه قرارداد وابسته است.
                </p>
              )}
            </div>
          </section>
          {answerGroups.length > 0 && (
            <section className="portal-card">
              <div className="portal-card-heading">
                <div>
                  <h3>پاسخ‌های نیازسنجی</h3>
                  <p>پاسخ‌هایی که هنگام تکمیل ویزارد برای هر خدمت ثبت شده‌اند.</p>
                </div>
                <ClipboardList size={18} />
              </div>
              <div className="portal-answer-groups">
                {answerGroups.map((group) => (
                  <div className="portal-answer-group" key={group.serviceId}>
                    <strong>{group.serviceLabel}</strong>
                    <dl className="portal-info-list">
                      {group.items.map((item) => (
                        <div key={item.questionId}>
                          <dt>{item.label}</dt>
                          <dd>{item.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            </section>
          )}
          <section className="portal-card">
            <div className="portal-card-heading">
              <div>
                <h3>گفت‌وگو درباره سفارش</h3>
                <p>پیام‌ها در سرور استودیو ذخیره می‌شوند و کارشناسان در همین گفت‌وگو پاسخ می‌دهند.</p>
              </div>
              <MessageCircle size={19} />
            </div>
            <div className="portal-chat-list">
              {order.messages.length ? (
                order.messages.map((item) => (
                  <article className={`portal-chat-message ${item.sender}`} key={item.id}>
                    <span>{senderLabel(item.sender)}</span>
                    <p>{item.body}</p>
                    <small>{formatDateTime(item.createdAt)}</small>
                  </article>
                ))
              ) : (
                <div className="portal-inline-empty">
                  <MessageCircle size={18} />
                  <span>هنوز پیامی برای این سفارش ثبت نشده است.</span>
                </div>
              )}
            </div>
            <form className="portal-message-form" onSubmit={send}>
              <input
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="پیام خود را بنویسید..."
                aria-label="متن پیام"
                disabled={sendMessage.isPending}
              />
              <button
                className="button button-primary"
                type="submit"
                disabled={!message.trim() || sendMessage.isPending}
              >
                <Send size={16} /> {sendMessage.isPending ? 'در حال ارسال...' : 'ارسال پیام'}
              </button>
            </form>
          </section>
          <section className="portal-card">
            <div className="portal-card-heading">
              <div>
                <h3>فایل‌های سفارش</h3>
                <p>فایل‌ها به‌صورت مستقیم روی فضای ذخیره‌سازی S3/MinIO آپلود و به سفارش پیوست می‌شوند.</p>
              </div>
              <label
                className={`button button-outline portal-upload-button ${uploadFile.isPending ? 'is-disabled' : ''}`}
              >
                <Upload size={15} /> {uploadFile.isPending ? 'در حال آپلود...' : 'افزودن فایل'}
                <input type="file" onChange={upload} disabled={uploadFile.isPending} />
              </label>
            </div>
            {order.files.length ? (
              <div className="portal-file-list">
                {order.files.map((file) => (
                  <div className="portal-file-row" key={file.id}>
                    <span>
                      <FileText size={18} />
                    </span>
                    <div>
                      <strong>{file.name}</strong>
                      <small>
                        {formatFileSize(file.size)} · {formatDate(file.createdAt)}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="portal-file-action"
                      onClick={() => void download(file.id)}
                      disabled={downloadFile.isPending}
                      aria-label={`دانلود ${file.name}`}
                    >
                      <Download size={16} /> دریافت
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="portal-inline-empty">
                <Paperclip size={18} />
                <span>هنوز فایلی برای این سفارش ثبت نشده است.</span>
              </div>
            )}
          </section>
        </div>
        <aside className="portal-detail-aside">
          <section className="portal-card portal-finance-card">
            <span className="portal-card-eyebrow">خلاصه مالی</span>
            <h3>وضعیت پرداخت</h3>
            <div className="portal-finance-line">
              <span>مبلغ برآورد</span>
              <strong>{formatMoney(order.total)}</strong>
            </div>
            <div className="portal-finance-line">
              <span>پرداخت‌شده</span>
              <strong className="positive-value">{formatMoney(paid)}</strong>
            </div>
            <div className="portal-finance-line">
              <span>مانده</span>
              <strong>{formatMoney(due)}</strong>
            </div>
            <div className="portal-progress-track">
              <span style={{ width: `${order.total ? Math.min(100, (paid / order.total) * 100) : 0}%` }} />
            </div>
            {due > 0 ? (
              <button
                className="button button-primary portal-pay-button"
                onClick={() => void startPayment()}
                disabled={createPayment.isPending || order.status === 'cancelled'}
              >
                <CreditCard size={16} />
                {createPayment.isPending ? 'در حال ایجاد درخواست...' : `پرداخت قسط ${nextInstallment}`}
              </button>
            ) : (
              <div className="portal-paid-note">
                <Check size={16} /> این سفارش تسویه شده است.
              </div>
            )}
            {order.status === 'cancelled' && (
              <small className="portal-disclaimer">برای سفارش لغوشده امکان ثبت پرداخت وجود ندارد.</small>
            )}
            {order.payments.length > 0 && (
              <div className="portal-payment-history">
                <div className="portal-payment-history-heading">
                  <strong>تراکنش‌های سفارش</strong>
                  <a href="/account/refunds">پیگیری بازپرداخت‌ها</a>
                </div>
                {order.payments.map((payment) => {
                  const remaining = payment.status === 'paid' ? Math.max(0, payment.amount - payment.refundedAmount) : 0
                  return (
                    <div className="portal-payment-item" key={payment.id}>
                      <div className="portal-payment-row">
                        <span>
                          قسط {payment.installment.toLocaleString('fa-IR')} · {formatMoney(payment.amount)}
                          <small>{payment.method}</small>
                        </span>
                        <span className={`portal-status ${paymentStatusClass(payment.status)}`}>
                          {PAYMENT_STATUS_LABELS[payment.status]}
                        </span>
                      </div>
                      {payment.refundedAmount > 0 && (
                        <small className="portal-payment-refunded">
                          بازپرداخت‌شده: {formatMoney(payment.refundedAmount)}
                          {payment.refundedAt ? ` · ${formatDate(payment.refundedAt)}` : ''}
                        </small>
                      )}
                      {remaining > 0 && (
                        <button
                          type="button"
                          className="button button-outline portal-refund-button"
                          onClick={() => setRefundPayment(payment)}
                        >
                          <RotateCcw size={14} /> درخواست بازپرداخت
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
            <small className="portal-disclaimer">
              در صورت فعال‌بودن درگاه، به صفحه پرداخت منتقل می‌شوید. در غیر این صورت درخواست پرداخت دستی ثبت و پس از
              تأیید کارشناس، فاکتور صادر می‌شود.
            </small>
          </section>
          <section className="portal-card">
            <h3>مشخصات پروژه</h3>
            <dl className="portal-info-list">
              <div>
                <dt>نام کسب‌وکار</dt>
                <dd>{order.business.name || '—'}</dd>
              </div>
              <div>
                <dt>حوزه فعالیت</dt>
                <dd>{order.business.industry || '—'}</dd>
              </div>
              <div>
                <dt>پلن انتخابی</dt>
                <dd>{order.plan}</dd>
              </div>
              <div>
                <dt>بودجه اعلامی</dt>
                <dd>{budgetLabels[order.budget] || order.budget}</dd>
              </div>
              <div>
                <dt>اولویت زمانی</dt>
                <dd>{urgencyLabels[order.urgency] || order.urgency}</dd>
              </div>
            </dl>
            <div className="portal-tags">
              {order.services.map((service) => (
                <span key={service}>{service}</span>
              ))}
            </div>
          </section>
        </aside>
      </div>
      {refundPayment && (
        <RefundRequestDialog
          payment={refundPayment}
          onClose={() => setRefundPayment(null)}
          onDone={(message) => {
            setRefundPayment(null)
            setNotice(message)
            setLocalError(null)
          }}
        />
      )}
    </>
  )
}
