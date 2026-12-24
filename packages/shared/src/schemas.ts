import { z } from 'zod'
import {
  ARTICLE_STATUSES,
  BUDGETS,
  CONTRACT_STATUSES,
  ESTIMATE_STATUSES,
  FILE_STATUSES,
  INVOICE_STATUSES,
  MESSAGE_SENDERS,
  MILESTONE_STATUSES,
  NOTIFICATION_TYPES,
  ORDER_EVENT_TYPES,
  ORDER_STATUSES,
  PAYMENT_PROVIDERS,
  PAYMENT_STATUSES,
  PDF_STATUSES,
  PERMISSIONS,
  REFUND_STATUSES,
  URGENCIES,
} from './constants'
import type { Permission } from './constants'
import { normalizeIranianMobile } from './phone'
import { DEFAULT_PLAN, type PricingQuestionType, type ServiceBilling, type ServicePricingMode } from './pricing'

export const catalogKeySchema = z
  .string()
  .trim()
  .min(2)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'شناسه باید فقط شامل حروف کوچک انگلیسی، عدد و خط تیره باشد')

export const serviceIdSchema = catalogKeySchema
export const planSlugSchema = catalogKeySchema
export const serviceBillingSchema = z.enum(['project', 'monthly'] satisfies ServiceBilling[])
export const questionTypeSchema = z.enum(['select', 'number', 'text'] satisfies PricingQuestionType[])
export const servicePricingModeSchema = z.enum(['legacy', 'generic'] satisfies ServicePricingMode[])

export const phoneSchema = z
  .string()
  .trim()
  .min(1, 'شماره موبایل الزامی است')
  .refine((value) => normalizeIranianMobile(value) !== null, 'شماره موبایل معتبر نیست')
  .transform((value) => normalizeIranianMobile(value) as string)

export const otpRequestSchema = z.object({
  phone: phoneSchema,
})

export const otpVerifySchema = z.object({
  phone: phoneSchema,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'کد تأیید باید شش رقم باشد'),
})

export const updateProfileSchema = z.object({
  fullName: z.string().trim().max(120).nullable().optional(),
  email: z.union([z.string().trim().email('ایمیل معتبر نیست').max(200), z.literal(''), z.null()]).optional(),
  companyName: z.string().trim().max(200).nullable().optional(),
  nationalId: z.string().trim().max(20).nullable().optional(),
  economicCode: z.string().trim().max(20).nullable().optional(),
  billingAddress: z.string().trim().max(1000).nullable().optional(),
  billingPostalCode: z.string().trim().max(20).nullable().optional(),
})

export const answerValueSchema = z.union([z.string(), z.number(), z.boolean()])
export const answerMapSchema = z.record(z.string(), z.record(z.string(), answerValueSchema))

export const quoteInputSchema = z.object({
  selected: z.array(serviceIdSchema).min(1).max(20),
  answers: answerMapSchema.default({}),
  selectedExtras: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  plan: planSlugSchema.default(DEFAULT_PLAN),
})

export const quoteLineItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  amount: z.number(),
})

export const quoteSchema = z.object({
  items: z.array(quoteLineItemSchema),
  extras: z.array(quoteLineItemSchema),
  plan: planSlugSchema,
  planLabel: z.string(),
  planMultiplier: z.number(),
  serviceTotal: z.number(),
  extrasTotal: z.number(),
  planAdjustment: z.number(),
  subtotal: z.number(),
  discountRate: z.number(),
  discount: z.number(),
  total: z.number(),
  monthly: z.number(),
  recurringServiceIds: z.array(serviceIdSchema),
  selectedExtras: z.array(z.string()),
})

export const quoteResponseSchema = z.object({
  quote: quoteSchema,
  lineItems: z.array(quoteLineItemSchema),
})

export const userSchema = z.object({
  id: z.string(),
  phone: z.string(),
  fullName: z.string().nullable(),
  email: z.string().nullable(),
  companyName: z.string().nullable(),
  nationalId: z.string().nullable(),
  economicCode: z.string().nullable(),
  billingAddress: z.string().nullable(),
  billingPostalCode: z.string().nullable(),
  roleId: z.string(),
  permissions: z.array(z.string()),
  createdAt: z.string(),
  lastLoginAt: z.string().nullable(),
})

export const otpRequestResponseSchema = z.object({
  ok: z.literal(true),
  expiresInSeconds: z.number().int(),
  resendAfterSeconds: z.number().int(),
  devCode: z.string().optional(),
})

export const otpVerifyResponseSchema = z.object({
  token: z.string(),
  expiresAt: z.string(),
  user: userSchema,
})

export const logoutResponseSchema = z.object({
  ok: z.literal(true),
})

export const userResponseSchema = z.object({
  user: userSchema,
})

export const serviceSchema = z.object({
  id: serviceIdSchema,
  label: z.string(),
  shortLabel: z.string(),
  category: z.string(),
  description: z.string(),
  tagline: z.string(),
  longDescription: z.string(),
  features: z.array(z.string()),
  icon: z.string(),
  seoTitle: z.string(),
  seoDescription: z.string(),
  seoKeywords: z.array(z.string()),
  basePrice: z.number(),
  billing: serviceBillingSchema,
  pricingMode: servicePricingModeSchema,
  active: z.boolean(),
  sortOrder: z.number().int(),
})

export const questionSchema = z.object({
  id: z.string(),
  serviceId: serviceIdSchema,
  label: z.string(),
  type: questionTypeSchema,
  options: z.array(z.string()),
  optionImpacts: z.record(z.string(), z.number()),
  min: z.number().int().nullable(),
  max: z.number().int().nullable(),
  defaultValue: answerValueSchema.nullable(),
  priceImpact: z.number().nullable(),
  required: z.boolean(),
  active: z.boolean(),
  sortOrder: z.number().int(),
})

export const planSchema = z.object({
  slug: planSlugSchema,
  name: z.string(),
  english: z.string(),
  description: z.string(),
  multiplier: z.number(),
  featured: z.boolean(),
  bestFor: z.string(),
  features: z.array(z.string()),
  active: z.boolean(),
  sortOrder: z.number().int(),
})

export const servicesResponseSchema = z.object({ items: z.array(serviceSchema) })
export const questionsResponseSchema = z.object({ items: z.array(questionSchema) })
export const plansResponseSchema = z.object({ items: z.array(planSchema) })
export const catalogResponseSchema = z.object({
  services: z.array(serviceSchema),
  questions: z.array(questionSchema),
  plans: z.array(planSchema),
})
export const serviceResponseSchema = z.object({ service: serviceSchema })
export const questionResponseSchema = z.object({ question: questionSchema })
export const planResponseSchema = z.object({ plan: planSchema })
export const deleteResponseSchema = z.object({ ok: z.literal(true) })

const serviceFeaturesSchema = z.array(z.string().trim().min(1).max(200)).max(30)
const seoKeywordsSchema = z.array(z.string().trim().min(1).max(80)).max(30)

export const serviceUpdateSchema = z
  .object({
    label: z.string().trim().min(1).max(160).optional(),
    shortLabel: z.string().trim().min(1).max(100).optional(),
    category: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    tagline: z.string().trim().max(240).optional(),
    longDescription: z.string().trim().max(10000).optional(),
    features: serviceFeaturesSchema.optional(),
    icon: z.string().trim().max(80).optional(),
    seoTitle: z.string().trim().max(200).optional(),
    seoDescription: z.string().trim().max(500).optional(),
    seoKeywords: seoKeywordsSchema.optional(),
    billing: serviceBillingSchema.optional(),
    pricingMode: servicePricingModeSchema.optional(),
    active: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(1000).optional(),
  })
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: 'حداقل یک فیلد باید تغییر کند',
  })

export const servicePricingUpdateSchema = z.object({
  basePrice: z.number().int().min(0).max(1_000_000_000_000),
})

export const serviceCreateSchema = z.object({
  id: catalogKeySchema.optional(),
  label: z.string().trim().min(1).max(160),
  shortLabel: z.string().trim().min(1).max(100),
  category: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).default(''),
  tagline: z.string().trim().max(240).default(''),
  longDescription: z.string().trim().max(10000).default(''),
  features: serviceFeaturesSchema.default([]),
  icon: z.string().trim().max(80).default(''),
  seoTitle: z.string().trim().max(200).default(''),
  seoDescription: z.string().trim().max(500).default(''),
  seoKeywords: seoKeywordsSchema.default([]),
  basePrice: z.number().int().min(0).max(1_000_000_000_000),
  billing: serviceBillingSchema.default('project'),
  pricingMode: servicePricingModeSchema.default('generic'),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(1000).optional(),
})

export const planUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    english: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(500).optional(),
    multiplier: z.number().min(0.1).max(5).optional(),
    featured: z.boolean().optional(),
    bestFor: z.string().trim().max(200).optional(),
    features: z.array(z.string().trim().min(1).max(160)).max(20).optional(),
    active: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(1000).optional(),
  })
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: 'حداقل یک فیلد باید تغییر کند',
  })

export const planCreateSchema = z.object({
  slug: catalogKeySchema.optional(),
  name: z.string().trim().min(1).max(80),
  english: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).default(''),
  multiplier: z.number().min(0.1).max(5),
  featured: z.boolean().default(false),
  bestFor: z.string().trim().max(200).default(''),
  features: z.array(z.string().trim().min(1).max(160)).max(20).default([]),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(1000).optional(),
})

const questionOptionsSchema = z.array(z.string().trim().min(1).max(120)).max(30)
const optionImpactsSchema = z.record(z.string().trim().min(1).max(120), z.number().finite())

export const questionCreateSchema = z.object({
  serviceId: serviceIdSchema,
  label: z.string().trim().min(1).max(200),
  type: questionTypeSchema,
  options: questionOptionsSchema.default([]),
  optionImpacts: optionImpactsSchema.default({}),
  min: z.number().int().min(0).max(1_000_000).nullable().optional(),
  max: z.number().int().min(0).max(1_000_000).nullable().optional(),
  defaultValue: answerValueSchema.nullable().optional(),
  priceImpact: z.number().int().min(0).max(1_000_000_000).nullable().optional(),
  required: z.boolean().default(false),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(1000).optional(),
})

export const questionUpdateSchema = z
  .object({
    label: z.string().trim().min(1).max(200).optional(),
    type: questionTypeSchema.optional(),
    options: questionOptionsSchema.optional(),
    optionImpacts: optionImpactsSchema.optional(),
    min: z.number().int().min(0).max(1_000_000).nullable().optional(),
    max: z.number().int().min(0).max(1_000_000).nullable().optional(),
    defaultValue: answerValueSchema.nullable().optional(),
    priceImpact: z.number().int().min(0).max(1_000_000_000).nullable().optional(),
    required: z.boolean().optional(),
    active: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(1000).optional(),
  })
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: 'حداقل یک فیلد باید تغییر کند',
  })

export const permissionSchema = z.enum(PERMISSIONS as unknown as [Permission, ...Permission[]])

export const roleSchema = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string(),
  permissions: z.array(permissionSchema),
  userCount: z.number().int(),
  system: z.boolean(),
})

export const rolesResponseSchema = z.object({ items: z.array(roleSchema) })
export const roleResponseSchema = z.object({ role: roleSchema })

export const roleCreateSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(
      /^[a-z][a-z0-9-]{1,39}$/,
      'شناسه نقش باید با حرف کوچک انگلیسی شروع شود و شامل حروف کوچک، عدد یا خط تیره باشد',
    ),
  label: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300).default(''),
  permissions: z.array(permissionSchema).max(PERMISSIONS.length).default([]),
})

export const roleUpdateSchema = z
  .object({
    label: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(300).optional(),
    permissions: z.array(permissionSchema).max(PERMISSIONS.length).optional(),
  })
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: 'حداقل یک فیلد باید تغییر کند',
  })

export const adminUserSchema = z.object({
  id: z.string(),
  phone: z.string(),
  fullName: z.string().nullable(),
  email: z.string().nullable(),
  roleId: z.string(),
  roleLabel: z.string(),
  permissions: z.array(permissionSchema),
  isActive: z.boolean(),
  createdAt: z.string(),
  lastLoginAt: z.string().nullable(),
})

const optionalBooleanQuerySchema = z.preprocess((value) => {
  if (value === undefined || value === '') return undefined
  if (typeof value === 'boolean') return value
  if (value === 'true' || value === '1') return true
  if (value === 'false' || value === '0') return false
  return value
}, z.boolean().optional())

export const adminUsersQuerySchema = z.object({
  query: z.string().trim().max(100).optional(),
  role: z.string().trim().max(40).optional(),
  active: optionalBooleanQuerySchema,
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
})

export const adminUsersResponseSchema = z.object({
  items: z.array(adminUserSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
})

export const adminUserResponseSchema = z.object({ user: adminUserSchema })

export const adminUserUpdateSchema = z
  .object({
    roleId: z.string().trim().min(1).max(40).optional(),
    isActive: z.boolean().optional(),
    fullName: z.string().trim().max(120).nullable().optional(),
  })
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: 'حداقل یک فیلد باید تغییر کند',
  })

export const catalogQuestionsQuerySchema = z.object({
  service: serviceIdSchema.optional(),
})

export const healthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  version: z.string(),
  uptimeSeconds: z.number(),
  checks: z.object({
    database: z.object({ ok: z.boolean(), latencyMs: z.number().nullable() }),
    redis: z.object({ ok: z.boolean(), latencyMs: z.number().nullable() }),
  }),
})

export const livenessResponseSchema = z.object({
  status: z.literal('ok'),
})

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
})

export const orderStatusSchema = z.enum(ORDER_STATUSES)
export const estimateStatusSchema = z.enum(ESTIMATE_STATUSES)
export const urgencySchema = z.enum(URGENCIES)
export const budgetSchema = z.enum(BUDGETS)
export const milestoneStatusSchema = z.enum(MILESTONE_STATUSES)
export const messageSenderSchema = z.enum(MESSAGE_SENDERS)
export const fileStatusSchema = z.enum(FILE_STATUSES)
export const paymentProviderSchema = z.enum(PAYMENT_PROVIDERS)
export const paymentStatusSchema = z.enum(PAYMENT_STATUSES)
export const invoiceStatusSchema = z.enum(INVOICE_STATUSES)
export const contractStatusSchema = z.enum(CONTRACT_STATUSES)
export const articleStatusSchema = z.enum(ARTICLE_STATUSES)
export const pdfStatusSchema = z.enum(PDF_STATUSES)
export const refundStatusSchema = z.enum(REFUND_STATUSES)
export const notificationTypeSchema = z.enum(NOTIFICATION_TYPES)
export const orderEventTypeSchema = z.enum(ORDER_EVENT_TYPES)

export const articleSectionSchema = z.object({
  heading: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(10_000),
})

export const articleSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  category: z.string(),
  status: articleStatusSchema,
  excerpt: z.string().nullable(),
  readingTime: z.string().nullable(),
  body: z.array(articleSectionSchema),
  views: z.number().int(),
  publishedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const articlesResponseSchema = z.object({ items: z.array(articleSchema) })
export const articleResponseSchema = z.object({ article: articleSchema })

export const articlesQuerySchema = z.object({
  category: z.string().trim().max(100).optional(),
})

const articleSlugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'نامک باید فقط شامل حروف کوچک انگلیسی، عدد و خط تیره باشد')
  .max(120)

export const articleCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: articleSlugSchema.optional(),
  category: z.string().trim().min(1).max(100),
  status: articleStatusSchema.default('draft'),
  excerpt: z.string().trim().max(500).nullable().optional(),
  readingTime: z.string().trim().max(40).nullable().optional(),
  body: z.array(articleSectionSchema).max(30).default([]),
})

export const articleUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    slug: articleSlugSchema.optional(),
    category: z.string().trim().min(1).max(100).optional(),
    status: articleStatusSchema.optional(),
    excerpt: z.string().trim().max(500).nullable().optional(),
    readingTime: z.string().trim().max(40).nullable().optional(),
    body: z.array(articleSectionSchema).max(30).optional(),
  })
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: 'حداقل یک فیلد باید تغییر کند',
  })

export const EMPTY_BUSINESS = {
  name: '',
  industry: '',
  audience: '',
  goal: '',
  currentSite: '',
  notes: '',
} as const

export const businessInfoSchema = z.object({
  name: z.string().trim().max(160).default(''),
  industry: z.string().trim().max(160).default(''),
  audience: z.string().trim().max(300).default(''),
  goal: z.string().trim().max(300).default(''),
  currentSite: z.string().trim().max(300).default(''),
  notes: z.string().trim().max(2000).default(''),
})

export const estimateInputSchema = quoteInputSchema.extend({
  business: businessInfoSchema.default(EMPTY_BUSINESS),
  budget: budgetSchema.default('flexible'),
  urgency: urgencySchema.default('normal'),
})

export const estimateSchema = z.object({
  id: z.string(),
  code: z.string(),
  status: estimateStatusSchema,
  selected: z.array(serviceIdSchema),
  answers: answerMapSchema,
  business: businessInfoSchema,
  selectedExtras: z.array(z.string()),
  budget: budgetSchema,
  urgency: urgencySchema,
  planSlug: planSlugSchema,
  planLabel: z.string(),
  quote: quoteSchema,
  total: z.number(),
  monthly: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const estimateResponseSchema = z.object({ estimate: estimateSchema })
export const estimatesResponseSchema = z.object({ items: z.array(estimateSchema) })

export const orderFromEstimateSchema = z.object({
  estimateId: z.string().uuid(),
})

export const orderDirectSchema = estimateInputSchema.extend({
  title: z.string().trim().min(1).max(160).optional(),
})

export const orderCreateSchema = z.union([orderFromEstimateSchema, orderDirectSchema])

export const orderCustomerSchema = z.object({
  id: z.string(),
  phone: z.string(),
  fullName: z.string().nullable(),
})

export const orderSummarySchema = z.object({
  id: z.string(),
  code: z.string(),
  title: z.string(),
  status: orderStatusSchema,
  progress: z.number().int(),
  planSlug: planSlugSchema,
  planLabel: z.string(),
  budget: budgetSchema,
  urgency: urgencySchema,
  services: z.array(z.string()),
  customer: orderCustomerSchema,
  total: z.number(),
  monthly: z.number(),
  paidTotal: z.number(),
  dueTotal: z.number(),
  nextAction: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  completedAt: z.string().nullable(),
})

export const orderLineItemSchema = quoteLineItemSchema
export const orderAnswerSchema = z.object({
  serviceId: z.string(),
  questionId: z.string(),
  label: z.string(),
  value: answerValueSchema,
})

export const milestoneSchema = z.object({
  id: z.string(),
  title: z.string(),
  detail: z.string(),
  status: milestoneStatusSchema,
  dateLabel: z.string(),
  sortOrder: z.number().int(),
})

export const messageSchema = z.object({
  id: z.string(),
  sender: messageSenderSchema,
  body: z.string(),
  authorUserId: z.string().nullable(),
  createdAt: z.string(),
})

export const orderFileSchema = z.object({
  id: z.string(),
  name: z.string(),
  mimeType: z.string(),
  size: z.number().int(),
  storageKey: z.string().nullable(),
  status: fileStatusSchema,
  createdAt: z.string(),
})

export const paymentSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  amount: z.number(),
  provider: paymentProviderSchema,
  status: paymentStatusSchema,
  receipt: z.string().nullable(),
  authority: z.string().nullable(),
  installmentNo: z.number().int().nullable(),
  refundedAmount: z.number(),
  refundedAt: z.string().nullable(),
  createdAt: z.string(),
  paidAt: z.string().nullable(),
})

export const sellerInfoSchema = z.object({
  name: z.string(),
  legalName: z.string(),
  nationalId: z.string().nullable(),
  economicCode: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  website: z.string().nullable(),
  address: z.string(),
  postalCode: z.string().nullable(),
})

export const invoiceItemSchema = z.object({
  id: z.string(),
  description: z.string(),
  quantity: z.number().int(),
  unitPrice: z.number(),
  amount: z.number(),
  sortOrder: z.number().int(),
})

export const invoiceSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  number: z.string(),
  amount: z.number(),
  subtotal: z.number(),
  taxRate: z.number(),
  taxAmount: z.number(),
  status: invoiceStatusSchema,
  buyerName: z.string(),
  buyerPhone: z.string(),
  buyerEmail: z.string().nullable(),
  buyerAddress: z.string(),
  buyerNationalId: z.string().nullable(),
  buyerEconomicCode: z.string().nullable(),
  pdfAvailable: z.boolean(),
  pdfStatus: pdfStatusSchema,
  pdfError: z.string().nullable(),
  templateVersion: z.number().int(),
  pdfGeneratedAt: z.string().nullable(),
  sequenceYear: z.number().int().nullable(),
  sequenceNumber: z.number().int().nullable(),
  issuedAt: z.string().nullable(),
  dueAt: z.string().nullable(),
  paidAt: z.string().nullable(),
  createdAt: z.string(),
})

export const invoiceDetailSchema = invoiceSchema.extend({
  items: z.array(invoiceItemSchema),
  seller: sellerInfoSchema,
})

export const contractSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  title: z.string(),
  status: contractStatusSchema,
  body: z.string().nullable(),
  contentHash: z.string().nullable(),
  signatureMethod: z.string().nullable(),
  signerName: z.string().nullable(),
  signerPhone: z.string().nullable(),
  pdfAvailable: z.boolean(),
  pdfStatus: pdfStatusSchema,
  pdfError: z.string().nullable(),
  templateVersion: z.number().int(),
  pdfGeneratedAt: z.string().nullable(),
  signedAt: z.string().nullable(),
  sentAt: z.string().nullable(),
  cancelledAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const contractEventSchema = z.object({
  id: z.string(),
  type: z.string(),
  actorUserId: z.string().nullable(),
  ip: z.string().nullable(),
  userAgent: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()),
  createdAt: z.string(),
})

export const contractDetailSchema = contractSchema.extend({
  snapshot: z.record(z.string(), z.unknown()),
  signerIp: z.string().nullable(),
  signerUserAgent: z.string().nullable(),
  events: z.array(contractEventSchema),
})

export const orderEventSchema = z.object({
  id: z.string(),
  seq: z.number().int(),
  orderId: z.string(),
  type: orderEventTypeSchema,
  actorUserId: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()),
  createdAt: z.string(),
})

export const orderSchema = orderSummarySchema.extend({
  business: businessInfoSchema,
  lineItems: z.array(orderLineItemSchema),
  answers: z.array(orderAnswerSchema),
  milestones: z.array(milestoneSchema),
  messages: z.array(messageSchema),
  files: z.array(orderFileSchema),
  payments: z.array(paymentSchema),
  invoices: z.array(invoiceSchema),
  contracts: z.array(contractSchema),
  events: z.array(orderEventSchema),
})

export const orderResponseSchema = z.object({ order: orderSchema })
export const paymentConfirmResponseSchema = z.object({ order: orderSchema })

export const orderListQuerySchema = z.object({
  status: orderStatusSchema.optional(),
  details: z.preprocess((value) => {
    if (value === undefined || value === '') return false
    if (typeof value === 'boolean') return value
    return value === 'true' || value === '1'
  }, z.boolean()),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
})

export const ordersResponseSchema = z.object({
  items: z.array(z.union([orderSchema, orderSummarySchema])),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
})

export const orderMessageCreateSchema = z.object({
  body: z.string().trim().min(1).max(4000),
})

export const orderStatusUpdateSchema = z.object({
  status: orderStatusSchema,
  progress: z.number().int().min(0).max(100).optional(),
  nextAction: z.string().trim().max(300).optional(),
})

export const orderFileCreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().min(1).max(120),
  size: z
    .number()
    .int()
    .positive()
    .max(25 * 1024 * 1024),
  storageKey: z.string().trim().min(1).max(300),
})

export const presignUploadSchema = z.object({
  name: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().min(1).max(120),
  size: z
    .number()
    .int()
    .positive()
    .max(25 * 1024 * 1024),
  orderId: z.string().uuid().optional(),
})

export const presignUploadResponseSchema = z.object({
  uploadUrl: z.string(),
  method: z.literal('PUT'),
  key: z.string(),
  expiresInSeconds: z.number().int(),
  headers: z.record(z.string(), z.string()),
})

export const fileDownloadResponseSchema = z.object({
  url: z.string(),
  expiresInSeconds: z.number().int(),
  filename: z.string().optional(),
  format: z.enum(['pdf', 'html']).optional(),
})

export const paymentCreateSchema = z.object({
  provider: z.enum(['zarinpal', 'idpay', 'manual']).optional(),
  amount: z.number().int().positive().optional(),
})

export const paymentCreateResponseSchema = z.object({
  payment: paymentSchema,
  paymentUrl: z.string().nullable(),
})

export const paymentCallbackQuerySchema = z.object({
  Authority: z.string().optional(),
  Status: z.string().optional(),
  id: z.string().optional(),
  order_id: z.string().optional(),
  status: z.string().optional(),
  track_id: z.string().optional(),
})

export const contractOrderSchema = z.object({
  id: z.string(),
  code: z.string(),
  title: z.string(),
  total: z.number(),
  customer: orderCustomerSchema,
})

export const contractListItemSchema = contractSchema.extend({
  order: contractOrderSchema,
})
export const contractsListResponseSchema = z.object({
  items: z.array(contractListItemSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
})
export const contractListQuerySchema = z.object({
  orderId: z.string().uuid().optional(),
  status: contractStatusSchema.optional(),
  pdfStatus: pdfStatusSchema.optional(),
  query: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
})
export const contractResponseSchema = z.object({ contract: contractDetailSchema })
export const contractCreateSchema = z.object({
  orderId: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(50_000).optional(),
})
export const contractUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    body: z.string().trim().min(1).max(50_000).optional(),
  })
  .refine((value) => Object.values(value).some((item) => item !== undefined), {
    message: 'حداقل یک فیلد باید تغییر کند',
  })
export const contractSignOtpRequestSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
})
export const contractSignOtpResponseSchema = otpRequestResponseSchema
export const contractSignConfirmSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'کد تأیید باید شش رقم باشد'),
})
export const contractSignResponseSchema = z.object({ contract: contractDetailSchema })
export const contractVerifyResponseSchema = z.object({
  valid: z.boolean(),
  contract: z
    .object({
      id: z.string(),
      title: z.string(),
      status: contractStatusSchema,
      contentHash: z.string(),
      signedAt: z.string().nullable(),
      signerName: z.string().nullable(),
      createdAt: z.string(),
    })
    .nullable(),
})

export const invoiceOrderSchema = z.object({
  id: z.string(),
  code: z.string(),
  title: z.string(),
  total: z.number(),
  customer: orderCustomerSchema,
})
export const adminInvoiceSchema = invoiceSchema.extend({
  order: invoiceOrderSchema,
})
export const invoiceListQuerySchema = z.object({
  status: invoiceStatusSchema.optional(),
  pdfStatus: pdfStatusSchema.optional(),
  orderId: z.string().uuid().optional(),
  query: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
})
export const invoicesListResponseSchema = z.object({
  items: z.array(adminInvoiceSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
})
export const invoiceResponseSchema = z.object({ invoice: invoiceSchema })
export const invoiceDetailResponseSchema = z.object({ invoice: invoiceDetailSchema })
export const invoiceCreateItemSchema = z.object({
  description: z.string().trim().min(1).max(300),
  quantity: z.number().int().min(1).max(1000).default(1),
  unitPrice: z.number().int().min(0).max(1_000_000_000_000),
})
export const invoiceCreateSchema = z.object({
  orderId: z.string().uuid(),
  dueAt: z.string().datetime().optional(),
  taxRate: z.number().min(0).max(100).optional(),
  items: z.array(invoiceCreateItemSchema).min(1).max(50).optional(),
})

export const assistantMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(4000),
})
export const assistantChatRequestSchema = z.object({
  messages: z
    .array(assistantMessageSchema)
    .min(1)
    .max(20)
    .refine((items) => items[items.length - 1]?.role === 'user', {
      message: 'آخرین پیام باید از سوی کاربر باشد.',
    }),
})
export const assistantLinkSchema = z.object({
  href: z.string(),
  label: z.string(),
})
export const assistantChatResponseSchema = z.object({
  reply: z.string(),
  source: z.enum(['ai', 'fallback']),
  links: z.array(assistantLinkSchema),
})

export const notificationSchema = z.object({
  id: z.string(),
  seq: z.number().int(),
  type: notificationTypeSchema,
  title: z.string(),
  body: z.string(),
  href: z.string(),
  metadata: z.record(z.string(), z.unknown()),
  readAt: z.string().nullable(),
  createdAt: z.string(),
})

export const notificationListQuerySchema = z.object({
  unreadOnly: optionalBooleanQuerySchema,
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
})

export const notificationsResponseSchema = z.object({
  items: z.array(notificationSchema),
  total: z.number().int(),
  unreadCount: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  latestSeq: z.number().int().nullable(),
})

export const notificationResponseSchema = z.object({ notification: notificationSchema })
export const notificationReadAllResponseSchema = z.object({
  ok: z.literal(true),
  unreadCount: z.literal(0),
})

export const refundSchema = z.object({
  id: z.string(),
  paymentId: z.string(),
  orderId: z.string(),
  amount: z.number(),
  reason: z.string(),
  status: refundStatusSchema,
  requestedBy: z.string().nullable(),
  reviewedBy: z.string().nullable(),
  providerRef: z.string().nullable(),
  reviewNote: z.string().nullable(),
  reviewedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const refundPaymentSchema = z.object({
  id: z.string(),
  amount: z.number(),
  provider: paymentProviderSchema,
  status: paymentStatusSchema,
  receipt: z.string().nullable(),
  refundedAmount: z.number(),
})

export const adminRefundSchema = refundSchema.extend({
  order: invoiceOrderSchema,
  payment: refundPaymentSchema,
})

export const refundRequestSchema = z.object({
  amount: z.number().int().positive().max(1_000_000_000_000),
  reason: z.string().trim().max(500).default(''),
})

export const refundApproveSchema = z.object({
  providerRef: z.string().trim().max(200).optional(),
  note: z.string().trim().max(500).optional(),
})

export const refundRejectSchema = z.object({
  reason: z.string().trim().min(1).max(500),
})

export const refundListQuerySchema = z.object({
  status: refundStatusSchema.optional(),
  orderId: z.string().uuid().optional(),
  query: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
})

export const refundsResponseSchema = z.object({
  items: z.array(adminRefundSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
})

export const refundResponseSchema = z.object({ refund: adminRefundSchema })

const reportDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'تاریخ باید به شکل YYYY-MM-DD باشد')

export const reportRangeQuerySchema = z
  .object({
    from: reportDateSchema.optional(),
    to: reportDateSchema.optional(),
  })
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    message: 'تاریخ شروع نباید بعد از تاریخ پایان باشد',
    path: ['from'],
  })

export const reportRangeSchema = z.object({
  from: z.string().nullable(),
  to: z.string().nullable(),
})

export const reportOverviewResponseSchema = z.object({
  range: reportRangeSchema,
  revenue: z.object({
    grossPaid: z.number(),
    refunds: z.number(),
    net: z.number(),
    paymentsCount: z.number().int(),
  }),
  receivables: z.object({
    unpaidInvoicesTotal: z.number(),
    unpaidInvoicesCount: z.number().int(),
  }),
  invoices: z.object({
    draft: z.number().int(),
    issued: z.number().int(),
    paid: z.number().int(),
    void: z.number().int(),
    totalAmount: z.number(),
    taxAmount: z.number(),
  }),
  orders: z.object({
    total: z.number().int(),
    submitted: z.number().int(),
    reviewing: z.number().int(),
    in_progress: z.number().int(),
    completed: z.number().int(),
    cancelled: z.number().int(),
  }),
  contracts: z.object({
    total: z.number().int(),
    draft: z.number().int(),
    pending_signature: z.number().int(),
    signed: z.number().int(),
    cancelled: z.number().int(),
  }),
  refunds: z.object({
    pending: z.number().int(),
    approved: z.number().int(),
    rejected: z.number().int(),
    approvedAmount: z.number(),
    pendingAmount: z.number(),
  }),
})

export const invoiceReportQuerySchema = invoiceListQuerySchema.and(reportRangeQuerySchema)

export const invoiceReportResponseSchema = z.object({
  items: z.array(adminInvoiceSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  summary: z.object({
    count: z.number().int(),
    totalAmount: z.number(),
    subtotal: z.number(),
    taxAmount: z.number(),
    paidAmount: z.number(),
    unpaidAmount: z.number(),
  }),
})

export const paymentReportQuerySchema = reportRangeQuerySchema.and(
  z.object({
    status: paymentStatusSchema.optional(),
    provider: paymentProviderSchema.optional(),
    orderId: z.string().uuid().optional(),
    query: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(20),
  }),
)

export const paymentReportItemSchema = paymentSchema.extend({
  order: invoiceOrderSchema,
})

export const paymentReportResponseSchema = z.object({
  items: z.array(paymentReportItemSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  summary: z.object({
    count: z.number().int(),
    grossPaid: z.number(),
    refunds: z.number(),
    net: z.number(),
  }),
})

export const contractReportQuerySchema = contractListQuerySchema.and(reportRangeQuerySchema)

export const contractReportResponseSchema = z.object({
  items: z.array(contractListItemSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  summary: z.object({
    count: z.number().int(),
    signedCount: z.number().int(),
    pendingCount: z.number().int(),
    cancelledCount: z.number().int(),
  }),
})

export const auditLogSchema = z.object({
  id: z.string(),
  seq: z.number().int(),
  actorUserId: z.string().nullable(),
  actorName: z.string().nullable(),
  actorPhone: z.string().nullable(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()),
  ip: z.string().nullable(),
  userAgent: z.string().nullable(),
  createdAt: z.string(),
})

export const auditLogQuerySchema = z.object({
  action: z.string().trim().max(100).optional(),
  entityType: z.string().trim().max(80).optional(),
  actorId: z.string().uuid().optional(),
  from: reportDateSchema.optional(),
  to: reportDateSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
})

export const auditLogsResponseSchema = z.object({
  items: z.array(auditLogSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
})

export type BusinessInfo = z.infer<typeof businessInfoSchema>
export type Estimate = z.infer<typeof estimateSchema>
export type EstimateInput = z.infer<typeof estimateInputSchema>
export type QuoteInput = z.infer<typeof quoteInputSchema>
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
export type Order = z.infer<typeof orderSchema>
export type OrderSummary = z.infer<typeof orderSummarySchema>
export type OrderCustomer = z.infer<typeof orderCustomerSchema>
export type OrderCreateInput = z.infer<typeof orderCreateSchema>
export type OrderStatusUpdate = z.infer<typeof orderStatusUpdateSchema>
export type OrderLineItem = z.infer<typeof orderLineItemSchema>
export type OrderAnswer = z.infer<typeof orderAnswerSchema>
export type Milestone = z.infer<typeof milestoneSchema>
export type OrderMessage = z.infer<typeof messageSchema>
export type OrderFile = z.infer<typeof orderFileSchema>
export type Payment = z.infer<typeof paymentSchema>
export type Invoice = z.infer<typeof invoiceSchema>
export type InvoiceDetail = z.infer<typeof invoiceDetailSchema>
export type InvoiceItem = z.infer<typeof invoiceItemSchema>
export type AdminInvoice = z.infer<typeof adminInvoiceSchema>
export type SellerInfo = z.infer<typeof sellerInfoSchema>
export type InvoiceCreateInput = z.infer<typeof invoiceCreateSchema>
export type InvoiceListQuery = z.infer<typeof invoiceListQuerySchema>
export type Contract = z.infer<typeof contractSchema>
export type ContractDetail = z.infer<typeof contractDetailSchema>
export type ContractEvent = z.infer<typeof contractEventSchema>
export type ContractListItem = z.infer<typeof contractListItemSchema>
export type ContractCreateInput = z.infer<typeof contractCreateSchema>
export type ContractUpdateInput = z.infer<typeof contractUpdateSchema>
export type ContractSignOtpRequestInput = z.infer<typeof contractSignOtpRequestSchema>
export type ContractSignOtpResponse = z.infer<typeof contractSignOtpResponseSchema>
export type ContractVerifyResponse = z.infer<typeof contractVerifyResponseSchema>
export type ContractSignConfirmInput = z.infer<typeof contractSignConfirmSchema>
export type ContractListQuery = z.infer<typeof contractListQuerySchema>
export type PresignUploadInput = z.infer<typeof presignUploadSchema>
export type PresignUploadResponse = z.infer<typeof presignUploadResponseSchema>
export type FileDownloadResponse = z.infer<typeof fileDownloadResponseSchema>
export type OrderFileCreateInput = z.infer<typeof orderFileCreateSchema>
export type PaymentCreateInput = z.infer<typeof paymentCreateSchema>
export type PaymentCreateResponse = z.infer<typeof paymentCreateResponseSchema>
export type User = z.infer<typeof userSchema>
export type Service = z.infer<typeof serviceSchema>
export type Question = z.infer<typeof questionSchema>
export type Plan = z.infer<typeof planSchema>
export type Catalog = z.infer<typeof catalogResponseSchema>
export type ServiceCreateInput = z.infer<typeof serviceCreateSchema>
export type ServiceUpdateInput = z.infer<typeof serviceUpdateSchema>
export type ServicePricingUpdateInput = z.infer<typeof servicePricingUpdateSchema>
export type PlanCreateInput = z.infer<typeof planCreateSchema>
export type PlanUpdateInput = z.infer<typeof planUpdateSchema>
export type QuestionCreateInput = z.infer<typeof questionCreateSchema>
export type QuestionUpdateInput = z.infer<typeof questionUpdateSchema>
export type Article = z.infer<typeof articleSchema>
export type ArticleSection = z.infer<typeof articleSectionSchema>
export type ArticleCreateInput = z.infer<typeof articleCreateSchema>
export type ArticleUpdateInput = z.infer<typeof articleUpdateSchema>
export type Role = z.infer<typeof roleSchema>
export type RoleCreateInput = z.infer<typeof roleCreateSchema>
export type RoleUpdateInput = z.infer<typeof roleUpdateSchema>
export type AdminUser = z.infer<typeof adminUserSchema>
export type AdminUserUpdateInput = z.infer<typeof adminUserUpdateSchema>
export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>
export type QuoteResponse = z.infer<typeof quoteResponseSchema>
export type OtpRequestResponse = z.infer<typeof otpRequestResponseSchema>
export type OtpVerifyResponse = z.infer<typeof otpVerifyResponseSchema>
export type HealthResponse = z.infer<typeof healthResponseSchema>
export type ErrorResponse = z.infer<typeof errorResponseSchema>
export type AssistantLink = z.infer<typeof assistantLinkSchema>
export type AssistantMessage = z.infer<typeof assistantMessageSchema>
export type AssistantChatRequest = z.infer<typeof assistantChatRequestSchema>
export type AssistantChatResponse = z.infer<typeof assistantChatResponseSchema>
export type OrderEvent = z.infer<typeof orderEventSchema>
export type Notification = z.infer<typeof notificationSchema>
export type NotificationListQuery = z.infer<typeof notificationListQuerySchema>
export type Refund = z.infer<typeof refundSchema>
export type AdminRefund = z.infer<typeof adminRefundSchema>
export type RefundRequestInput = z.infer<typeof refundRequestSchema>
export type RefundApproveInput = z.infer<typeof refundApproveSchema>
export type RefundRejectInput = z.infer<typeof refundRejectSchema>
export type RefundListQuery = z.infer<typeof refundListQuerySchema>
export type ReportRangeQuery = z.infer<typeof reportRangeQuerySchema>
export type ReportOverview = z.infer<typeof reportOverviewResponseSchema>
export type InvoiceReport = z.infer<typeof invoiceReportResponseSchema>
export type PaymentReport = z.infer<typeof paymentReportResponseSchema>
export type ContractReport = z.infer<typeof contractReportResponseSchema>
export type AuditLog = z.infer<typeof auditLogSchema>
export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>
