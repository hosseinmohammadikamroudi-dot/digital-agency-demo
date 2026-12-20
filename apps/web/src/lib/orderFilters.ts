import { getPaidTotal, type DemoOrder } from '../data/demoStore'

export type OrderPaymentFilter = 'all' | 'paid' | 'unpaid'
export type OrderSort = 'newest' | 'oldest'

export type OrderFilterState = {
  query: string
  status: string
  payment: OrderPaymentFilter
  /** 'all' or a number of days as a string ('7' | '30' | '90'). */
  period: string
  sort: OrderSort
}

export function filterOrders(orders: readonly DemoOrder[], filters: OrderFilterState, nowMs: number): DemoOrder[] {
  const query = filters.query.trim().toLocaleLowerCase('fa-IR')
  const periodDays = Number(filters.period)
  const hasPeriod = filters.period !== 'all' && Number.isFinite(periodDays) && periodDays > 0
  return orders
    .filter(
      (order) =>
        !query ||
        `${order.id} ${order.title} ${order.business.name} ${order.business.industry}`
          .toLocaleLowerCase('fa-IR')
          .includes(query),
    )
    .filter((order) => filters.status === 'all' || order.status === filters.status)
    .filter((order) => {
      if (filters.payment === 'all') return true
      const paid = getPaidTotal(order)
      return filters.payment === 'paid' ? paid >= order.total : paid < order.total
    })
    .filter((order) => {
      if (!hasPeriod) return true
      const createdAt = new Date(order.createdAt).getTime()
      return Number.isFinite(createdAt) && nowMs - createdAt <= periodDays * 24 * 60 * 60 * 1000
    })
    .sort((a, b) =>
      filters.sort === 'newest' ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt),
    )
}
