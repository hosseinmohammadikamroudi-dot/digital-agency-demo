import type { AnswerMap, PlanSlug, Quote, ServiceId } from './pricing'
import { STORAGE_KEYS } from './storageKeys'

export type SavedEstimateBusiness = {
  name?: string
  industry?: string
  audience?: string
  goal?: string
  currentSite?: string
  notes?: string
}

export type SavedEstimate = {
  id: string
  createdAt: string
  selected?: ServiceId[]
  answers?: AnswerMap
  business?: SavedEstimateBusiness
  selectedExtras?: string[]
  budget?: string
  urgency?: string
  plan?: string
  planSlug?: PlanSlug
  quote?: Partial<Quote> & { total?: number }
  status?: string
}

export function getSavedEstimates(): SavedEstimate[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.estimates) || '[]')
    return Array.isArray(value) ? (value as SavedEstimate[]) : []
  } catch {
    return []
  }
}

export function saveDemoEstimate(record: SavedEstimate): boolean {
  try {
    const existing = getSavedEstimates()
    window.localStorage.setItem(STORAGE_KEYS.estimates, JSON.stringify([record, ...existing]))
    return true
  } catch {
    return false
  }
}
