import {
  DEFAULT_SERVICES,
  ORDER_EVENT_LABELS,
  ORDER_STATUS_LABELS,
  type AnswerMap,
  type BusinessInfo,
  type Contract,
  type Invoice,
  type Order,
  type OrderCustomer,
  type OrderEvent,
  type OrderStatus,
  type PaymentProvider,
  type PaymentStatus,
  type Service,
} from '@agency/shared'

export type PortalMessageSender = 'customer' | 'agency' | 'system'
export type PortalMilestoneStatus = 'done' | 'active' | 'upcoming'

export type PortalMilestone = {
  id: string
  title: string
  detail: string
  status: PortalMilestoneStatus
  dateLabel: string
}

export type PortalPayment = {
  id: string
  amount: number
  createdAt: string
  paidAt: string | null
  method: string
  provider: PaymentProvider
  status: PaymentStatus
  installment: number
  receipt: string
  refundedAmount: number
  refundedAt: string | null
}

export type PortalMessage = {
  id: string
  body: string
  sender: PortalMessageSender
  createdAt: string
}

export type PortalFile = {
  id: string
  name: string
  size: number
  mimeType: string
  status: Order['files'][number]['status']
  createdAt: string
}

export type PortalOrder = {
  id: string
  code: string
  createdAt: string
  updatedAt: string
  title: string
  business: BusinessInfo
  customer: OrderCustomer
  services: string[]
  lineItems: { id: string; label: string; amount: number }[]
  answers?: AnswerMap
  total: number
  monthly: number
  paidTotal: number
  dueTotal: number
  plan: string
  budget: string
  urgency: string
  status: OrderStatus
  progress: number
  nextAction: string
  milestones: PortalMilestone[]
  payments: PortalPayment[]
  messages: PortalMessage[]
  files: PortalFile[]
  invoices: Invoice[]
  contracts: Contract[]
  events: OrderEvent[]
}

export const PAYMENT_PROVIDER_LABELS: Record<PaymentProvider, string> = {
  demo: 'پرداخت نمایشی',
  manual: 'پرداخت دستی (تأیید کارشناس)',
  zarinpal: 'زرین‌پال',
  idpay: 'آیدی‌پی',
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'در انتظار تأیید',
  paid: 'پرداخت‌شده',
  failed: 'ناموفق',
  refunded: 'بازگشت‌داده‌شده',
  cancelled: 'لغوشده',
}

export function paymentStatusClass(status: PaymentStatus): string {
  if (status === 'paid') return 'status-completed'
  if (status === 'pending') return 'status-reviewing'
  return 'status-cancelled'
}

export function toPortalOrder(order: Order, services: readonly Service[] = []): PortalOrder {
  const serviceCatalog = services.length ? services : DEFAULT_SERVICES
  const serviceLabels = order.services.map((serviceId) => {
    const configured =
      serviceCatalog.find((service) => service.id === serviceId) ??
      DEFAULT_SERVICES.find((service) => service.id === serviceId)
    return configured?.label ?? serviceId
  })

  const answers: AnswerMap = {}
  for (const answer of order.answers) {
    answers[answer.serviceId] = {
      ...(answers[answer.serviceId] ?? {}),
      [answer.questionId]: answer.value,
    }
  }

  return {
    id: order.id,
    code: order.code,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    title: order.title,
    business: order.business,
    customer: order.customer,
    services: serviceLabels,
    lineItems: order.lineItems.map((item) => ({ id: item.id, label: item.label, amount: item.amount })),
    answers,
    total: order.total,
    monthly: order.monthly,
    paidTotal: order.paidTotal,
    dueTotal: order.dueTotal,
    plan: order.planLabel,
    budget: order.budget,
    urgency: order.urgency,
    status: order.status,
    progress: order.progress,
    nextAction: order.nextAction,
    milestones: order.milestones.map((milestone) => ({
      id: milestone.id,
      title: milestone.title,
      detail: milestone.detail,
      status: milestone.status === 'pending' ? 'upcoming' : milestone.status,
      dateLabel: milestone.dateLabel,
    })),
    payments: order.payments.map((payment, index) => ({
      id: payment.id,
      amount: payment.amount,
      createdAt: payment.createdAt,
      paidAt: payment.paidAt,
      method: PAYMENT_PROVIDER_LABELS[payment.provider] ?? payment.provider,
      provider: payment.provider,
      status: payment.status,
      installment: payment.installmentNo ?? index + 1,
      receipt: payment.receipt ?? '—',
      refundedAmount: payment.refundedAmount ?? 0,
      refundedAt: payment.refundedAt ?? null,
    })),
    messages: order.messages.map((message) => ({
      id: message.id,
      body: message.body,
      sender: message.sender === 'studio' ? 'agency' : message.sender,
      createdAt: message.createdAt,
    })),
    files: order.files.map((file) => ({
      id: file.id,
      name: file.name,
      size: file.size,
      mimeType: file.mimeType,
      status: file.status,
      createdAt: file.createdAt,
    })),
    invoices: order.invoices,
    contracts: order.contracts,
    events: order.events ?? [],
  }
}

export function orderEventLabel(event: Pick<OrderEvent, 'type'>): string {
  return ORDER_EVENT_LABELS[event.type] ?? event.type
}

function metaText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function metaMoney(value: unknown): string | null {
  return typeof value === 'number' && Number.isFinite(value) ? formatMoney(value) : null
}

export function orderEventDetail(event: Pick<OrderEvent, 'type' | 'metadata'>): string {
  const meta = event.metadata ?? {}
  switch (event.type) {
    case 'order_created': {
      const code = metaText(meta.code)
      return code ? `کد سفارش ${code}` : ''
    }
    case 'status_changed': {
      const to = metaText(meta.to)
      return to ? `وضعیت جدید: ${ORDER_STATUS_LABELS[to as OrderStatus] ?? to}` : ''
    }
    case 'file_uploaded': {
      const name = metaText(meta.name)
      return name ? `فایل «${name}»` : ''
    }
    case 'payment_created':
    case 'payment_paid':
    case 'payment_failed': {
      const parts = [
        metaMoney(meta.amount),
        metaText(meta.provider) ? PAYMENT_PROVIDER_LABELS[metaText(meta.provider) as PaymentProvider] : null,
        metaText(meta.receipt) ? `کد پیگیری ${metaText(meta.receipt)}` : null,
      ]
      return parts.filter(Boolean).join(' · ')
    }
    case 'refund_requested': {
      const amount = metaMoney(meta.amount)
      return amount ? `مبلغ درخواستی ${amount}` : ''
    }
    case 'refund_approved': {
      const parts = [
        metaMoney(meta.amount),
        metaText(meta.providerRef) ? `کد پیگیری ${metaText(meta.providerRef)}` : null,
      ]
      return parts.filter(Boolean).join(' · ')
    }
    case 'refund_rejected':
      return metaText(meta.reason) ?? ''
    case 'invoice_issued':
    case 'invoice_voided': {
      const parts = [metaText(meta.number) ? `فاکتور ${metaText(meta.number)}` : null, metaMoney(meta.amount)]
      return parts.filter(Boolean).join(' · ')
    }
    case 'contract_created':
    case 'contract_sent':
    case 'contract_cancelled':
      return metaText(meta.title) ?? ''
    case 'contract_signed': {
      const signer = metaText(meta.signerName)
      return signer ? `امضاکننده: ${signer}` : ''
    }
    case 'document_generated': {
      if (meta.entityType === 'invoice') return 'نسخه سند فاکتور آماده شد.'
      if (meta.entityType === 'contract') return 'نسخه سند قرارداد آماده شد.'
      return 'نسخه سند آماده شد.'
    }
    case 'document_failed':
      return 'تولید سند ناموفق بود و برای تلاش دوباره در صف قرار گرفت.'
    default:
      return ''
  }
}

export function formatMoney(value: number): string {
  return new Intl.NumberFormat('fa-IR').format(value) + ' تومان'
}

export function formatDate(value: string): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(value))
  } catch {
    return '—'
  }
}

export function formatDateTime(value: string): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  } catch {
    return '—'
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} بایت`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} کیلوبایت`
  return `${(bytes / (1024 * 1024)).toFixed(1)} مگابایت`
}

type PaidTotalSource = {
  paidTotal?: number
  payments?: readonly { amount: number; status?: string }[]
}

export function getPaidTotal(order: PaidTotalSource): number {
  if (typeof order.paidTotal === 'number') return order.paidTotal
  return (order.payments ?? [])
    .filter((payment) => payment.status === undefined || payment.status === 'paid')
    .reduce((sum, payment) => sum + payment.amount, 0)
}

export function getOrderStatusLabel(status: OrderStatus): string {
  return ORDER_STATUS_LABELS[status] ?? status
}
