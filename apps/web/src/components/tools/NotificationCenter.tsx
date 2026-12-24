import { useEffect, useId, useRef, useState, type MouseEvent } from 'react'
import {
  Bell,
  Check,
  CheckCheck,
  FileCheck2,
  MessageCircle,
  Receipt,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import type { Notification, NotificationType } from '@agency/shared'
import { useAuth } from '../../auth/useAuth'
import { useCurrentNotificationFeed } from '../../hooks/useNotifications'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { formatDateTime } from '../../data/portalOrder'
import { toApiError } from '../../lib/api/client'

function NotificationIcon({ type }: { type: NotificationType }) {
  if (type === 'order_message') return <MessageCircle size={16} />
  if (type === 'payment') return <Check size={16} />
  if (type === 'invoice') return <Receipt size={16} />
  if (type === 'contract') return <FileCheck2 size={16} />
  if (type === 'refund') return <RotateCcw size={16} />
  if (type === 'order_created' || type === 'order_status') return <Sparkles size={16} />
  return <Bell size={16} />
}

function notificationTone(type: NotificationType): string {
  if (type === 'payment' || type === 'refund') return 'payment'
  if (type === 'order_message') return 'message'
  if (type === 'order_status' || type === 'order_created') return 'status'
  return 'system'
}

export default function NotificationCenter() {
  const { status } = useAuth()
  const feed = useCurrentNotificationFeed()
  const [open, setOpen] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const triggerId = useId()
  const panelRef = useFocusTrap<HTMLElement>(open, () => setOpen(false))

  const authenticated = status === 'authenticated'
  const data = feed.query.data
  const notifications = data?.items ?? []
  const unreadCount = data?.unreadCount ?? 0

  useEffect(() => {
    if (!open) return
    const onOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onOutsidePointer)
    return () => document.removeEventListener('pointerdown', onOutsidePointer)
  }, [open])

  const openNotification = async (event: MouseEvent<HTMLAnchorElement>, notification: Notification) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      if (!notification.readAt) feed.mutations.markRead.mutate(notification.id)
      return
    }
    if (notification.readAt) {
      setOpen(false)
      return
    }
    event.preventDefault()
    setBusyId(notification.id)
    try {
      await feed.mutations.markRead.mutateAsync(notification.id)
    } catch {
      /* Navigation still proceeds even if marking read fails. */
    } finally {
      window.location.assign(notification.href || '/')
    }
  }

  const markAllRead = () => {
    if (!unreadCount || feed.mutations.markAllRead.isPending) return
    feed.mutations.markAllRead.mutate()
  }

  const modeLabel =
    feed.mode === 'live'
      ? 'رویدادهای زنده متصل است'
      : feed.mode === 'polling'
        ? 'به‌روزرسانی خودکار هر ۱۵ ثانیه'
        : feed.mode === 'connecting'
          ? 'در حال اتصال به رویدادهای زنده…'
          : 'اعلان‌ها روی سرور ذخیره می‌شوند'

  return (
    <div ref={rootRef} className="phase-tool-wrap">
      <button
        type="button"
        id={triggerId}
        className="phase-tool-trigger phase-notification-trigger"
        aria-label={authenticated ? `اعلان‌ها، ${unreadCount} خوانده‌نشده` : 'اعلان‌ها'}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={17} />
        <span className="phase-tool-label">اعلان‌ها</span>
        {authenticated && unreadCount > 0 && (
          <i>
            {Math.min(unreadCount, 9).toLocaleString('fa-IR')}
            {unreadCount > 9 ? '+' : ''}
          </i>
        )}
      </button>
      {open && (
        <section
          ref={panelRef}
          id={panelId}
          className="phase-notification-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby={`${panelId}-title`}
        >
          <div className="phase-panel-heading">
            <div>
              <strong id={`${panelId}-title`}>مرکز اعلان‌ها</strong>
              <small>
                {authenticated
                  ? `${unreadCount.toLocaleString('fa-IR')} اعلان خوانده‌نشده`
                  : 'برای مشاهده اعلان‌ها وارد حساب شوید'}
              </small>
            </div>
            <button
              type="button"
              onClick={markAllRead}
              disabled={!authenticated || !unreadCount || feed.mutations.markAllRead.isPending}
              aria-label="خواندن همه اعلان‌ها"
              title="خواندن همه اعلان‌ها"
            >
              <CheckCheck size={17} />
            </button>
          </div>
          <div className="phase-notification-list">
            {!authenticated ? (
              <div className="phase-tool-empty">
                <Bell size={23} />
                <strong>اعلان‌ها نیازمند ورود هستند</strong>
                <span>
                  برای مشاهده اعلان‌های سفارش‌ها، پرداخت‌ها و قراردادها ابتدا <a href="/login">وارد حساب خود شوید</a>.
                </span>
              </div>
            ) : feed.query.isLoading ? (
              <div className="phase-tool-empty">
                <span className="auth-gate-spinner" aria-hidden="true" />
                <span>در حال دریافت اعلان‌ها…</span>
              </div>
            ) : feed.query.isError ? (
              <div className="phase-tool-empty" role="alert">
                <Bell size={23} />
                <strong>دریافت اعلان‌ها ناموفق بود</strong>
                <span>{toApiError(feed.query.error).message}</span>
                <button type="button" className="button button-outline" onClick={() => void feed.query.refetch()}>
                  <RefreshCw size={14} /> تلاش دوباره
                </button>
              </div>
            ) : notifications.length ? (
              notifications.map((notification) => {
                const read = Boolean(notification.readAt)
                return (
                  <a
                    key={notification.id}
                    href={notification.href || '#'}
                    className={`phase-notification-item ${read ? 'is-read' : ''} ${
                      busyId === notification.id ? 'is-busy' : ''
                    }`}
                    onClick={(event) => void openNotification(event, notification)}
                    aria-label={`${notification.title}${read ? '' : ' (خوانده‌نشده)'}`}
                  >
                    <span className={`phase-notification-icon ${notificationTone(notification.type)}`}>
                      <NotificationIcon type={notification.type} />
                    </span>
                    <span className="phase-notification-copy">
                      <strong>{notification.title}</strong>
                      <small>{notification.body}</small>
                      <time dateTime={notification.createdAt}>{formatDateTime(notification.createdAt)}</time>
                    </span>
                    {!read && <i className="phase-unread-dot" aria-hidden="true" />}
                  </a>
                )
              })
            ) : (
              <div className="phase-tool-empty">
                <Bell size={23} />
                <strong>اعلان تازه‌ای وجود ندارد</strong>
                <span>با ثبت سفارش یا تغییر وضعیت آن، اعلان‌ها اینجا نمایش داده می‌شوند.</span>
              </div>
            )}
            {feed.query.isFetching && !feed.query.isLoading && authenticated && (
              <div className="phase-notification-refreshing" aria-live="polite">
                در حال به‌روزرسانی…
              </div>
            )}
          </div>
          <div className="phase-panel-foot">
            <span>{modeLabel}</span>
            {feed.mode === 'live' && <i className="phase-live-dot" aria-hidden="true" />}
          </div>
        </section>
      )}
    </div>
  )
}
