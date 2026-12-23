import { useQuery } from '@tanstack/react-query'
import type { Plan, PricingQuestion, Question, Service, ServicePricing } from '@agency/shared'
import { catalogApi } from '../lib/api/endpoints'

export type CatalogData = {
  services: Service[]
  pricingServices: ServicePricing[]
  questions: PricingQuestion[]
  plans: Plan[]
}

export const catalogQueryKey = ['catalog'] as const

export function toPricingServices(services: readonly Service[]): ServicePricing[] {
  return [...services]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((service) => ({
      id: service.id,
      label: service.label,
      shortLabel: service.shortLabel,
      category: service.category,
      description: service.description,
      basePrice: service.basePrice,
      billing: service.billing,
      pricingMode: service.pricingMode,
      active: service.active,
    }))
}

export function toPricingQuestions(questions: readonly Question[]): PricingQuestion[] {
  return [...questions]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((question) => ({
      id: question.id,
      serviceId: question.serviceId,
      label: question.label,
      type: question.type,
      options: [...question.options],
      ...(Object.keys(question.optionImpacts).length > 0 ? { optionImpacts: { ...question.optionImpacts } } : {}),
      ...(question.min !== null ? { min: question.min } : {}),
      ...(question.max !== null ? { max: question.max } : {}),
      ...(question.defaultValue !== null ? { defaultValue: question.defaultValue } : {}),
      ...(question.priceImpact !== null ? { priceImpact: question.priceImpact } : {}),
      required: question.required,
      active: question.active,
    }))
}

export async function fetchCatalog(): Promise<CatalogData> {
  const [servicesResponse, questionsResponse, plansResponse] = await Promise.all([
    catalogApi.services(),
    catalogApi.questions(),
    catalogApi.plans(),
  ])
  return {
    services: servicesResponse.items,
    pricingServices: toPricingServices(servicesResponse.items),
    questions: toPricingQuestions(questionsResponse.items),
    plans: plansResponse.items,
  }
}

export function useCatalog() {
  return useQuery({
    queryKey: catalogQueryKey,
    queryFn: fetchCatalog,
    staleTime: 5 * 60 * 1000,
  })
}
