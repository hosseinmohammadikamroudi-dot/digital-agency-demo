import type { AnswerMap } from './pricing'

export type DemoOrderStatus = 'submitted' | 'reviewing' | 'in_progress' | 'completed'

export type DemoPayment = {
  id: string
  amount: number
  createdAt: string
  method: string
  installment: number
  receipt: string
}

export type DemoMessage = {
  id: string
  body: string
  sender: 'customer' | 'agency'
  createdAt: string
}

export type DemoFile = {
  id: string
  name: string
  size: number
  mimeType: string
  createdAt: string
}

export type DemoMilestone = {
  id: string
  title: string
  detail: string
  status: 'done' | 'active' | 'upcoming'
  dateLabel: string
}

export type DemoOrder = {
  id: string
  estimateId: string
  createdAt: string
  updatedAt: string
  title: string
  business: {
    name: string
    industry: string
    audience: string
    goal: string
    currentSite: string
    notes: string
  }
  services: string[]
  lineItems: { id: string; label: string; amount: number }[]
  answers?: AnswerMap
  total: number
  monthly: number
  plan: string
  budget: string
  urgency: string
  status: DemoOrderStatus
  progress: number
  nextAction: string
  milestones: DemoMilestone[]
  payments: DemoPayment[]
  messages: DemoMessage[]
  files: DemoFile[]
}

const ORDERS_KEY = 'agency-demo-orders'

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    window.dispatchEvent(new Event('agency-demo-data-changed'))
    return true
  } catch {
    return false
  }
}

export function getDemoOrders(): DemoOrder[] {
  const value = readJson<unknown>(ORDERS_KEY, [])
  return Array.isArray(value) ? (value as DemoOrder[]) : []
}

export function getDemoOrder(orderId: string): DemoOrder | undefined {
  return getDemoOrders().find((order) => order.id === orderId)
}

export function persistDemoOrder(order: DemoOrder): boolean {
  const orders = getDemoOrders()
  const index = orders.findIndex((item) => item.id === order.id)
  if (index >= 0) orders[index] = order
  else orders.unshift(order)
  return writeJson(ORDERS_KEY, orders)
}

export function createDemoOrder(input: {
  business: DemoOrder['business']
  services: string[]
  lineItems: DemoOrder['lineItems']
  answers?: AnswerMap
  total: number
  monthly: number
  plan: string
  budget: string
  urgency: string
}): DemoOrder {
  const now = new Date().toISOString()
  const estimateId = `EST-${Date.now().toString().slice(-7)}`
  const id = `ORD-${Date.now().toString().slice(-8)}`
  const hasBusinessName = Boolean(input.business.name.trim())
  const businessName = input.business.name.trim() || 'بدون نام'
  const order: DemoOrder = {
    id,
    estimateId,
    createdAt: now,
    updatedAt: now,
    title: hasBusinessName ? `پروژه ${businessName}` : 'پروژه جدید',
    business: input.business,
    services: input.services,
    lineItems: input.lineItems,
    answers: input.answers,
    total: input.total,
    monthly: input.monthly,
    plan: input.plan,
    budget: input.budget,
    urgency: input.urgency,
    status: 'submitted',
    progress: 10,
    nextAction: 'درخواست شما ثبت شده است؛ مرحله بعد بررسی نیازمندی‌ها توسط تیم استودیو است.',
    milestones: [
      {
        id: 'request',
        title: 'دریافت درخواست',
        detail: 'اطلاعات و برآورد اولیه در پنل ثبت شد.',
        status: 'done',
        dateLabel: 'تکمیل‌شده',
      },
      {
        id: 'review',
        title: 'بررسی نیازمندی‌ها',
        detail: 'دامنه پروژه و جزئیات خدمات بررسی می‌شود.',
        status: 'active',
        dateLabel: 'در انتظار بررسی',
      },
      {
        id: 'proposal',
        title: 'پیشنهاد نهایی و توافق',
        detail: 'محدوده، زمان‌بندی و شرایط مالی نهایی می‌شوند.',
        status: 'upcoming',
        dateLabel: 'برنامه‌ریزی‌نشده',
      },
      {
        id: 'execution',
        title: 'اجرا و بازبینی',
        detail: 'تحویل‌های میانی و بازخوردها در این مرحله ثبت می‌شوند.',
        status: 'upcoming',
        dateLabel: 'برنامه‌ریزی‌نشده',
      },
      {
        id: 'delivery',
        title: 'تحویل و آموزش',
        detail: 'خروجی‌های توافق‌شده و راهنمای استفاده تحویل می‌شوند.',
        status: 'upcoming',
        dateLabel: 'برنامه‌ریزی‌نشده',
      },
    ],
    payments: [],
    messages: [
      {
        id: `MSG-${Date.now()}`,
        body: 'درخواست شما با موفقیت در نسخه نمایشی ثبت شد. پیام‌ها در همین مرورگر نگهداری می‌شوند.',
        sender: 'agency',
        createdAt: now,
      },
    ],
    files: [],
  }
  persistDemoOrder(order)
  return order
}

export function addDemoPayment(orderId: string): DemoOrder | undefined {
  const order = getDemoOrder(orderId)
  if (!order) return undefined
  const installmentAmounts = [Math.round(order.total * 0.4), Math.round(order.total * 0.3)]
  installmentAmounts.push(Math.max(0, order.total - installmentAmounts[0] - installmentAmounts[1]))
  const paidBefore = order.payments.reduce((sum, payment) => sum + payment.amount, 0)
  if (paidBefore >= order.total || order.total <= 0) return order
  const amount = Math.min(
    installmentAmounts[order.payments.length] ?? order.total - paidBefore,
    order.total - paidBefore,
  )
  const now = new Date().toISOString()
  order.payments.push({
    id: `PAY-${Date.now().toString().slice(-8)}`,
    amount,
    createdAt: now,
    method: 'درگاه پرداخت آزمایشی',
    installment: order.payments.length + 1,
    receipt: `DEMO-${Date.now().toString().slice(-9)}`,
  })
  order.updatedAt = now
  persistDemoOrder(order)
  return order
}

export function addDemoMessage(orderId: string | null, body: string): DemoOrder | undefined {
  if (!orderId) return undefined
  const order = getDemoOrder(orderId)
  if (!order) return undefined
  order.messages.push({ id: `MSG-${Date.now()}`, body, sender: 'customer', createdAt: new Date().toISOString() })
  order.updatedAt = new Date().toISOString()
  persistDemoOrder(order)
  return order
}

export function addDemoFile(orderId: string, file: File): DemoOrder | undefined {
  const order = getDemoOrder(orderId)
  if (!order) return undefined
  order.files.push({
    id: `FILE-${Date.now()}`,
    name: file.name,
    size: file.size,
    mimeType: file.type || 'application/octet-stream',
    createdAt: new Date().toISOString(),
  })
  order.updatedAt = new Date().toISOString()
  persistDemoOrder(order)
  return order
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

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} بایت`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} کیلوبایت`
  return `${(bytes / (1024 * 1024)).toFixed(1)} مگابایت`
}

export function getPaidTotal(order: DemoOrder): number {
  return order.payments.reduce((sum, payment) => sum + payment.amount, 0)
}

export function getOrderStatusLabel(status: DemoOrderStatus): string {
  return { submitted: 'ثبت‌شده', reviewing: 'در حال بررسی', in_progress: 'در حال اجرا', completed: 'تحویل‌شده' }[status]
}
