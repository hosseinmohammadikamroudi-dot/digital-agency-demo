import { randomUUID } from 'node:crypto'
import {
  DEFAULT_QUESTIONS,
  calculateQuote,
  quoteToLineItems,
  resolveAnswers,
  type PlanSlug,
  type PlanUpdateInput,
  type PricingQuestion,
  type QuestionCreateInput,
  type QuestionUpdateInput,
  type Quote,
  type QuoteLineItem,
  type ServiceId,
  type ServicePricing,
  type ServiceUpdateInput,
} from '@agency/shared'
import { asc, eq, ne, sql } from 'drizzle-orm'
import type { z } from 'zod'
import type { Database } from '../db/client'
import { plans, serviceQuestions, services, type PlanRow, type QuestionRow, type ServiceRow } from '../db/schema'
import { BadRequestError, NotFoundError } from '../lib/errors'
import type { planSchema, questionSchema, serviceSchema } from '@agency/shared'

export type ServiceDto = z.infer<typeof serviceSchema>
export type QuestionDto = z.infer<typeof questionSchema>
export type PlanDto = z.infer<typeof planSchema>

export type CatalogDto = {
  services: ServiceDto[]
  questions: QuestionDto[]
  plans: PlanDto[]
}

const defaultQuestionIds = new Set(DEFAULT_QUESTIONS.map((question) => question.id))

function toServiceDto(row: ServiceRow): ServiceDto {
  return {
    id: row.id as ServiceId,
    label: row.label,
    shortLabel: row.shortLabel,
    category: row.category,
    description: row.description,
    basePrice: Number(row.basePrice),
    billing: row.billing,
    active: row.active,
    sortOrder: row.sortOrder,
  }
}

function toQuestionDto(row: QuestionRow): QuestionDto {
  return {
    id: row.id,
    serviceId: row.serviceId as ServiceId,
    label: row.label,
    type: row.type,
    options: Array.isArray(row.options) ? row.options : [],
    min: row.min,
    max: row.max,
    defaultValue: row.defaultValue ?? null,
    priceImpact: row.priceImpact === null ? null : Number(row.priceImpact),
    required: row.required,
    active: row.active,
    sortOrder: row.sortOrder,
  }
}

function toPlanDto(row: PlanRow): PlanDto {
  return {
    slug: row.slug as PlanSlug,
    name: row.name,
    english: row.english,
    description: row.description,
    multiplier: row.multiplier,
    featured: row.featured,
    bestFor: row.bestFor,
    features: Array.isArray(row.features) ? row.features : [],
    active: row.active,
    sortOrder: row.sortOrder,
  }
}

function toPricingService(service: ServiceDto): ServicePricing {
  return {
    id: service.id,
    label: service.label,
    shortLabel: service.shortLabel,
    category: service.category,
    description: service.description,
    basePrice: service.basePrice,
    billing: service.billing,
    active: service.active,
  }
}

function toPricingQuestion(question: QuestionDto): PricingQuestion {
  return {
    id: question.id,
    serviceId: question.serviceId,
    label: question.label,
    type: question.type,
    options: question.options,
    ...(question.min !== null ? { min: question.min } : {}),
    ...(question.max !== null ? { max: question.max } : {}),
    ...(question.defaultValue !== null ? { defaultValue: question.defaultValue } : {}),
    ...(question.priceImpact !== null ? { priceImpact: question.priceImpact } : {}),
    required: question.required,
    active: question.active,
  }
}

export async function getCatalog(db: Database): Promise<CatalogDto> {
  const [serviceRows, questionRows, planRows] = await Promise.all([
    db.select().from(services).where(eq(services.active, true)).orderBy(asc(services.sortOrder)),
    db
      .select()
      .from(serviceQuestions)
      .where(eq(serviceQuestions.active, true))
      .orderBy(asc(serviceQuestions.sortOrder)),
    db.select().from(plans).where(eq(plans.active, true)).orderBy(asc(plans.sortOrder)),
  ])
  return {
    services: serviceRows.map(toServiceDto),
    questions: questionRows.map(toQuestionDto),
    plans: planRows.map(toPlanDto),
  }
}

export async function getAdminCatalog(db: Database): Promise<CatalogDto> {
  const [serviceRows, questionRows, planRows] = await Promise.all([
    db.select().from(services).orderBy(asc(services.sortOrder), asc(services.id)),
    db.select().from(serviceQuestions).orderBy(asc(serviceQuestions.sortOrder), asc(serviceQuestions.id)),
    db.select().from(plans).orderBy(asc(plans.sortOrder), asc(plans.slug)),
  ])
  return {
    services: serviceRows.map(toServiceDto),
    questions: questionRows.map(toQuestionDto),
    plans: planRows.map(toPlanDto),
  }
}

export async function updateService(db: Database, id: ServiceId, input: ServiceUpdateInput): Promise<ServiceDto> {
  const [existing] = await db.select().from(services).where(eq(services.id, id)).limit(1)
  if (!existing) {
    throw new NotFoundError('خدمت موردنظر پیدا نشد.')
  }

  const updates: Partial<typeof services.$inferInsert> = { updatedAt: new Date() }
  if (input.label !== undefined) updates.label = input.label
  if (input.shortLabel !== undefined) updates.shortLabel = input.shortLabel
  if (input.category !== undefined) updates.category = input.category
  if (input.description !== undefined) updates.description = input.description
  if (input.billing !== undefined) updates.billing = input.billing
  if (input.active !== undefined) updates.active = input.active
  if (input.sortOrder !== undefined) updates.sortOrder = input.sortOrder

  const [updated] = await db.update(services).set(updates).where(eq(services.id, id)).returning()
  return toServiceDto(updated)
}

export async function updateServicePricing(
  db: Database,
  id: ServiceId,
  input: { basePrice: number },
): Promise<ServiceDto> {
  const [updated] = await db
    .update(services)
    .set({ basePrice: input.basePrice, updatedAt: new Date() })
    .where(eq(services.id, id))
    .returning()
  if (!updated) {
    throw new NotFoundError('خدمت موردنظر پیدا نشد.')
  }
  return toServiceDto(updated)
}

export async function updatePlan(db: Database, slug: PlanSlug, input: PlanUpdateInput): Promise<PlanDto> {
  const [existing] = await db.select().from(plans).where(eq(plans.slug, slug)).limit(1)
  if (!existing) {
    throw new NotFoundError('پلن موردنظر پیدا نشد.')
  }

  const now = new Date()
  if (input.active === false) {
    const activeOthers = await db
      .select({ slug: plans.slug })
      .from(plans)
      .where(sql`${plans.active} = true and ${plans.slug} <> ${slug}`)
    if (activeOthers.length === 0) {
      throw new BadRequestError('last_active_plan', 'حداقل یک پلن باید فعال بماند.')
    }
  }

  if (input.featured === true) {
    await db.update(plans).set({ featured: false, updatedAt: now }).where(ne(plans.slug, slug))
  }

  const updates: Partial<typeof plans.$inferInsert> = { updatedAt: now }
  if (input.name !== undefined) updates.name = input.name
  if (input.english !== undefined) updates.english = input.english
  if (input.description !== undefined) updates.description = input.description
  if (input.multiplier !== undefined) updates.multiplier = input.multiplier
  if (input.featured !== undefined) updates.featured = input.featured
  if (input.bestFor !== undefined) updates.bestFor = input.bestFor
  if (input.features !== undefined) updates.features = input.features
  if (input.active !== undefined) updates.active = input.active
  if (input.sortOrder !== undefined) updates.sortOrder = input.sortOrder

  const [updated] = await db.update(plans).set(updates).where(eq(plans.slug, slug)).returning()
  return toPlanDto(updated)
}

function validateQuestionShape(
  type: QuestionDto['type'],
  options: string[],
  min: number | null,
  max: number | null,
): void {
  if (type === 'select' && options.length === 0) {
    throw new BadRequestError('question_options_required', 'برای پرسش انتخابی حداقل یک گزینه لازم است.')
  }
  if (type === 'number' && min !== null && max !== null && min > max) {
    throw new BadRequestError('question_range_invalid', 'کمینه پرسش عددی نمی‌تواند بیشتر از بیشینه باشد.')
  }
}

export async function createQuestion(db: Database, input: QuestionCreateInput): Promise<QuestionDto> {
  const [service] = await db.select({ id: services.id }).from(services).where(eq(services.id, input.serviceId)).limit(1)
  if (!service) {
    throw new BadRequestError('service_not_found', 'خدمت انتخاب‌شده پیدا نشد.')
  }

  const options = input.type === 'select' ? input.options : []
  const min = input.type === 'number' ? (input.min ?? null) : null
  const max = input.type === 'number' ? (input.max ?? null) : null
  const priceImpact = input.type === 'number' ? (input.priceImpact ?? null) : null
  validateQuestionShape(input.type, options, min, max)

  let sortOrder = input.sortOrder
  if (sortOrder === undefined) {
    const [row] = await db
      .select({ max: sql<number>`coalesce(max(${serviceQuestions.sortOrder}), -1)` })
      .from(serviceQuestions)
    sortOrder = Number(row?.max ?? -1) + 1
  }

  const [created] = await db
    .insert(serviceQuestions)
    .values({
      id: `custom-${randomUUID().slice(0, 12)}`,
      serviceId: input.serviceId,
      label: input.label,
      type: input.type,
      options,
      min,
      max,
      defaultValue: input.defaultValue ?? null,
      priceImpact,
      required: input.required,
      active: input.active,
      sortOrder,
    })
    .returning()
  return toQuestionDto(created)
}

export async function updateQuestion(db: Database, id: string, input: QuestionUpdateInput): Promise<QuestionDto> {
  const [existing] = await db.select().from(serviceQuestions).where(eq(serviceQuestions.id, id)).limit(1)
  if (!existing) {
    throw new NotFoundError('پرسش موردنظر پیدا نشد.')
  }

  const type = input.type ?? existing.type
  const options = type === 'select' ? (input.options ?? existing.options) : []
  const min = type === 'number' ? (input.min !== undefined ? input.min : existing.min) : null
  const max = type === 'number' ? (input.max !== undefined ? input.max : existing.max) : null
  const priceImpact =
    type === 'number' ? (input.priceImpact !== undefined ? input.priceImpact : existing.priceImpact) : null
  validateQuestionShape(type, options, min, max)

  const updates: Partial<typeof serviceQuestions.$inferInsert> = {
    updatedAt: new Date(),
    type,
    options,
    min,
    max,
    priceImpact,
  }
  if (input.label !== undefined) updates.label = input.label
  if (input.defaultValue !== undefined) updates.defaultValue = input.defaultValue
  if (input.required !== undefined) updates.required = input.required
  if (input.active !== undefined) updates.active = input.active
  if (input.sortOrder !== undefined) updates.sortOrder = input.sortOrder

  const [updated] = await db.update(serviceQuestions).set(updates).where(eq(serviceQuestions.id, id)).returning()
  return toQuestionDto(updated)
}

export async function deleteQuestion(db: Database, id: string): Promise<void> {
  const [existing] = await db
    .select({ id: serviceQuestions.id })
    .from(serviceQuestions)
    .where(eq(serviceQuestions.id, id))
    .limit(1)
  if (!existing) {
    throw new NotFoundError('پرسش موردنظر پیدا نشد.')
  }
  if (defaultQuestionIds.has(id)) {
    throw new BadRequestError(
      'default_question_locked',
      'پرسش‌های پیش‌فرض قابل حذف نیستند؛ برای حذف از فرم آن‌ها را غیرفعال کنید.',
    )
  }
  await db.delete(serviceQuestions).where(eq(serviceQuestions.id, id))
}

export type QuoteCalculationInput = {
  selected: ServiceId[]
  answers: Record<string, Record<string, string | number | boolean>>
  selectedExtras: string[]
  plan: PlanSlug
}

export type QuoteCalculationResult = {
  quote: Quote
  lineItems: QuoteLineItem[]
  resolvedAnswers: Record<string, Record<string, string | number | boolean>>
  questions: QuestionDto[]
  services: ServiceDto[]
}

export async function calculateQuoteFromCatalog(
  db: Database,
  input: QuoteCalculationInput,
): Promise<QuoteCalculationResult> {
  const catalog = await getCatalog(db)
  const activeServiceIds = new Set(catalog.services.map((service) => service.id))
  const unavailable = input.selected.filter((serviceId) => !activeServiceIds.has(serviceId))
  if (unavailable.length > 0) {
    throw new BadRequestError('service_unavailable', 'برخی از خدمات انتخاب‌شده در حال حاضر فعال نیستند.', {
      services: unavailable,
    })
  }

  const activePlan = catalog.plans.find((plan) => plan.slug === input.plan)
  if (!activePlan) {
    throw new BadRequestError('plan_unavailable', 'پلن انتخاب‌شده در حال حاضر فعال نیست.', {
      plan: input.plan,
    })
  }

  const pricingServices = catalog.services.map(toPricingService)
  const pricingQuestions = catalog.questions.map(toPricingQuestion)
  const resolvedAnswers = resolveAnswers(input.selected, pricingQuestions, input.answers)
  const quote = calculateQuote({
    selected: input.selected,
    answers: resolvedAnswers,
    selectedExtras: input.selectedExtras,
    plan: input.plan,
    services: pricingServices,
    questions: pricingQuestions,
    plans: catalog.plans.map((plan) => ({
      slug: plan.slug,
      name: plan.name,
      multiplier: plan.multiplier,
    })),
  })

  return {
    quote,
    lineItems: quoteToLineItems(quote),
    resolvedAnswers,
    questions: catalog.questions,
    services: catalog.services,
  }
}

export function resolveAnswerRows(
  selected: readonly ServiceId[],
  questions: readonly QuestionDto[],
  answers: Record<string, Record<string, string | number | boolean>>,
): { serviceId: string; questionId: string; label: string; value: string | number | boolean }[] {
  const rows: { serviceId: string; questionId: string; label: string; value: string | number | boolean }[] = []
  const questionById = new Map(questions.map((question) => [question.id, question]))
  for (const serviceId of selected) {
    const entries = answers[serviceId]
    if (!entries) continue
    for (const [questionId, value] of Object.entries(entries)) {
      if (value === undefined || value === null) continue
      const label = questionById.get(questionId)?.label ?? questionId
      rows.push({ serviceId, questionId, label, value })
    }
  }
  return rows
}
