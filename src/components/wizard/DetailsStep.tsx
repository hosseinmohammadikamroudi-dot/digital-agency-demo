import type { AnswerMap, AnswerValue, PricingQuestion, ServiceId, ServicePricing } from '../../data/pricing'

type DetailsStepProps = {
  selected: ServiceId[]
  answers: AnswerMap
  questions: PricingQuestion[]
  services: ServicePricing[]
  onAnswer: (serviceId: ServiceId, questionId: string, value: AnswerValue) => void
}

function getDefaultAnswer(question: PricingQuestion): AnswerValue {
  if (question.defaultValue !== undefined) return question.defaultValue
  if (question.type === 'select') return question.options[0] ?? ''
  if (question.type === 'number') return question.min ?? 0
  return ''
}

function clampNumber(value: number, min?: number, max?: number): number {
  if (!Number.isFinite(value)) return min ?? 0
  const lower = min ?? 0
  const upper = max ?? Number.MAX_SAFE_INTEGER
  return Math.min(upper, Math.max(lower, value))
}

export default function DetailsStep({ selected, answers, questions, services, onAnswer }: DetailsStepProps) {
  return (
    <div className="wizard-panel">
      <span className="wizard-kicker">مرحله ۳ از ۵</span>
      <h3>جزئیات هر خدمت را مشخص کنید.</h3>
      <p className="wizard-help">
        پرسش‌ها با توجه به خدمات انتخاب‌شده تغییر می‌کنند؛ برچسب‌ها و پرسش‌های سفارشی از فرم‌ساز مدیریت خوانده می‌شوند.
      </p>
      {selected.map((serviceId) => {
        const service = services.find((item) => item.id === serviceId)
        const serviceQuestions = questions.filter((question) => question.serviceId === serviceId && question.active)
        return (
          <div className="wizard-service-questions" key={serviceId}>
            <h4>{service?.label ?? serviceId}</h4>
            {serviceQuestions.length ? (
              <div className="wizard-form-grid">
                {serviceQuestions.map((question) => {
                  const raw = answers[serviceId]?.[question.id]
                  const value = raw !== undefined ? raw : getDefaultAnswer(question)
                  const label = question.label.trim() || 'پرسش بدون عنوان'
                  if (question.type === 'select') {
                    const options = question.options.length ? question.options : [String(value)]
                    return (
                      <label key={question.id}>
                        {label}
                        <select
                          value={String(value)}
                          onChange={(event) => onAnswer(serviceId, question.id, event.target.value)}
                        >
                          {options.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </label>
                    )
                  }
                  if (question.type === 'number') {
                    return (
                      <label key={question.id}>
                        {label}
                        <input
                          type="number"
                          min={question.min}
                          max={question.max}
                          value={Number(value)}
                          onChange={(event) =>
                            onAnswer(
                              serviceId,
                              question.id,
                              clampNumber(Number(event.target.value), question.min, question.max),
                            )
                          }
                        />
                      </label>
                    )
                  }
                  return (
                    <label key={question.id}>
                      {label}
                      <input
                        type="text"
                        value={String(value)}
                        onChange={(event) => onAnswer(serviceId, question.id, event.target.value)}
                      />
                    </label>
                  )
                })}
              </div>
            ) : (
              <p className="wizard-help">برای این خدمت پرسش فعالی ثبت نشده است.</p>
            )}
          </div>
        )
      })}
    </div>
  )
}
