import { getOrderStatusLabel, type DemoOrder } from '../../data/demoStore'
import { STORAGE_KEYS } from '../../data/storageKeys'

export type DemoNotification = {
  id: string
  title: string
  body: string
  createdAt: string
  href: string
  type: 'order' | 'status' | 'message' | 'payment'
}

export function makeNotifications(orders: DemoOrder[]): DemoNotification[] {
  const notifications: DemoNotification[] = []
  for (const order of orders) {
    notifications.push({
      id: `order:${order.id}`,
      title: 'درخواست جدید ثبت شد',
      body: `${order.title} · شناسه ${order.id}`,
      createdAt: order.createdAt,
      href: `/account/orders/${order.id}`,
      type: 'order',
    })
    if (order.status !== 'submitted') {
      notifications.push({
        id: `status:${order.id}:${order.status}`,
        title: 'وضعیت سفارش به‌روزرسانی شد',
        body: `${order.title} اکنون «${getOrderStatusLabel(order.status)}» است.`,
        createdAt: order.updatedAt,
        href: `/account/orders/${order.id}`,
        type: 'status',
      })
    }
    const latestAgencyMessage = [...order.messages].reverse().find((message) => message.sender === 'agency')
    if (latestAgencyMessage) {
      notifications.push({
        id: `message:${latestAgencyMessage.id}`,
        title: 'پیام جدید از استودیو',
        body: latestAgencyMessage.body,
        createdAt: latestAgencyMessage.createdAt,
        href: '/account/messages',
        type: 'message',
      })
    }
    for (const payment of order.payments) {
      notifications.push({
        id: `payment:${payment.id}`,
        title: 'پرداخت آزمایشی ثبت شد',
        body: `${order.title} · ${payment.amount.toLocaleString('fa-IR')} تومان`,
        createdAt: payment.createdAt,
        href: '/account/payments',
        type: 'payment',
      })
    }
  }
  return notifications.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30)
}

export function getReadNotificationIds(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.notificationsRead) || '[]')
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

export function saveReadNotificationIds(ids: string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.notificationsRead, JSON.stringify(ids))
  } catch {
    /* local storage is optional */
  }
}
