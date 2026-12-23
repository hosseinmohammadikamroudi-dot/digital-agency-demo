export type ServiceId = string
export type PlanSlug = string

export const LEGACY_SERVICE_IDS = ['web-design', 'ui-ux', 'seo', 'content', 'marketing', 'support', 'training'] as const
export type LegacyServiceId = (typeof LEGACY_SERVICE_IDS)[number]

/** @deprecated Kept for backwards compatibility; the catalog now supports dynamic service ids. */
export const SERVICE_IDS: readonly ServiceId[] = LEGACY_SERVICE_IDS

export const CATALOG_KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function isCatalogKey(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 2 && value.length <= 60 && CATALOG_KEY_PATTERN.test(value)
}

export type ServiceBilling = 'project' | 'monthly'
export type ServicePricingMode = 'legacy' | 'generic'
export type OptionImpacts = Record<string, number>

export type ServicePricing = {
  id: ServiceId
  label: string
  shortLabel: string
  category: string
  description: string
  basePrice: number
  billing: ServiceBilling
  pricingMode?: ServicePricingMode
  active: boolean
}

export const DEFAULT_SERVICES: ServicePricing[] = [
  {
    id: 'web-design',
    label: 'طراحی و توسعه وب‌سایت',
    shortLabel: 'طراحی وب‌سایت',
    category: 'طراحی و توسعه',
    description: 'طراحی اختصاصی و پیاده‌سازی وب‌سایت',
    basePrice: 18_000_000,
    billing: 'project',
    pricingMode: 'legacy',
    active: true,
  },
  {
    id: 'ui-ux',
    label: 'طراحی UI/UX',
    shortLabel: 'طراحی UI/UX',
    category: 'طراحی و توسعه',
    description: 'تحقیق، تجربه کاربری و طراحی رابط',
    basePrice: 9_000_000,
    billing: 'project',
    pricingMode: 'legacy',
    active: true,
  },
  {
    id: 'seo',
    label: 'سئو',
    shortLabel: 'سئو',
    category: 'رشد دیجیتال',
    description: 'بهینه‌سازی فنی، داخلی و استراتژی محتوا',
    basePrice: 6_500_000,
    billing: 'monthly',
    pricingMode: 'legacy',
    active: true,
  },
  {
    id: 'content',
    label: 'تولید محتوا',
    shortLabel: 'تولید محتوا',
    category: 'رشد دیجیتال',
    description: 'تولید و بارگذاری محتوای متنی',
    basePrice: 1_800_000,
    billing: 'monthly',
    pricingMode: 'legacy',
    active: true,
  },
  {
    id: 'marketing',
    label: 'بازاریابی دیجیتال',
    shortLabel: 'بازاریابی دیجیتال',
    category: 'رشد دیجیتال',
    description: 'مدیریت کمپین و کانال‌های بازاریابی',
    basePrice: 7_500_000,
    billing: 'monthly',
    pricingMode: 'legacy',
    active: true,
  },
  {
    id: 'support',
    label: 'پشتیبانی',
    shortLabel: 'پشتیبانی',
    category: 'خدمات پس از تحویل',
    description: 'نگهداری فنی و پشتیبانی محتوایی',
    basePrice: 2_500_000,
    billing: 'monthly',
    pricingMode: 'legacy',
    active: true,
  },
  {
    id: 'training',
    label: 'آموزش',
    shortLabel: 'آموزش',
    category: 'خدمات پس از تحویل',
    description: 'جلسات آموزش و انتقال دانش',
    basePrice: 1_200_000,
    billing: 'project',
    pricingMode: 'legacy',
    active: true,
  },
]

export type PricingQuestionType = 'select' | 'number' | 'text'

export type PricingQuestion = {
  id: string
  serviceId: ServiceId
  label: string
  type: PricingQuestionType
  options: string[]
  min?: number
  max?: number
  defaultValue?: string | number | boolean
  /** For numeric custom questions: amount in toman added per unit of the answer. */
  priceImpact?: number
  /** For select questions: amount in toman added when a specific option is chosen. */
  optionImpacts?: OptionImpacts
  required: boolean
  active: boolean
}

export const DEFAULT_QUESTIONS: PricingQuestion[] = [
  {
    id: 'siteType',
    serviceId: 'web-design',
    label: 'نوع وب‌سایت',
    type: 'select',
    options: ['شرکتی و معرفی', 'فروشگاهی', 'آموزشی', 'رزرو و نوبت‌دهی', 'سامانه اختصاصی'],
    defaultValue: 'شرکتی و معرفی',
    required: true,
    active: true,
  },
  {
    id: 'pageCount',
    serviceId: 'web-design',
    label: 'تعداد صفحات یا الگوهای اصلی',
    type: 'number',
    options: [],
    min: 3,
    max: 80,
    defaultValue: 5,
    required: true,
    active: true,
  },
  {
    id: 'complexity',
    serviceId: 'web-design',
    label: 'سطح امکانات',
    type: 'select',
    options: ['پایه', 'متوسط', 'پیشرفته'],
    defaultValue: 'پایه',
    required: true,
    active: true,
  },
  {
    id: 'roles',
    serviceId: 'web-design',
    label: 'نقش‌های کاربری',
    type: 'select',
    options: ['فقط مدیر', 'مدیر و کاربر', 'چند نقش با دسترسی متفاوت'],
    defaultValue: 'فقط مدیر',
    required: true,
    active: true,
  },
  {
    id: 'designScope',
    serviceId: 'ui-ux',
    label: 'دامنه طراحی',
    type: 'select',
    options: ['وب‌سایت', 'اپلیکیشن', 'داشبورد و پنل', 'محصول چندبخشی'],
    defaultValue: 'وب‌سایت',
    required: true,
    active: true,
  },
  {
    id: 'screenCount',
    serviceId: 'ui-ux',
    label: 'تعداد صفحات یا صفحه‌الگوها',
    type: 'number',
    options: [],
    min: 2,
    max: 100,
    defaultValue: 5,
    required: true,
    active: true,
  },
  {
    id: 'prototype',
    serviceId: 'ui-ux',
    label: 'نمونه اولیه تعاملی',
    type: 'select',
    options: ['نیاز ندارم', 'نمونه اولیه ساده', 'پروتوتایپ کامل'],
    defaultValue: 'نیاز ندارم',
    required: true,
    active: true,
  },
  {
    id: 'seoSize',
    serviceId: 'seo',
    label: 'اندازه وب‌سایت',
    type: 'select',
    options: ['کمتر از ۲۰ صفحه', '۲۰ تا ۱۰۰ صفحه', 'بیش از ۱۰۰ صفحه'],
    defaultValue: 'کمتر از ۲۰ صفحه',
    required: true,
    active: true,
  },
  {
    id: 'seoScope',
    serviceId: 'seo',
    label: 'دامنه رقابت',
    type: 'select',
    options: ['محلی', 'ملی', 'رقابت بالا یا چندمنطقه‌ای'],
    defaultValue: 'محلی',
    required: true,
    active: true,
  },
  {
    id: 'seoDuration',
    serviceId: 'seo',
    label: 'مدت همکاری اولیه',
    type: 'select',
    options: ['یک ماه', 'سه ماه', 'شش ماه'],
    defaultValue: 'یک ماه',
    required: true,
    active: true,
  },
  {
    id: 'contentType',
    serviceId: 'content',
    label: 'نوع محتوای اصلی',
    type: 'select',
    options: ['مقاله و محتوای آموزشی', 'صفحات خدمات و معرفی', 'توضیحات محصولات', 'ترکیبی'],
    defaultValue: 'مقاله و محتوای آموزشی',
    required: true,
    active: true,
  },
  {
    id: 'contentCount',
    serviceId: 'content',
    label: 'تعداد محتوا در ماه',
    type: 'number',
    options: [],
    min: 1,
    max: 80,
    defaultValue: 4,
    required: true,
    active: true,
  },
  {
    id: 'contentResearch',
    serviceId: 'content',
    label: 'تحقیق کلمات کلیدی و تقویم محتوا',
    type: 'select',
    options: ['خیر', 'بله'],
    defaultValue: 'خیر',
    required: true,
    active: true,
  },
  {
    id: 'channels',
    serviceId: 'marketing',
    label: 'کانال‌های موردنیاز',
    type: 'select',
    options: ['شبکه‌های اجتماعی', 'تبلیغات و کمپین', 'سئو و محتوا', 'ترکیبی'],
    defaultValue: 'شبکه‌های اجتماعی',
    required: true,
    active: true,
  },
  {
    id: 'marketingGoal',
    serviceId: 'marketing',
    label: 'هدف اصلی',
    type: 'select',
    options: ['آگاهی از برند', 'دریافت سرنخ و درخواست', 'فروش و تبدیل', 'بازگشت مشتری'],
    defaultValue: 'آگاهی از برند',
    required: true,
    active: true,
  },
  {
    id: 'marketingDuration',
    serviceId: 'marketing',
    label: 'مدت برنامه‌ریزی',
    type: 'select',
    options: ['یک ماه', 'سه ماه', 'شش ماه'],
    defaultValue: 'یک ماه',
    required: true,
    active: true,
  },
  {
    id: 'supportLevel',
    serviceId: 'support',
    label: 'سطح پشتیبانی',
    type: 'select',
    options: ['پایه', 'استاندارد', 'ویژه'],
    defaultValue: 'پایه',
    required: true,
    active: true,
  },
  {
    id: 'supportDuration',
    serviceId: 'support',
    label: 'مدت موردنیاز',
    type: 'select',
    options: ['یک ماه', 'سه ماه', 'شش ماه'],
    defaultValue: 'یک ماه',
    required: true,
    active: true,
  },
  {
    id: 'supportScope',
    serviceId: 'support',
    label: 'حوزه پشتیبانی',
    type: 'select',
    options: ['فنی', 'محتوا', 'فنی و محتوا'],
    defaultValue: 'فنی',
    required: true,
    active: true,
  },
  {
    id: 'trainingFormat',
    serviceId: 'training',
    label: 'شیوه آموزش',
    type: 'select',
    options: ['جلسه آنلاین', 'جلسه حضوری با توافق', 'ویدئو و مستندات', 'ترکیبی'],
    defaultValue: 'جلسه آنلاین',
    required: true,
    active: true,
  },
  {
    id: 'trainingSessions',
    serviceId: 'training',
    label: 'تعداد جلسات',
    type: 'number',
    options: [],
    min: 1,
    max: 30,
    defaultValue: 2,
    required: true,
    active: true,
  },
  {
    id: 'trainingAudience',
    serviceId: 'training',
    label: 'مخاطب آموزش',
    type: 'select',
    options: ['مدیر سایت', 'تیم محتوا', 'تیم فنی', 'چند گروه'],
    defaultValue: 'مدیر سایت',
    required: true,
    active: true,
  },
]

export type PricingExtra = {
  id: string
  label: string
  price: number
  manualQuote?: boolean
}

export const EXTRAS: PricingExtra[] = [
  { id: 'pwa', label: 'افزودن قابلیت PWA', price: 3_500_000 },
  { id: 'advanced-security', label: 'بررسی امنیت و سخت‌سازی تکمیلی', price: 2_800_000 },
  { id: 'analytics', label: 'راه‌اندازی تحلیل و رویدادهای تبدیل', price: 2_200_000 },
  { id: 'priority', label: 'اولویت زمانی بالاتر', price: 0, manualQuote: true },
]

export const DEFAULT_PLAN: PlanSlug = 'professional'

export const LEGACY_PLAN_SLUGS = ['essential', 'professional', 'enterprise'] as const
export type LegacyPlanSlug = (typeof LEGACY_PLAN_SLUGS)[number]

export const PLAN_PRICING: Record<string, { slug: PlanSlug; name: string; multiplier: number; note: string }> = {
  essential: {
    slug: 'essential',
    name: 'پایه',
    multiplier: 0.9,
    note: 'دامنه محدودتر و طراحی سبک‌تر؛ ۱۰٪ کمتر از مبنای محاسبه',
  },
  professional: {
    slug: 'professional',
    name: 'حرفه‌ای',
    multiplier: 1,
    note: 'مبنای محاسبه برآورد نمایشی',
  },
  enterprise: {
    slug: 'enterprise',
    name: 'سازمانی',
    multiplier: 1.3,
    note: 'سامانه‌ها و پروژه‌های چندبخشی؛ ۳۰٪ بیشتر از مبنای محاسبه',
  },
}

export const PLAN_SLUGS: readonly PlanSlug[] = LEGACY_PLAN_SLUGS

export function isServiceId(value: unknown): value is ServiceId {
  return isCatalogKey(value)
}

export function isPlanSlug(value: unknown): value is PlanSlug {
  return isCatalogKey(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function nonNegativeNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : fallback
}

/** Normalizes stored admin overrides against the canonical service catalog. */
export function getEffectiveServices(stored: unknown): ServicePricing[] {
  const overrides = new Map<string, Record<string, unknown>>()
  if (Array.isArray(stored)) {
    for (const item of stored) {
      if (isRecord(item) && typeof item.id === 'string') overrides.set(item.id, item)
    }
  }
  return DEFAULT_SERVICES.map((service) => {
    const override = overrides.get(service.id)
    if (!override) return { ...service }
    return {
      ...service,
      label: typeof override.label === 'string' && override.label.trim() ? override.label.trim() : service.label,
      category:
        typeof override.category === 'string' && override.category.trim() ? override.category.trim() : service.category,
      description:
        typeof override.description === 'string' && override.description.trim()
          ? override.description.trim()
          : service.description,
      basePrice: nonNegativeNumber(override.basePrice, service.basePrice),
      billing: override.billing === 'monthly' || override.billing === 'project' ? override.billing : service.billing,
      pricingMode:
        override.pricingMode === 'generic' || override.pricingMode === 'legacy'
          ? override.pricingMode
          : (service.pricingMode ?? 'legacy'),
      active: typeof override.active === 'boolean' ? override.active : service.active,
    }
  })
}

const QUESTION_TYPES: PricingQuestionType[] = ['select', 'number', 'text']

function normalizeCustomQuestion(item: Record<string, unknown>): PricingQuestion | null {
  if (typeof item.id !== 'string' || !item.id.trim()) return null
  if (!isServiceId(item.serviceId)) return null
  if (typeof item.label !== 'string' || !item.label.trim()) return null
  if (!QUESTION_TYPES.includes(item.type as PricingQuestionType)) return null
  const type = item.type as PricingQuestionType
  const options =
    type === 'select' && Array.isArray(item.options)
      ? item.options.filter((option): option is string => typeof option === 'string' && option.trim().length > 0)
      : []
  const optionImpacts: OptionImpacts = {}
  if (type === 'select' && isRecord(item.optionImpacts)) {
    for (const [option, impact] of Object.entries(item.optionImpacts)) {
      if (typeof impact === 'number' && Number.isFinite(impact) && impact !== 0) {
        optionImpacts[option] = impact
      }
    }
  }
  return {
    id: item.id,
    serviceId: item.serviceId,
    label: item.label.trim(),
    type,
    options,
    min: typeof item.min === 'number' && Number.isFinite(item.min) ? item.min : undefined,
    max: typeof item.max === 'number' && Number.isFinite(item.max) ? item.max : undefined,
    defaultValue:
      typeof item.defaultValue === 'string' ||
      typeof item.defaultValue === 'number' ||
      typeof item.defaultValue === 'boolean'
        ? item.defaultValue
        : undefined,
    priceImpact:
      type === 'number' &&
      typeof item.priceImpact === 'number' &&
      Number.isFinite(item.priceImpact) &&
      item.priceImpact > 0
        ? item.priceImpact
        : undefined,
    ...(Object.keys(optionImpacts).length > 0 ? { optionImpacts } : {}),
    required: item.required === true,
    active: item.active !== false,
  }
}

/** Merges stored overrides with all built-in questions and appends valid custom questions. */
export function getEffectiveQuestions(stored: unknown): PricingQuestion[] {
  const storedItems = (Array.isArray(stored) ? stored : []).filter(isRecord)
  const overrides = new Map<string, Record<string, unknown>>()
  for (const item of storedItems) {
    if (typeof item.id === 'string') overrides.set(item.id, item)
  }
  const defaults = DEFAULT_QUESTIONS.map((question) => {
    const override = overrides.get(question.id)
    if (!override) return { ...question, options: [...question.options] }
    return {
      ...question,
      label: typeof override.label === 'string' && override.label.trim() ? override.label.trim() : question.label,
      options:
        question.type === 'select' &&
        Array.isArray(override.options) &&
        override.options.length > 0 &&
        override.options.every((option) => typeof option === 'string' && option.trim().length > 0)
          ? (override.options as string[])
          : [...question.options],
      active: typeof override.active === 'boolean' ? override.active : question.active,
      required: typeof override.required === 'boolean' ? override.required : question.required,
    }
  })
  const defaultIds = new Set(DEFAULT_QUESTIONS.map((question) => question.id))
  const seenCustom = new Set<string>()
  const custom: PricingQuestion[] = []
  for (const item of storedItems) {
    if (typeof item.id !== 'string' || defaultIds.has(item.id) || seenCustom.has(item.id)) continue
    const question = normalizeCustomQuestion(item)
    if (!question) continue
    seenCustom.add(question.id)
    custom.push(question)
  }
  return [...defaults, ...custom]
}

export function getPackageDiscountRate(serviceCount: number): number {
  if (serviceCount >= 3) return 0.07
  if (serviceCount === 2) return 0.03
  return 0
}

export type AnswerValue = string | number | boolean
export type AnswerMap = Record<string, Record<string, AnswerValue>>
export type QuoteLineItem = { id: string; label: string; amount: number }

export type Quote = {
  items: QuoteLineItem[]
  extras: QuoteLineItem[]
  plan: PlanSlug
  planLabel: string
  planMultiplier: number
  serviceTotal: number
  extrasTotal: number
  planAdjustment: number
  subtotal: number
  discountRate: number
  discount: number
  total: number
  monthly: number
  recurringServiceIds: ServiceId[]
  selectedExtras: string[]
}

export type PlanPricingInput = {
  slug: PlanSlug
  name: string
  multiplier: number
}

export type QuoteCalculationInput = {
  selected: readonly ServiceId[]
  answers: AnswerMap
  selectedExtras: readonly string[]
  plan: unknown
  services: readonly ServicePricing[]
  questions?: readonly PricingQuestion[]
  plans?: readonly PlanPricingInput[]
}

const defaultQuestionsById = new Map(DEFAULT_QUESTIONS.map((question) => [question.id, question]))
const defaultServicesById = new Map(DEFAULT_SERVICES.map((service) => [service.id, service]))

function numericAnswer(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

function optionAnswer(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.length > 0 ? value : fallback
}

function getNumberAnswer(answers: AnswerMap, serviceId: ServiceId, questionId: string, fallback: number): number {
  const defaultValue = defaultQuestionsById.get(questionId)?.defaultValue
  const base = typeof defaultValue === 'number' ? defaultValue : fallback
  return numericAnswer(answers[serviceId]?.[questionId], base)
}

function getOptionAnswer(answers: AnswerMap, serviceId: ServiceId, questionId: string, fallback: string): string {
  const defaultValue = defaultQuestionsById.get(questionId)?.defaultValue
  const base = typeof defaultValue === 'string' ? defaultValue : fallback
  return optionAnswer(answers[serviceId]?.[questionId], base)
}

function getServiceAmount(service: ServicePricing, answers: AnswerMap, questions: readonly PricingQuestion[]): number {
  const id = service.id
  let amount = service.basePrice
  const pricingMode =
    service.pricingMode ??
    (defaultServicesById.has(id) ? (defaultServicesById.get(id)?.pricingMode ?? 'legacy') : 'generic')
  if (pricingMode === 'legacy' && id === 'web-design') {
    const pageCount = getNumberAnswer(answers, id, 'pageCount', 5)
    const complexity = getOptionAnswer(answers, id, 'complexity', 'پایه')
    const roles = getOptionAnswer(answers, id, 'roles', 'فقط مدیر')
    amount += Math.max(0, pageCount - 5) * 650_000
    amount += complexity === 'پیشرفته' ? 12_000_000 : complexity === 'متوسط' ? 5_000_000 : 0
    amount += roles === 'چند نقش با دسترسی متفاوت' ? 6_500_000 : 0
  }
  if (pricingMode === 'legacy' && id === 'ui-ux') {
    const screenCount = getNumberAnswer(answers, id, 'screenCount', 5)
    const prototype = getOptionAnswer(answers, id, 'prototype', 'نیاز ندارم')
    amount += Math.max(0, screenCount - 5) * 420_000
    amount += prototype === 'پروتوتایپ کامل' ? 3_500_000 : prototype === 'نمونه اولیه ساده' ? 1_500_000 : 0
  }
  if (pricingMode === 'legacy' && id === 'seo') {
    const scope = getOptionAnswer(answers, id, 'seoScope', 'محلی')
    amount *= scope === 'رقابت بالا یا چندمنطقه‌ای' ? 1.8 : scope === 'ملی' ? 1.35 : 1
  }
  if (pricingMode === 'legacy' && id === 'content') {
    amount *= Math.max(1, getNumberAnswer(answers, id, 'contentCount', 4))
  }
  if (pricingMode === 'legacy' && id === 'marketing') {
    const channels = getOptionAnswer(answers, id, 'channels', 'شبکه‌های اجتماعی')
    amount *= channels === 'ترکیبی' ? 1.8 : 1.25
  }
  if (pricingMode === 'legacy' && id === 'support') {
    const level = getOptionAnswer(answers, id, 'supportLevel', 'پایه')
    amount *= level === 'ویژه' ? 2 : level === 'استاندارد' ? 1.4 : 1
  }
  if (pricingMode === 'legacy' && id === 'training') {
    amount *= Math.max(1, getNumberAnswer(answers, id, 'trainingSessions', 2))
  }
  for (const question of questions) {
    if (question.serviceId !== id || !question.active) continue
    if (question.type === 'select' && question.optionImpacts) {
      const selected = optionAnswer(
        answers[id]?.[question.id],
        typeof question.defaultValue === 'string' ? question.defaultValue : (question.options[0] ?? ''),
      )
      const impact = question.optionImpacts[selected]
      if (typeof impact === 'number' && Number.isFinite(impact)) {
        amount += impact
      }
      continue
    }
    if (question.type !== 'number' || !question.priceImpact) continue
    const fallback = typeof question.defaultValue === 'number' ? question.defaultValue : (question.min ?? 0)
    amount += Math.max(0, numericAnswer(answers[id]?.[question.id], fallback)) * question.priceImpact
  }
  return Math.max(0, Math.round(amount))
}

/**
 * Expands user answers with effective defaults for every active question of the
 * selected services, so saved estimates and orders keep a complete answer set.
 * Unanswered free-text custom questions are omitted instead of storing blanks.
 */
export function resolveAnswers(
  selected: readonly ServiceId[],
  questions: readonly PricingQuestion[],
  answers: AnswerMap,
): AnswerMap {
  const resolved: AnswerMap = {}
  for (const serviceId of selected) {
    const entries: Record<string, AnswerValue> = {}
    const existing = answers[serviceId]
    if (existing) {
      for (const [key, value] of Object.entries(existing)) {
        if (value !== undefined) entries[key] = value
      }
    }
    for (const question of questions) {
      if (question.serviceId !== serviceId || !question.active) continue
      if (entries[question.id] !== undefined) continue
      if (question.defaultValue !== undefined) {
        entries[question.id] = question.defaultValue
      } else if (question.type === 'select' && question.options.length > 0) {
        entries[question.id] = question.options[0]
      } else if (question.type === 'number') {
        entries[question.id] = question.min ?? 0
      }
    }
    if (Object.keys(entries).length > 0) resolved[serviceId] = entries
  }
  return resolved
}

export function calculateQuote(input: QuoteCalculationInput): Quote {
  const serviceMap = new Map<string, ServicePricing>()
  for (const service of DEFAULT_SERVICES) serviceMap.set(service.id, service)
  for (const service of input.services) serviceMap.set(service.id, service)

  const questions = input.questions ?? DEFAULT_QUESTIONS
  const selected = [...new Set(input.selected)].filter((id): id is ServiceId => serviceMap.has(id))
  const items: QuoteLineItem[] = selected.map((id) => {
    const service = serviceMap.get(id) as ServicePricing
    return { id, label: service.label, amount: getServiceAmount(service, input.answers, questions) }
  })
  const serviceTotal = items.reduce((sum, item) => sum + item.amount, 0)

  const selectedExtras = [...new Set(input.selectedExtras)]
  const extras: QuoteLineItem[] = []
  for (const extraId of selectedExtras) {
    const extra = EXTRAS.find((item) => item.id === extraId)
    if (!extra || extra.manualQuote || extra.price <= 0) continue
    extras.push({ id: extra.id, label: extra.label, amount: extra.price })
  }
  const extrasTotal = extras.reduce((sum, item) => sum + item.amount, 0)

  const planSlug: PlanSlug = isPlanSlug(input.plan) ? input.plan : DEFAULT_PLAN
  const planMap = new Map<PlanSlug, PlanPricingInput>()
  for (const slug of PLAN_SLUGS) {
    const fallback = PLAN_PRICING[slug]
    planMap.set(slug, { slug, name: fallback.name, multiplier: fallback.multiplier })
  }
  for (const plan of input.plans ?? []) {
    planMap.set(plan.slug, { slug: plan.slug, name: plan.name, multiplier: plan.multiplier })
  }
  const planPricing = planMap.get(planSlug) ?? {
    slug: DEFAULT_PLAN,
    name: PLAN_PRICING[DEFAULT_PLAN].name,
    multiplier: PLAN_PRICING[DEFAULT_PLAN].multiplier,
  }
  const planAdjustment = Math.round((serviceTotal + extrasTotal) * (planPricing.multiplier - 1))
  const subtotal = serviceTotal + extrasTotal + planAdjustment
  const discountRate = getPackageDiscountRate(selected.length)
  const discount = Math.round(subtotal * discountRate)
  const total = Math.max(0, subtotal - discount)

  const recurringServiceIds = selected.filter((id) => (serviceMap.get(id) as ServicePricing).billing === 'monthly')
  const monthlyBase = items
    .filter((item) => recurringServiceIds.includes(item.id as ServiceId))
    .reduce((sum, item) => sum + item.amount, 0)
  const monthly = Math.round(monthlyBase * planPricing.multiplier)

  return {
    items,
    extras,
    plan: planPricing.slug,
    planLabel: planPricing.name,
    planMultiplier: planPricing.multiplier,
    serviceTotal,
    extrasTotal,
    planAdjustment,
    subtotal,
    discountRate,
    discount,
    total,
    monthly,
    recurringServiceIds,
    selectedExtras,
  }
}

/** Full list of priced line items to store on an order; extras and discounts are itemized. */
export function quoteToLineItems(quote: Quote): QuoteLineItem[] {
  const lines: QuoteLineItem[] = [...quote.items, ...quote.extras]
  if (quote.planAdjustment !== 0) {
    lines.push({
      id: 'plan-adjustment',
      label: `تعدیل تعرفه پلن ${quote.planLabel}`,
      amount: quote.planAdjustment,
    })
  }
  if (quote.discount > 0) {
    lines.push({
      id: 'package-discount',
      label: 'تخفیف بسته چندخدمتی نمایشی',
      amount: -quote.discount,
    })
  }
  return lines
}

export function getDefaultService(services: readonly ServicePricing[] = DEFAULT_SERVICES): ServicePricing {
  return services.find((service) => service.active) ?? DEFAULT_SERVICES[0]
}

export function getDefaultServiceById(id: ServiceId): ServicePricing {
  return defaultServicesById.get(id) ?? DEFAULT_SERVICES[0]
}
