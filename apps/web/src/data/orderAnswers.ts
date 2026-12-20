import {
  DEFAULT_SERVICES,
  getDefaultServiceById,
  type AnswerMap,
  type AnswerValue,
  type PricingQuestion,
  type ServicePricing,
  type ServiceId,
} from './pricing'

export type OrderAnswerItem = { questionId: string; label: string; value: string }
export type OrderAnswerGroup = { serviceId: string; serviceLabel: string; items: OrderAnswerItem[] }

function formatAnswer(value: AnswerValue): string {
  if (typeof value === 'boolean') return value ? 'بله' : 'خیر'
  if (typeof value === 'number') return Number.isFinite(value) ? value.toLocaleString('fa-IR') : '—'
  const text = value.trim()
  return text || '—'
}

export function describeOrderAnswers(
  answers: AnswerMap | undefined,
  questions: readonly PricingQuestion[],
  services: readonly ServicePricing[] = DEFAULT_SERVICES,
): OrderAnswerGroup[] {
  if (!answers) return []
  const groups: OrderAnswerGroup[] = []
  for (const [serviceId, entries] of Object.entries(answers)) {
    if (!entries || typeof entries !== 'object') continue
    const serviceLabel =
      services.find((service) => service.id === serviceId)?.label ?? getDefaultServiceById(serviceId as ServiceId).label
    const items: OrderAnswerItem[] = []
    for (const [questionId, value] of Object.entries(entries)) {
      const label =
        questions.find((question) => question.serviceId === serviceId && question.id === questionId)?.label ??
        questionId
      items.push({ questionId, label, value: formatAnswer(value) })
    }
    if (items.length) groups.push({ serviceId, serviceLabel, items })
  }
  return groups
}
