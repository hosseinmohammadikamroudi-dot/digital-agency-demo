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
  ORDER_STATUSES,
  PAYMENT_PROVIDERS,
  PAYMENT_STATUSES,
  URGENCIES,
} from './constants'
import { normalizeIranianMobile } from './phone'
import {
  DEFAULT_PLAN,
  PLAN_SLUGS,
  SERVICE_IDS,
  type PlanSlug,
  type PricingQuestionType,
  type ServiceBilling,
  type ServiceId,
} from './pricing'

export const serviceIdSchema = z.enum(SERVICE_IDS as unknown as [ServiceId, ...ServiceId[]])
export const planSlugSchema = z.enum(PLAN_SLUGS as unknown as [PlanSlug, ...PlanSlug[]])
export const serviceBillingSchema = z.enum(['project', 'monthly'] satisfies ServiceBilling[])
export const questionTypeSchema = z.enum(['select', 'number', 'text'] satisfies PricingQuestionType[])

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
})

export const answerValueSchema = z.union([z.string(), z.number(), z.boolean()])
export const answerMapSchema = z.record(z.string(), z.record(z.string(), answerValueSchema))

export const quoteInputSchema = z.object({
  selected: z.array(serviceIdSchema).min(1).max(SERVICE_IDS.length),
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
  basePrice: z.number(),
  billing: serviceBillingSchema,
  active: z.boolean(),
  sortOrder: z.number().int(),
})

export const questionSchema = z.object({
  id: z.string(),
  serviceId: serviceIdSchema,
  label: z.string(),
  type: questionTypeSchema,
  options: z.array(z.string()),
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
  createdAt: z.string(),
  paidAt: z.string().nullable(),
})

export const invoiceSchema = z.object({
  id: z.string(),
  number: z.string(),
  amount: z.number(),
  status: invoiceStatusSchema,
  issuedAt: z.string().nullable(),
  dueAt: z.string().nullable(),
  paidAt: z.string().nullable(),
  createdAt: z.string(),
})

export const contractSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: contractStatusSchema,
  body: z.string().nullable(),
  signedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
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
export type Contract = z.infer<typeof contractSchema>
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
export type QuoteResponse = z.infer<typeof quoteResponseSchema>
export type OtpRequestResponse = z.infer<typeof otpRequestResponseSchema>
export type OtpVerifyResponse = z.infer<typeof otpVerifyResponseSchema>
export type HealthResponse = z.infer<typeof healthResponseSchema>
export type ErrorResponse = z.infer<typeof errorResponseSchema>
