import { describe, expect, it } from 'vitest'
import type { OrderStatus } from '@agency/shared'
import { filterOrders, type OrderFilterState } from './orderFilters'

const baseFilter: OrderFilterState = { query: '', status: 'all', payment: 'all', period: 'all', sort: 'newest' }
const now = Date.parse('2026-12-20T10:00:00.000Z')

type TestOrder = {
  id: string
  code: string
  title: string
  business: { name: string; industry: string }
  status: OrderStatus
  total: number
  createdAt: string
  payments: { amount: number; status?: string }[]
}

function makeOrder(
  id: string,
  options: {
    createdAt: string
    status: OrderStatus
    total: number
    paid?: number
    title?: string
    industry?: string
  },
): TestOrder {
  return {
    id,
    code: `ORD-${id}`,
    createdAt: options.createdAt,
    title: options.title ?? `پروژه ${id}`,
    business: {
      name: `کسب‌وکار ${id}`,
      industry: options.industry ?? 'خدمات',
    },
    status: options.status,
    total: options.total,
    payments: options.paid ? [{ amount: options.paid, status: 'paid' }] : [],
  }
}

const orders = [
  makeOrder('ORD-1', {
    createdAt: '2026-12-19T10:00:00.000Z',
    status: 'submitted',
    total: 1000,
    title: 'پروژه آبی',
    industry: 'فروش آنلاین',
  }),
  makeOrder('ORD-2', {
    createdAt: '2026-12-01T10:00:00.000Z',
    status: 'completed',
    total: 2000,
    paid: 2000,
    title: 'پروژه سبز',
    industry: 'آموزش',
  }),
  makeOrder('ORD-3', {
    createdAt: '2026-10-01T10:00:00.000Z',
    status: 'in_progress',
    total: 3000,
    paid: 1000,
    title: 'پروژه نارنجی',
    industry: 'سلامت',
  }),
]

const ids = (list: TestOrder[]) => list.map((order) => order.id)

describe('filterOrders', () => {
  it('sorts newest first by default and oldest first on request', () => {
    expect(ids(filterOrders(orders, baseFilter, now))).toEqual(['ORD-1', 'ORD-2', 'ORD-3'])
    expect(ids(filterOrders(orders, { ...baseFilter, sort: 'oldest' }, now))).toEqual(['ORD-3', 'ORD-2', 'ORD-1'])
  })

  it('searches id, title, business name and industry case-insensitively', () => {
    expect(ids(filterOrders(orders, { ...baseFilter, query: 'ord-2' }, now))).toEqual(['ORD-2'])
    expect(ids(filterOrders(orders, { ...baseFilter, query: 'نارنجی' }, now))).toEqual(['ORD-3'])
    expect(ids(filterOrders(orders, { ...baseFilter, query: 'آموزش' }, now))).toEqual(['ORD-2'])
    expect(ids(filterOrders(orders, { ...baseFilter, query: 'کسب‌وکار ord-1' }, now))).toEqual(['ORD-1'])
  })

  it('filters by status and payment state', () => {
    expect(ids(filterOrders(orders, { ...baseFilter, status: 'completed' }, now))).toEqual(['ORD-2'])
    expect(ids(filterOrders(orders, { ...baseFilter, payment: 'paid' }, now))).toEqual(['ORD-2'])
    expect(ids(filterOrders(orders, { ...baseFilter, payment: 'unpaid' }, now))).toEqual(['ORD-1', 'ORD-3'])
  })

  it('filters by period relative to the provided current time', () => {
    expect(ids(filterOrders(orders, { ...baseFilter, period: '7' }, now))).toEqual(['ORD-1'])
    expect(ids(filterOrders(orders, { ...baseFilter, period: '30' }, now))).toEqual(['ORD-1', 'ORD-2'])
    expect(ids(filterOrders(orders, { ...baseFilter, period: '90' }, now))).toEqual(['ORD-1', 'ORD-2', 'ORD-3'])
  })

  it('combines filters', () => {
    expect(
      ids(filterOrders(orders, { ...baseFilter, status: 'in_progress', payment: 'unpaid', period: '90' }, now)),
    ).toEqual(['ORD-3'])
    expect(filterOrders(orders, { ...baseFilter, status: 'completed', payment: 'unpaid' }, now)).toHaveLength(0)
  })
})
