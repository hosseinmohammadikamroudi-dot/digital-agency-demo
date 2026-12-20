export type Business = {
  name: string
  industry: string
  audience: string
  goal: string
  currentSite: string
  notes: string
}

export type BusinessField = keyof Business

export const EMPTY_BUSINESS: Business = {
  name: '',
  industry: '',
  audience: '',
  goal: '',
  currentSite: '',
  notes: '',
}
