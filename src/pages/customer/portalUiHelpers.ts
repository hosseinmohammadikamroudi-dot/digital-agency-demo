import { getOrderStatusLabel, type DemoOrder } from '../../data/demoStore'

export const statusClass = (status: DemoOrder['status']) => `status-${status}`
export const statusText = (status: DemoOrder['status']) => getOrderStatusLabel(status)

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
