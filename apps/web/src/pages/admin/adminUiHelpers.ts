import type { DemoOrder, DemoOrderStatus } from '../../data/demoStore'

export const statusOptions: { value: DemoOrderStatus; label: string }[] = [
  { value: 'submitted', label: 'ثبت‌شده' },
  { value: 'reviewing', label: 'در حال بررسی' },
  { value: 'in_progress', label: 'در حال اجرا' },
  { value: 'completed', label: 'تحویل‌شده' },
]

export const statusClass = (status: DemoOrderStatus) => `status-${status}`

export const serviceLabel = (order: DemoOrder) => order.services.join('، ') || 'خدمت مشخص نشده'
