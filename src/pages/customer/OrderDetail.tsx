import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  BadgeCheck,
  Bell,
  Check,
  ChevronLeft,
  ClipboardList,
  CreditCard,
  FileText,
  MessageCircle,
  Paperclip,
  Send,
  Upload,
} from 'lucide-react'
import {
  addDemoFile,
  addDemoMessage,
  addDemoPayment,
  formatDate,
  formatFileSize,
  formatMoney,
  getPaidTotal,
  type DemoOrder,
} from '../../data/demoStore'
import { getAdminQuestions } from '../../data/adminStore'
import { describeOrderAnswers } from '../../data/orderAnswers'
import { budgetLabels, statusClass, statusText, urgencyLabels } from './portalUiHelpers'

export default function OrderDetail({ order, onRefresh }: { order: DemoOrder; onRefresh: () => void }) {
  const [message, setMessage] = useState('')
  const paid = getPaidTotal(order)
  const due = Math.max(0, order.total - paid)
  const nextInstallment = order.payments.length + 1
  const answerGroups = useMemo(() => describeOrderAnswers(order.answers, getAdminQuestions()), [order.answers])

  const paymentDone = () => {
    addDemoPayment(order.id)
    onRefresh()
  }
  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = message.trim()
    if (!value) return
    addDemoMessage(order.id, value)
    setMessage('')
    onRefresh()
  }
  const uploadFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) addDemoFile(order.id, file)
    event.target.value = ''
    onRefresh()
  }

  return (
    <>
      {new URLSearchParams(window.location.search).get('created') === '1' && (
        <div className="portal-success-banner">
          <Check size={18} />
          <div>
            <strong>سفارش نمایشی شما ثبت شد.</strong>
            <span>شناسه پیگیری {order.id} است. این اطلاعات فقط در مرورگر فعلی ذخیره شده‌اند.</span>
          </div>
        </div>
      )}
      <div className="portal-breadcrumb">
        <a href="/account/orders">سفارش‌ها</a>
        <ChevronLeft size={14} />
        <span>{order.id}</span>
      </div>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            جزئیات سفارش
          </span>
          <h2>{order.title}</h2>
          <p>
            {order.id} · ثبت‌شده در {formatDate(order.createdAt)}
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
                <p>پیام‌ها در فضای نمایشی همین مرورگر ذخیره می‌شوند.</p>
              </div>
              <MessageCircle size={19} />
            </div>
            <div className="portal-chat-list">
              {order.messages.map((item) => (
                <article className={`portal-chat-message ${item.sender}`} key={item.id}>
                  <span>{item.sender === 'customer' ? 'شما' : 'استودیو دیجیتال'}</span>
                  <p>{item.body}</p>
                  <small>
                    {new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(
                      new Date(item.createdAt),
                    )}
                  </small>
                </article>
              ))}
            </div>
            <form className="portal-message-form" onSubmit={sendMessage}>
              <input
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="پیام خود را بنویسید..."
                aria-label="متن پیام"
              />
              <button className="button button-primary" type="submit" disabled={!message.trim()}>
                <Send size={16} /> ارسال پیام
              </button>
            </form>
          </section>
          <section className="portal-card">
            <div className="portal-card-heading">
              <div>
                <h3>فایل‌های سفارش</h3>
                <p>فقط مشخصات فایل در LocalStorage ثبت می‌شود؛ محتوای فایل آپلود یا ذخیره دائمی نمی‌شود.</p>
              </div>
              <label className="button button-outline portal-upload-button">
                <Upload size={15} /> افزودن فایل
                <input type="file" onChange={uploadFile} />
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
                    <BadgeCheck size={17} />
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
            <span className="portal-card-eyebrow">خلاصه مالی · نمایشی</span>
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
              <button className="button button-primary portal-pay-button" onClick={paymentDone}>
                <CreditCard size={16} /> ثبت قسط آزمایشی {nextInstallment}
              </button>
            ) : (
              <div className="portal-paid-note">
                <Check size={16} /> تمام مبلغ نمونه پرداخت شده است.
              </div>
            )}
            <small className="portal-disclaimer">
              این عملیات به بانک یا درگاه پرداخت متصل نیست و صرفاً یک تراکنش نمایشی در مرورگر ایجاد می‌کند.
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
    </>
  )
}
