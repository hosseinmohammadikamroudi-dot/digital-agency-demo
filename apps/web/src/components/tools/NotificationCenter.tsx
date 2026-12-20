import { useEffect, useMemo, useRef, useState } from 'react'
import { Bell, Check, CheckCheck, MessageCircle, Sparkles } from 'lucide-react'
import { formatDate, getDemoOrders, type DemoOrder } from '../../data/demoStore'
import { getReadNotificationIds, makeNotifications, saveReadNotificationIds } from './notifications'

export default function NotificationCenter() {
  const [open, setOpen] = useState(false)
  const [orders, setOrders] = useState<DemoOrder[]>(() => getDemoOrders())
  const [readIds, setReadIds] = useState<string[]>(() => getReadNotificationIds())
  const rootRef = useRef<HTMLDivElement>(null)
  const notifications = useMemo(() => makeNotifications(orders), [orders])
  const unreadCount = notifications.filter((item) => !readIds.includes(item.id)).length

  useEffect(() => {
    const refresh = () => setOrders(getDemoOrders())
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === 'agency-demo-orders') refresh()
    }
    window.addEventListener('agency-demo-data-changed', refresh)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('agency-demo-data-changed', refresh)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onOutsidePointer)
    window.addEventListener('keydown', onEscape)
    return () => {
      document.removeEventListener('pointerdown', onOutsidePointer)
      window.removeEventListener('keydown', onEscape)
    }
  }, [open])

  const markRead = (id: string) => {
    const next = [...new Set([...readIds, id])]
    setReadIds(next)
    saveReadNotificationIds(next)
  }
  const markAllRead = () => {
    const next = [...new Set([...readIds, ...notifications.map((item) => item.id)])]
    setReadIds(next)
    saveReadNotificationIds(next)
  }

  return (
    <div ref={rootRef} className="phase-tool-wrap">
      <button
        type="button"
        className="phase-tool-trigger phase-notification-trigger"
        aria-label={`اعلان‌ها، ${unreadCount} خوانده‌نشده`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={17} />
        <span className="phase-tool-label">اعلان‌ها</span>
        {unreadCount > 0 && (
          <i>
            {Math.min(unreadCount, 9).toLocaleString('fa-IR')}
            {unreadCount > 9 ? '+' : ''}
          </i>
        )}
      </button>
      {open && (
        <section className="phase-notification-panel" aria-label="مرکز اعلان‌ها">
          <div className="phase-panel-heading">
            <div>
              <strong>مرکز اعلان‌ها</strong>
              <small>{unreadCount.toLocaleString('fa-IR')} اعلان خوانده‌نشده</small>
            </div>
            <button type="button" onClick={markAllRead} disabled={!unreadCount} title="خواندن همه اعلان‌ها">
              <CheckCheck size={17} />
            </button>
          </div>
          <div className="phase-notification-list">
            {notifications.map((item) => (
              <a
                key={item.id}
                href={item.href}
                className={`phase-notification-item ${readIds.includes(item.id) ? 'is-read' : ''}`}
                onClick={() => markRead(item.id)}
              >
                <span className={`phase-notification-icon ${item.type}`}>
                  {item.type === 'message' ? (
                    <MessageCircle size={16} />
                  ) : item.type === 'payment' ? (
                    <Check size={16} />
                  ) : item.type === 'status' ? (
                    <Sparkles size={16} />
                  ) : (
                    <Bell size={16} />
                  )}
                </span>
                <span className="phase-notification-copy">
                  <strong>{item.title}</strong>
                  <small>{item.body}</small>
                  <time>{formatDate(item.createdAt)}</time>
                </span>
                {!readIds.includes(item.id) && <i className="phase-unread-dot" />}
              </a>
            ))}
            {!notifications.length && (
              <div className="phase-tool-empty">
                <Bell size={23} />
                <strong>اعلان تازه‌ای وجود ندارد</strong>
                <span>با ثبت سفارش یا به‌روزرسانی وضعیت، اعلان‌ها اینجا نمایش داده می‌شوند.</span>
              </div>
            )}
          </div>
          <div className="phase-panel-foot">اعلان‌ها از داده‌های نمایشی همین مرورگر ساخته می‌شوند.</div>
        </section>
      )}
    </div>
  )
}
