import { sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import type { AnswerMap, PlanSlug, Quote, ServiceId } from '@agency/shared'

export const serviceBillingEnum = pgEnum('service_billing', ['project', 'monthly'])
export const questionTypeEnum = pgEnum('question_type', ['select', 'number', 'text'])
export const estimateStatusEnum = pgEnum('estimate_status', ['draft', 'saved', 'converted', 'expired'])
export const urgencyEnum = pgEnum('urgency', ['normal', 'flexible', 'urgent'])
export const orderStatusEnum = pgEnum('order_status', [
  'submitted',
  'reviewing',
  'in_progress',
  'completed',
  'cancelled',
])
export const milestoneStatusEnum = pgEnum('milestone_status', ['pending', 'active', 'done'])
export const messageSenderEnum = pgEnum('message_sender', ['customer', 'studio', 'system'])
export const fileStatusEnum = pgEnum('file_status', ['metadata_only', 'uploaded'])
export const paymentProviderEnum = pgEnum('payment_provider', ['demo', 'zarinpal', 'idpay', 'manual'])
export const paymentStatusEnum = pgEnum('payment_status', ['pending', 'paid', 'failed', 'refunded', 'cancelled'])
export const invoiceStatusEnum = pgEnum('invoice_status', ['draft', 'issued', 'paid', 'void'])
export const contractStatusEnum = pgEnum('contract_status', ['draft', 'pending_signature', 'signed', 'cancelled'])
export const articleStatusEnum = pgEnum('article_status', ['draft', 'review', 'published', 'archived'])

const emptyJsonArray = sql`'[]'::jsonb`
const emptyJsonObject = sql`'{}'::jsonb`

export const roles = pgTable('roles', {
  id: text('id').primaryKey(),
  label: text('label').notNull(),
  description: text('description').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const rolePermissions = pgTable(
  'role_permissions',
  {
    roleId: text('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    permission: text('permission').notNull(),
  },
  (table) => [primaryKey({ columns: [table.roleId, table.permission] })],
)

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    phone: varchar('phone', { length: 13 }).notNull().unique(),
    fullName: text('full_name'),
    email: text('email'),
    roleId: text('role_id')
      .notNull()
      .default('customer')
      .references(() => roles.id, { onDelete: 'restrict' }),
    isActive: boolean('is_active').notNull().default(true),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('users_role_id_idx').on(table.roleId)],
)

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    ip: varchar('ip', { length: 64 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('sessions_user_id_idx').on(table.userId)],
)

export const plans = pgTable('plans', {
  slug: text('slug').primaryKey(),
  name: text('name').notNull(),
  english: text('english').notNull(),
  description: text('description').notNull().default(''),
  multiplier: doublePrecision('multiplier').notNull(),
  featured: boolean('featured').notNull().default(false),
  bestFor: text('best_for').notNull().default(''),
  features: jsonb('features').$type<string[]>().notNull().default(emptyJsonArray),
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const services = pgTable('services', {
  id: text('id').primaryKey(),
  label: text('label').notNull(),
  shortLabel: text('short_label').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull().default(''),
  basePrice: bigint('base_price', { mode: 'number' }).notNull(),
  billing: serviceBillingEnum('billing').notNull().default('project'),
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const serviceQuestions = pgTable(
  'service_questions',
  {
    id: text('id').primaryKey(),
    serviceId: text('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    type: questionTypeEnum('type').notNull(),
    options: jsonb('options').$type<string[]>().notNull().default(emptyJsonArray),
    min: integer('min'),
    max: integer('max'),
    defaultValue: jsonb('default_value').$type<string | number | boolean>(),
    priceImpact: bigint('price_impact', { mode: 'number' }),
    required: boolean('required').notNull().default(true),
    active: boolean('active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('service_questions_service_id_idx').on(table.serviceId)],
)

export type BusinessSnapshot = {
  name: string
  industry: string
  audience: string
  goal: string
  currentSite: string
  notes: string
}

export const estimates = pgTable(
  'estimates',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull().unique(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    status: estimateStatusEnum('status').notNull().default('saved'),
    selected: jsonb('selected').$type<ServiceId[]>().notNull().default(emptyJsonArray),
    answers: jsonb('answers').$type<AnswerMap>().notNull().default(emptyJsonObject),
    business: jsonb('business').$type<BusinessSnapshot>().notNull().default(emptyJsonObject),
    selectedExtras: jsonb('selected_extras').$type<string[]>().notNull().default(emptyJsonArray),
    budget: text('budget').notNull().default('flexible'),
    urgency: urgencyEnum('urgency').notNull().default('normal'),
    planSlug: text('plan_slug').$type<PlanSlug>().notNull(),
    planLabel: text('plan_label').notNull(),
    quote: jsonb('quote').$type<Quote>().notNull(),
    total: bigint('total', { mode: 'number' }).notNull(),
    monthly: bigint('monthly', { mode: 'number' }).notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('estimates_user_id_idx').on(table.userId)],
)

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull().unique(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    estimateId: uuid('estimate_id').references(() => estimates.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    status: orderStatusEnum('status').notNull().default('submitted'),
    progress: integer('progress').notNull().default(10),
    businessName: text('business_name').notNull().default(''),
    businessIndustry: text('business_industry').notNull().default(''),
    businessAudience: text('business_audience').notNull().default(''),
    businessGoal: text('business_goal').notNull().default(''),
    currentSite: text('current_site').notNull().default(''),
    businessNotes: text('business_notes').notNull().default(''),
    planSlug: text('plan_slug').$type<PlanSlug>().notNull(),
    planLabel: text('plan_label').notNull(),
    budget: text('budget').notNull().default('flexible'),
    urgency: urgencyEnum('urgency').notNull().default('normal'),
    services: jsonb('services').$type<string[]>().notNull().default(emptyJsonArray),
    total: bigint('total', { mode: 'number' }).notNull(),
    monthly: bigint('monthly', { mode: 'number' }).notNull().default(0),
    nextAction: text('next_action').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (table) => [
    index('orders_user_id_idx').on(table.userId),
    index('orders_status_idx').on(table.status),
    index('orders_created_at_idx').on(table.createdAt),
  ],
)

export const orderLineItems = pgTable(
  'order_line_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    lineKey: text('line_key').notNull(),
    label: text('label').notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('order_line_items_order_id_idx').on(table.orderId)],
)

export const orderAnswers = pgTable(
  'order_answers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    serviceId: text('service_id').notNull(),
    questionId: text('question_id').notNull(),
    label: text('label').notNull(),
    value: jsonb('value').$type<string | number | boolean>().notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [
    uniqueIndex('order_answers_unique_idx').on(table.orderId, table.serviceId, table.questionId),
    index('order_answers_order_id_idx').on(table.orderId),
  ],
)

export const orderMilestones = pgTable(
  'order_milestones',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    detail: text('detail').notNull().default(''),
    status: milestoneStatusEnum('status').notNull().default('pending'),
    dateLabel: text('date_label').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('order_milestones_order_id_idx').on(table.orderId)],
)

export const orderMessages = pgTable(
  'order_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    sender: messageSenderEnum('sender').notNull(),
    body: text('body').notNull(),
    authorUserId: uuid('author_user_id').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('order_messages_order_id_idx').on(table.orderId)],
)

export const orderFiles = pgTable(
  'order_files',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    mimeType: text('mime_type').notNull(),
    size: integer('size').notNull(),
    storageKey: text('storage_key'),
    status: fileStatusEnum('status').notNull().default('metadata_only'),
    uploadedBy: uuid('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('order_files_order_id_idx').on(table.orderId)],
)

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    provider: paymentProviderEnum('provider').notNull().default('demo'),
    status: paymentStatusEnum('status').notNull().default('pending'),
    receipt: text('receipt'),
    providerRef: text('provider_ref'),
    authority: text('authority'),
    installmentNo: integer('installment_no'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
  },
  (table) => [index('payments_order_id_idx').on(table.orderId)],
)

export const invoices = pgTable(
  'invoices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    number: text('number').notNull().unique(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    status: invoiceStatusEnum('status').notNull().default('draft'),
    issuedAt: timestamp('issued_at', { withTimezone: true }),
    dueAt: timestamp('due_at', { withTimezone: true }),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('invoices_order_id_idx').on(table.orderId)],
)

export const contracts = pgTable(
  'contracts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    status: contractStatusEnum('status').notNull().default('draft'),
    body: text('body'),
    signedAt: timestamp('signed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('contracts_order_id_idx').on(table.orderId)],
)

export const articles = pgTable('articles', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  status: articleStatusEnum('status').notNull().default('draft'),
  excerpt: text('excerpt'),
  readingTime: text('reading_time'),
  body: jsonb('body').$type<{ heading: string; body: string }[]>().notNull().default(emptyJsonArray),
  views: integer('views').notNull().default(0),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export type UserRow = typeof users.$inferSelect
export type SessionRow = typeof sessions.$inferSelect
export type ServiceRow = typeof services.$inferSelect
export type QuestionRow = typeof serviceQuestions.$inferSelect
export type PlanRow = typeof plans.$inferSelect
export type EstimateRow = typeof estimates.$inferSelect
export type OrderRow = typeof orders.$inferSelect
export type ArticleRow = typeof articles.$inferSelect
