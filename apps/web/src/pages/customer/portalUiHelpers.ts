import { ORDER_STATUS_LABELS, type OrderStatus } from '@agency/shared'

export const statusClass = (status: OrderStatus) => `status-${status}`
export const statusText = (status: OrderStatus) => ORDER_STATUS_LABELS[status]

export const budgetLabels: Record<string, string> = {
  flexible: 'انعطاف‌پذیر',
  'under-30': 'کمتر از ۳۰ میلیون',
  '30-80': '۳۰ تا ۸۰ میلیون',
  '80-150': '۸۰ تا ۱۵۰ میلیون',
  'over-150': 'بیش از ۱۵۰ میلیون',
}

export const urgencyLabels: Record<string, string> = {
  normal: 'استاندارد',
  flexible: 'منعطف',
  urgent: 'بررسی سریع‌تر',
}
