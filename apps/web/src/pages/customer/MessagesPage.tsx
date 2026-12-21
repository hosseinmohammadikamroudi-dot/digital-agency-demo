import { useState, type FormEvent } from 'react'
import { AlertCircle, Check, CircleHelp, Send } from 'lucide-react'
import { useSendOrderMessage } from '../../hooks/useOrders'
import { toApiError } from '../../lib/api/client'
import { formatDateTime, type PortalOrder } from '../../data/portalOrder'
import { EmptyState } from './PortalUi'

function senderLabel(sender: PortalOrder['messages'][number]['sender']): string {
  if (sender === 'customer') return 'شما'
  if (sender === 'system') return 'سیستم'
  return 'استودیو دیجیتال'
}

export default function MessagesPage({ orders }: { orders: PortalOrder[] }) {
  const [selectedId, setSelectedId] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const effectiveId = orders.some((order) => order.id === selectedId) ? selectedId : (orders[0]?.id ?? '')
  const sendMessage = useSendOrderMessage(effectiveId)
  const selectedOrder = orders.find((order) => order.id === effectiveId)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = message.trim()
    if (!effectiveId || !value) return
    setError(null)
    setNotice(null)
    try {
      await sendMessage.mutateAsync(value)
      setMessage('')
      setNotice('پیام شما ارسال شد و برای کارشناسان استودیو قابل مشاهده است.')
    } catch (requestError) {
      setError(toApiError(requestError).message)
    }
  }

  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            ارتباط با تیم
          </span>
          <h2>پیام‌ها</h2>
          <p>گفت‌وگوها را به سفارش مرتبط کنید تا زمینه مکاتبه روشن بماند.</p>
        </div>
      </div>
      {error && (
        <div className="portal-error-banner" role="alert">
          <AlertCircle size={18} />
          <div>
            <strong>ارسال پیام انجام نشد</strong>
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
      {orders.length ? (
        <section className="portal-card">
          <div className="portal-message-select">
            <label htmlFor="message-order">سفارش مرتبط</label>
            <select id="message-order" value={effectiveId} onChange={(event) => setSelectedId(event.target.value)}>
              {orders.map((order) => (
                <option value={order.id} key={order.id}>
                  {order.title} · {order.code}
                </option>
              ))}
            </select>
          </div>
          {selectedOrder && (
            <>
              <div className="portal-chat-list">
                {selectedOrder.messages.length ? (
                  selectedOrder.messages.map((item) => (
                    <article
                      className={`portal-chat-message ${
                        item.sender === 'customer' ? 'customer' : item.sender === 'system' ? 'system' : 'agency'
                      }`}
                      key={item.id}
                    >
                      <span>{senderLabel(item.sender)}</span>
                      <p>{item.body}</p>
                      <small>{formatDateTime(item.createdAt)}</small>
                    </article>
                  ))
                ) : (
                  <div className="portal-inline-empty">هنوز پیامی برای این سفارش ثبت نشده است.</div>
                )}
              </div>
              <form className="portal-message-form" onSubmit={submit}>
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
                  <Send size={16} /> {sendMessage.isPending ? 'در حال ارسال...' : 'ارسال'}
                </button>
              </form>
            </>
          )}
        </section>
      ) : (
        <div className="portal-card">
          <EmptyState
            title="گفت‌وگویی وجود ندارد"
            description="پس از ثبت سفارش، امکان ارسال پیام مرتبط با آن فراهم می‌شود."
          />
        </div>
      )}
      <div className="portal-warning-note">
        <CircleHelp size={18} />
        <p>
          پیام‌ها در سرور استودیو ذخیره می‌شوند و در پنل مدیریت برای کارشناسان قابل مشاهده هستند. پاسخ خودکار یا چت زنده
          در این نسخه فعال نیست.
        </p>
      </div>
    </>
  )
}
