import { describe, expect, it } from 'vitest'
import { makeNotifications } from './notifications'
import type { PortalOrder } from '../../data/portalOrder'

const baseOrder: PortalOrder = {
  id: 'ORD-1',
  code: 'ORD-1001',
  createdAt: '2026-12-18T10:00:00.000Z',
  updatedAt: '2026-12-19T10:00:00.000Z',
  title: 'پروژه آزمایشی',
  business: { name: 'کسب‌وکار', industry: '', audience: '', goal: '', currentSite: '', notes: '' },
  customer: { id: 'USER-1', phone: '09120000001', fullName: 'مشتری آزمایشی' },
  services: ['سئو'],
  lineItems: [],
  total: 1000,
  monthly: 0,
  paidTotal: 0,
  dueTotal: 1000,
  plan: 'حرفه‌ای',
  budget: 'flexible',
  urgency: 'normal',
  status: 'in_progress',
  progress: 65,
  nextAction: '',
  milestones: [],
  payments: [
    {
      id: 'PAY-1',
      amount: 400,
      createdAt: '2026-12-20T09:00:00.000Z',
      paidAt: null,
      method: 'پرداخت دستی (تأیید کارشناس)',
      provider: 'manual',
      status: 'pending',
      installment: 1,
      receipt: '—',
    },
  ],
  messages: [
    { id: 'MSG-1', body: 'پیام مشتری', sender: 'customer', createdAt: '2026-12-18T11:00:00.000Z' },
    { id: 'MSG-2', body: 'پیام استودیو', sender: 'agency', createdAt: '2026-12-19T12:00:00.000Z' },
  ],
  files: [],
  invoices: [],
  contracts: [],
}

describe('makeNotifications', () => {
  it('creates order, status, agency message and payment notifications sorted newest first', () => {
    const notifications = makeNotifications([baseOrder])
    expect(notifications.map((item) => item.type)).toEqual(['payment', 'message', 'status', 'order'])
    expect(notifications[0]).toMatchObject({
      id: 'payment:PAY-1',
      title: 'درخواست پرداخت دستی ثبت شد',
      href: '/account/payments',
    })
    expect(notifications[1]).toMatchObject({ id: 'message:MSG-2', body: 'پیام استودیو', href: '/account/messages' })
    expect(notifications[2]).toMatchObject({ id: 'status:ORD-1:in_progress', href: '/account/orders/ORD-1' })
    expect(notifications[3]).toMatchObject({ id: 'order:ORD-1', href: '/account/orders/ORD-1' })
  })

  it('labels confirmed manual payments and ignores customer-only messages', () => {
    const order: PortalOrder = {
      ...baseOrder,
      status: 'submitted',
      payments: [{ ...baseOrder.payments[0], status: 'paid', paidAt: '2026-12-20T10:00:00.000Z' }],
      messages: [{ id: 'MSG-3', body: 'فقط مشتری', sender: 'customer', createdAt: '2026-12-18T11:00:00.000Z' }],
    }
    const notifications = makeNotifications([order])
    expect(notifications.map((item) => item.type)).toEqual(['payment', 'order'])
    expect(notifications[0]).toMatchObject({ title: 'پرداخت دستی تأیید شد' })
  })

  it('does not add a status notification for a newly submitted order', () => {
    const order: PortalOrder = {
      ...baseOrder,
      status: 'submitted',
      payments: [],
      messages: [{ id: 'MSG-3', body: 'فقط مشتری', sender: 'customer', createdAt: '2026-12-18T11:00:00.000Z' }],
    }
    const notifications = makeNotifications([order])
    expect(notifications.map((item) => item.type)).toEqual(['order'])
  })
})
