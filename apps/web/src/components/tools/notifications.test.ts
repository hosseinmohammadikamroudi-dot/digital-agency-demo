import { describe, expect, it } from 'vitest'
import { makeNotifications } from './notifications'
import type { DemoOrder } from '../../data/demoStore'

const baseOrder: DemoOrder = {
  id: 'ORD-1',
  estimateId: 'EST-1',
  createdAt: '2026-12-18T10:00:00.000Z',
  updatedAt: '2026-12-19T10:00:00.000Z',
  title: 'پروژه آزمایشی',
  business: { name: 'کسب‌وکار', industry: '', audience: '', goal: '', currentSite: '', notes: '' },
  services: ['سئو'],
  lineItems: [],
  total: 1000,
  monthly: 0,
  plan: 'حرفه‌ای',
  budget: 'flexible',
  urgency: 'normal',
  status: 'in_progress',
  progress: 65,
  nextAction: '',
  milestones: [],
  payments: [
    { id: 'PAY-1', amount: 400, createdAt: '2026-12-20T09:00:00.000Z', method: 'دمو', installment: 1, receipt: 'R-1' },
  ],
  messages: [
    { id: 'MSG-1', body: 'پیام مشتری', sender: 'customer', createdAt: '2026-12-18T11:00:00.000Z' },
    { id: 'MSG-2', body: 'پیام استودیو', sender: 'agency', createdAt: '2026-12-19T12:00:00.000Z' },
  ],
  files: [],
}

describe('makeNotifications', () => {
  it('creates order, status, agency message and payment notifications sorted newest first', () => {
    const notifications = makeNotifications([baseOrder])
    expect(notifications.map((item) => item.type)).toEqual(['payment', 'message', 'status', 'order'])
    expect(notifications[0]).toMatchObject({ id: 'payment:PAY-1', href: '/account/payments' })
    expect(notifications[1]).toMatchObject({ id: 'message:MSG-2', body: 'پیام استودیو', href: '/account/messages' })
    expect(notifications[2]).toMatchObject({ id: 'status:ORD-1:in_progress', href: '/account/orders/ORD-1' })
    expect(notifications[3]).toMatchObject({ id: 'order:ORD-1', href: '/account/orders/ORD-1' })
  })

  it('does not add a status notification for a newly submitted order or customer-only messages', () => {
    const order: DemoOrder = {
      ...baseOrder,
      status: 'submitted',
      payments: [],
      messages: [{ id: 'MSG-3', body: 'فقط مشتری', sender: 'customer', createdAt: '2026-12-18T11:00:00.000Z' }],
    }
    const notifications = makeNotifications([order])
    expect(notifications.map((item) => item.type)).toEqual(['order'])
  })
})
