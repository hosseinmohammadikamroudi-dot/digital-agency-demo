import {
  calculateQuote,
  quoteToLineItems,
  resolveAnswers,
  type PlanSlug,
  type PricingQuestion,
  type Quote,
  type QuoteLineItem,
  type ServiceId,
  type ServicePricing,
} from '@agency/shared'
import { asc, eq } from 'drizzle-orm'
import type { z } from 'zod'
import type { Database } from '../db/client'
import { plans, serviceQuestions, services, type PlanRow, type QuestionRow, type ServiceRow } from '../db/schema'
import { BadRequestError } from '../lib/errors'
import type { planSchema, questionSchema, serviceSchema } from '@agency/shared'

export type ServiceDto = z.infer<typeof serviceSchema>
export type QuestionDto = z.infer<typeof questionSchema>
export type PlanDto = z.infer<typeof planSchema>

export type CatalogDto = {
  services: ServiceDto[]
  questions: QuestionDto[]
  plans: PlanDto[]
}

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
