import { ORDER_STATUSES, ORDER_STATUS_LABELS, type OrderStatus } from '@agency/shared'
import type { PortalOrder } from '../../data/portalOrder'

export const statusOptions: { value: OrderStatus; label: string }[] = ORDER_STATUSES.map((value) => ({
  value,
  label: ORDER_STATUS_LABELS[value],
}))

export const statusClass = (status: OrderStatus) => `status-${status}`

export const serviceLabel = (order: Pick<PortalOrder, 'services'>) => order.services.join('، ') || 'خدمت مشخص نشده'
