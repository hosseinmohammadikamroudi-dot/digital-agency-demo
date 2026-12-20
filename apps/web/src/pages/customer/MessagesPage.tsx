import { useState, type FormEvent } from 'react'
import { CircleHelp, Send } from 'lucide-react'
import { addDemoMessage, formatDate, type DemoOrder } from '../../data/demoStore'
import { EmptyState } from './PortalUi'

export default function MessagesPage({ orders, onRefresh }: { orders: DemoOrder[]; onRefresh: () => void }) {
  const [selectedId, setSelectedId] = useState(orders[0]?.id || '')
  const [message, setMessage] = useState('')
  const selectedOrder = orders.find((order) => order.id === selectedId)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedId || !message.trim()) return
    addDemoMessage(selectedId, message.trim())
    setMessage('')
    onRefresh()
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
      {orders.length ? (
        <section className="portal-card">
          <div className="portal-message-select">
            <label htmlFor="message-order">سفارش مرتبط</label>
            <select id="message-order" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
              {orders.map((order) => (
                <option value={order.id} key={order.id}>
                  {order.title}
                </option>
              ))}
            </select>
          </div>
          {selectedOrder && (
            <>
              <div className="portal-chat-list">
                {selectedOrder.messages.map((item) => (
                  <article className={`portal-chat-message ${item.sender}`} key={item.id}>
                    <span>{item.sender === 'customer' ? 'شما' : 'استودیو دیجیتال'}</span>
                    <p>{item.body}</p>
                    <small>{formatDate(item.createdAt)}</small>
                  </article>
                ))}
              </div>
              <form className="portal-message-form" onSubmit={submit}>
                <input
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="پیام خود را بنویسید..."
                  aria-label="متن پیام"
                />
                <button className="button button-primary" type="submit" disabled={!message.trim()}>
                  <Send size={16} /> ارسال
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
        <p>پاسخ خودکار یا ارسال پیام به اپراتور واقعی در این نسخه فعال نیست؛ پیام‌ها فقط در مرورگر ذخیره می‌شوند.</p>
      </div>
    </>
  )
}
