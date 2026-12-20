import { EMPTY_BUSINESS, estimateInputSchema, type Estimate } from '@agency/shared'
import { desc, eq } from 'drizzle-orm'
import type { z } from 'zod'
import type { Database } from '../db/client'
import { estimates, type EstimateRow } from '../db/schema'
import { generatePublicCode } from '../lib/crypto'
import { NotFoundError } from '../lib/errors'
import { calculateQuoteFromCatalog } from './catalog.service'
import type { AppDeps } from './context'
import { hasPermission, type AuthContext } from './auth.service'

export type EstimateInput = z.infer<typeof estimateInputSchema>

export type EstimateDto = {
  id: string
  code: string
  status: Estimate['status']
  selected: Estimate['selected']
  answers: Estimate['answers']
  business: Estimate['business']
  selectedExtras: string[]
  budget: Estimate['budget']
  urgency: Estimate['urgency']
  planSlug: Estimate['planSlug']
  planLabel: string
  quote: Estimate['quote']
  total: number
  monthly: number
  createdAt: string
  updatedAt: string
}

export function toEstimateDto(row: EstimateRow): EstimateDto {
  return {
    id: row.id,
    code: row.code,
    status: row.status,
    selected: row.selected,
    answers: row.answers,
    business: { ...EMPTY_BUSINESS, ...row.business },
    selectedExtras: row.selectedExtras,
    budget: row.budget as EstimateDto['budget'],
    urgency: row.urgency,
    planSlug: row.planSlug,
    planLabel: row.planLabel,
    quote: row.quote,
    total: Number(row.total),
    monthly: Number(row.monthly),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export async function createEstimate(deps: AppDeps, auth: AuthContext, input: EstimateInput): Promise<EstimateDto> {
  const calculation = await calculateQuoteFromCatalog(deps.db, input)
  const [row] = await deps.db
    .insert(estimates)
    .values({
      code: generatePublicCode('EST'),
      userId: auth.user.id,
      status: 'saved',
      selected: input.selected,
      answers: calculation.resolvedAnswers,
      business: input.business,
      selectedExtras: calculation.quote.selectedExtras,
      budget: input.budget,
      urgency: input.urgency,
      planSlug: calculation.quote.plan,
      planLabel: calculation.quote.planLabel,
      quote: calculation.quote,
      total: calculation.quote.total,
      monthly: calculation.quote.monthly,
    })
    .returning()
  return toEstimateDto(row)
}

export async function listEstimates(deps: AppDeps, auth: AuthContext): Promise<EstimateDto[]> {
  const rows = await deps.db
    .select()
    .from(estimates)
    .where(eq(estimates.userId, auth.user.id))
    .orderBy(desc(estimates.createdAt))
  return rows.map(toEstimateDto)
}

export async function findEstimate(
  db: Database,
  id: string,
  options: { userId?: string } = {},
): Promise<EstimateRow | null> {
  const [row] = await db.select().from(estimates).where(eq(estimates.id, id)).limit(1)
  if (!row) return null
  if (options.userId && row.userId !== options.userId) return null
  return row
}

export async function getEstimate(deps: AppDeps, auth: AuthContext, id: string): Promise<EstimateDto> {
  const allowAny = hasPermission(auth, 'customers')
  const row = await findEstimate(deps.db, id, allowAny ? {} : { userId: auth.user.id })
  if (!row) {
    throw new NotFoundError('برآورد موردنظر پیدا نشد.')
  }
  return toEstimateDto(row)
}
