export const ORDER_STATUSES = ['submitted', 'reviewing', 'in_progress', 'completed', 'cancelled'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  submitted: 'ثبت‌شده',
  reviewing: 'در حال بررسی',
  in_progress: 'در حال اجرا',
  completed: 'تحویل‌شده',
  cancelled: 'لغوشده',
}

export const ESTIMATE_STATUSES = ['draft', 'saved', 'converted', 'expired'] as const
export type EstimateStatus = (typeof ESTIMATE_STATUSES)[number]

export const URGENCIES = ['normal', 'flexible', 'urgent'] as const
export type Urgency = (typeof URGENCIES)[number]

export const BUDGETS = ['flexible', 'under-30', '30-80', '80-150', 'over-150'] as const
export type Budget = (typeof BUDGETS)[number]

export const MILESTONE_STATUSES = ['pending', 'active', 'done'] as const
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number]

export const MESSAGE_SENDERS = ['customer', 'studio', 'system'] as const
export type MessageSender = (typeof MESSAGE_SENDERS)[number]

export const FILE_STATUSES = ['metadata_only', 'uploaded'] as const
export type FileStatus = (typeof FILE_STATUSES)[number]

export const PAYMENT_PROVIDERS = ['demo', 'zarinpal', 'idpay', 'manual'] as const
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number]

export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded', 'cancelled'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export const INVOICE_STATUSES = ['draft', 'issued', 'paid', 'void'] as const
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: 'پیش‌نویس',
  issued: 'صادرشده',
  paid: 'پرداخت‌شده',
  void: 'باطل‌شده',
}

export const CONTRACT_STATUSES = ['draft', 'pending_signature', 'signed', 'cancelled'] as const
export type ContractStatus = (typeof CONTRACT_STATUSES)[number]

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  draft: 'پیش‌نویس',
  pending_signature: 'در انتظار امضا',
  signed: 'امضاشده',
  cancelled: 'لغوشده',
}

export const CONTRACT_EVENT_TYPES = [
  'created',
  'updated',
  'sent',
  'otp_requested',
  'signed',
  'cancelled',
  'pdf_generated',
] as const
export type ContractEventType = (typeof CONTRACT_EVENT_TYPES)[number]

export const ARTICLE_STATUSES = ['draft', 'review', 'published', 'archived'] as const
export type ArticleStatus = (typeof ARTICLE_STATUSES)[number]

export const PDF_STATUSES = ['none', 'pending', 'ready', 'failed', 'unavailable'] as const
export type PdfStatus = (typeof PDF_STATUSES)[number]

export const PDF_STATUS_LABELS: Record<PdfStatus, string> = {
  none: 'تولید نشده',
  pending: 'در حال آماده‌سازی',
  ready: 'آماده',
  failed: 'خطا در تولید',
  unavailable: 'فقط HTML قابل چاپ',
}

export const REFUND_STATUSES = ['pending', 'approved', 'rejected'] as const
export type RefundStatus = (typeof REFUND_STATUSES)[number]

export const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  pending: 'در انتظار بررسی',
  approved: 'تأییدشده',
  rejected: 'ردشده',
}

export const NOTIFICATION_TYPES = [
  'order_created',
  'order_status',
  'order_message',
  'payment',
  'invoice',
  'contract',
  'refund',
  'system',
] as const
export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

export const ORDER_EVENT_TYPES = [
  'order_created',
  'status_changed',
  'message_customer',
  'message_studio',
  'message_system',
  'file_uploaded',
  'payment_created',
  'payment_paid',
  'payment_failed',
  'refund_requested',
  'refund_approved',
  'refund_rejected',
  'invoice_issued',
  'invoice_voided',
  'contract_created',
  'contract_sent',
  'contract_signed',
  'contract_cancelled',
  'document_generated',
  'document_failed',
] as const
export type OrderEventType = (typeof ORDER_EVENT_TYPES)[number]

export const ORDER_EVENT_LABELS: Record<OrderEventType, string> = {
  order_created: 'ثبت سفارش',
  status_changed: 'تغییر وضعیت سفارش',
  message_customer: 'پیام مشتری',
  message_studio: 'پیام استودیو',
  message_system: 'پیام سیستمی',
  file_uploaded: 'بارگذاری فایل',
  payment_created: 'ثبت پرداخت',
  payment_paid: 'تأیید پرداخت',
  payment_failed: 'ناموفق‌شدن پرداخت',
  refund_requested: 'درخواست بازپرداخت',
  refund_approved: 'تأیید بازپرداخت',
  refund_rejected: 'رد درخواست بازپرداخت',
  invoice_issued: 'صدور فاکتور',
  invoice_voided: 'ابطال فاکتور',
  contract_created: 'ایجاد قرارداد',
  contract_sent: 'ارسال قرارداد برای امضا',
  contract_signed: 'امضای قرارداد',
  contract_cancelled: 'لغو قرارداد',
  document_generated: 'تولید سند',
  document_failed: 'خطا در تولید سند',
}

export const PERMISSIONS = [
  'dashboard',
  'customers',
  'orders',
  'projects',
  'services',
  'pricing',
  'wizard',
  'content',
  'contracts',
  'invoices',
  'refunds',
  'reports',
  'roles',
  'users',
  'settings',
] as const
export type Permission = (typeof PERMISSIONS)[number]

export const PERMISSION_LABELS: Record<Permission, string> = {
  dashboard: 'داشبورد',
  customers: 'مشتریان',
  orders: 'سفارش‌ها',
  projects: 'پروژه‌ها',
  services: 'خدمات',
  pricing: 'تعرفه‌ها',
  wizard: 'فرم‌ساز ویزارد',
  content: 'محتوا',
  contracts: 'قراردادها',
  invoices: 'فاکتورها',
  refunds: 'بازپرداخت‌ها',
  reports: 'گزارش‌ها',
  roles: 'نقش‌ها و دسترسی‌ها',
  users: 'کاربران',
  settings: 'تنظیمات',
}

export type RoleDefinition = {
  id: string
  label: string
  description: string
  permissions: readonly Permission[]
}

export const ROLE_DEFINITIONS: readonly RoleDefinition[] = [
  {
    id: 'customer',
    label: 'مشتری',
    description: 'دسترسی به سفارش‌ها، برآوردها و اطلاعات حساب خود',
    permissions: [],
  },
  {
    id: 'super-admin',
    label: 'مدیر کل',
    description: 'دسترسی کامل به همه بخش‌ها',
    permissions: PERMISSIONS,
  },
  {
    id: 'sales-manager',
    label: 'مدیر فروش',
    description: 'پیگیری سرنخ‌ها، مشتریان و سفارش‌ها',
    permissions: ['dashboard', 'customers', 'orders', 'pricing'],
  },
  {
    id: 'project-manager',
    label: 'مدیر پروژه',
    description: 'مدیریت پروژه‌ها، مراحل و ارتباط با مشتری',
    permissions: ['dashboard', 'customers', 'orders', 'projects'],
  },
  {
    id: 'seo-specialist',
    label: 'کارشناس سئو',
    description: 'دسترسی به محتوای مرتبط و اطلاعات پروژه',
    permissions: ['dashboard', 'projects', 'content'],
  },
  {
    id: 'content-manager',
    label: 'مدیر محتوا',
    description: 'مدیریت مقالات و محتوای سایت',
    permissions: ['dashboard', 'content'],
  },
  {
    id: 'support-agent',
    label: 'کارشناس پشتیبانی',
    description: 'مشاهده مشتریان و پیگیری درخواست‌ها',
    permissions: ['dashboard', 'customers', 'orders', 'projects'],
  },
]

export type PlanCatalogEntry = {
  slug: string
  name: string
  english: string
  multiplier: number
  description: string
  featured: boolean
  bestFor: string
  features: readonly string[]
  note: string
}

export const PLAN_CATALOG: readonly PlanCatalogEntry[] = [
  {
    slug: 'essential',
    name: 'پایه',
    english: 'ESSENTIAL',
    multiplier: 0.9,
    description: 'برای شروع حرفه‌ای و حضور آنلاین منسجم.',
    featured: false,
    bestFor: 'کسب‌وکارهای نوپا و وب‌سایت‌های معرفی',
    features: [
      'طراحی اختصاصی صفحات اصلی',
      'نسخه واکنش‌گرا',
      'ساختار فنی و سئوی پایه',
      'فرم‌های تماس و درخواست',
      'آموزش و راهنمای مدیریت',
      'تحویل مستندات پروژه',
    ],
    note: 'دامنه محدودتر و طراحی سبک‌تر؛ ۱۰٪ کمتر از مبنای محاسبه',
  },
  {
    slug: 'professional',
    name: 'حرفه‌ای',
    english: 'PROFESSIONAL',
    multiplier: 1,
    description: 'برای کسب‌وکارهایی که به تجربه و امکانات گسترده‌تر نیاز دارند.',
    featured: true,
    bestFor: 'برندهای در حال رشد و فروشگاه‌ها',
    features: [
      'تمام امکانات پلن پایه',
      'طراحی UI/UX عمیق‌تر',
      'امکانات تعاملی و پنل پیشرفته',
      'ساختار محتوایی و سئوی گسترده‌تر',
      'اتصال سرویس‌های موردنیاز',
      'پشتیبانی اولیه طبق توافق',
    ],
    note: 'مبنای محاسبه برآورد نمایشی',
  },
  {
    slug: 'enterprise',
    name: 'سازمانی',
    english: 'ENTERPRISE',
    multiplier: 1.3,
    description: 'برای سامانه‌ها و پروژه‌های چندبخشی با نیازهای اختصاصی.',
    featured: false,
    bestFor: 'سازمان‌ها و محصولات دیجیتال پیچیده',
    features: [
      'معماری و تحلیل اختصاصی',
      'نقش‌ها و دسترسی‌های چندسطحی',
      'API و اتصال سامانه‌ها',
      'امکانات سفارشی و توسعه‌پذیر',
      'بررسی امنیت و پایش',
      'برنامه نگهداری و SLA توافقی',
    ],
    note: 'سامانه‌ها و پروژه‌های چندبخشی؛ ۳۰٪ بیشتر از مبنای محاسبه',
  },
]
