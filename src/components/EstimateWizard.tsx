import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronLeft, Sparkles } from 'lucide-react'
import { createDemoOrder } from '../data/demoStore'
import { getAdminQuestions, getAdminServices } from '../data/adminStore'
import { saveDemoEstimate } from '../data/estimates'
import {
  DEFAULT_PLAN,
  PLAN_PRICING,
  calculateQuote,
  isPlanSlug,
  isServiceId,
  quoteToLineItems,
  resolveAnswers,
  type AnswerMap,
  type AnswerValue,
  type PlanSlug,
  type ServiceId,
} from '../data/pricing'
import { plans, services as contentServices } from '../data/siteContent'
import BusinessStep from './wizard/BusinessStep'
import DetailsStep from './wizard/DetailsStep'
import ExtrasStep from './wizard/ExtrasStep'
import ProposalStep from './wizard/ProposalStep'
import ServiceStep from './wizard/ServiceStep'
import SummaryAside from './wizard/SummaryAside'
import WizardProgress from './wizard/WizardProgress'
import { EMPTY_BUSINESS, type Business, type BusinessField } from './wizard/types'

const steps = ['خدمات', 'کسب‌وکار', 'جزئیات', 'اولویت‌ها', 'پیشنهاد']

export default function EstimateWizard() {
  const [params] = useState(() => new URLSearchParams(window.location.search))
  const [step, setStep] = useState(0)
  const [adminServices] = useState(() => getAdminServices())
  const [questions] = useState(() => getAdminQuestions())
  const [selected, setSelected] = useState<ServiceId[]>(() => {
    const fromQuery = params.get('service')
    const activeServices = adminServices.filter((item) => item.active)
    if (isServiceId(fromQuery) && activeServices.some((item) => item.id === fromQuery)) return [fromQuery]
    const firstActive = activeServices[0]
    return firstActive ? [firstActive.id] : []
  })
  const [answers, setAnswers] = useState<AnswerMap>({})
  const [business, setBusiness] = useState<Business>({ ...EMPTY_BUSINESS })
  const [selectedExtras, setSelectedExtras] = useState<string[]>([])
  const [budget, setBudget] = useState('flexible')
  const [urgency, setUrgency] = useState('normal')
  const [plan, setPlan] = useState<PlanSlug>(() => {
    const fromQuery = params.get('plan')
    return isPlanSlug(fromQuery) ? fromQuery : DEFAULT_PLAN
  })
  const [saved, setSaved] = useState(false)

  const resolvedAnswers = useMemo(() => resolveAnswers(selected, questions, answers), [selected, questions, answers])

  const quote = useMemo(
    () =>
      calculateQuote({
        selected,
        answers: resolvedAnswers,
        selectedExtras,
        plan,
        services: adminServices,
        questions,
      }),
    [selected, resolvedAnswers, selectedExtras, plan, adminServices, questions],
  )

  const visibleServices = useMemo(
    () =>
      contentServices.flatMap((service) => {
        const configured = adminServices.find((item) => item.id === service.slug && item.active)
        if (!configured) return []
        return [{ id: configured.id, icon: service.icon, summary: service.summary, label: configured.label }]
      }),
    [adminServices],
  )

  const toggleService = (id: ServiceId) =>
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))

  const updateAnswer = (serviceId: ServiceId, questionId: string, value: AnswerValue) =>
    setAnswers((current) => ({
      ...current,
      [serviceId]: { ...current[serviceId], [questionId]: value },
    }))

  const updateBusiness = (key: BusinessField, value: string) => setBusiness((current) => ({ ...current, [key]: value }))

  const toggleExtra = (id: string) =>
    setSelectedExtras((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]))

  const canContinue = step !== 0 || selected.length > 0

  const saveEstimate = () => {
    const ok = saveDemoEstimate({
      id: `EST-${Date.now().toString().slice(-7)}`,
      createdAt: new Date().toISOString(),
      selected,
      answers: resolvedAnswers,
      business,
      selectedExtras,
      budget,
      urgency,
      plan: quote.planLabel,
      planSlug: quote.plan,
      quote,
      status: 'پیش‌نویس نمایشی',
    })
    setSaved(ok)
  }

  const submitDemoOrder = () => {
    const order = createDemoOrder({
      business,
      services: quote.items.map((item) => item.label),
      lineItems: quoteToLineItems(quote),
      answers: resolvedAnswers,
      total: quote.total,
      monthly: quote.monthly,
      plan: quote.planLabel,
      budget,
      urgency,
    })
    window.location.href = `/account/orders/${order.id}?created=1`
  }

  return (
    <section className="marketing-section estimate-wizard-section">
      <div className="container">
        <div className="wizard-heading">
          <div>
            <span className="eyebrow">
              <i className="eyebrow-dot" />
              نیازسنجی تعاملی / PROJECT ESTIMATOR
            </span>
            <h2>پیشنهاد اولیه متناسب با پروژه شما</h2>
            <p>چند انتخاب کوتاه انجام دهید؛ برآورد زیر بر اساس تعرفه‌های نمونه این نسخه و پلن انتخابی محاسبه می‌شود.</p>
          </div>
          <span className="wizard-demo-badge">
            <Sparkles size={14} /> محاسبه نمایشی
          </span>
        </div>
        <WizardProgress steps={steps} current={step} />
        <div className="wizard-layout">
          <div className="wizard-main">
            {step === 0 && (
              <ServiceStep
                services={visibleServices}
                selected={selected}
                plan={plan}
                onToggle={toggleService}
                onPlanChange={setPlan}
              />
            )}
            {step === 1 && <BusinessStep business={business} onChange={updateBusiness} />}
            {step === 2 && (
              <DetailsStep
                selected={selected}
                answers={answers}
                questions={questions}
                services={adminServices}
                onAnswer={updateAnswer}
              />
            )}
            {step === 3 && (
              <ExtrasStep
                selectedExtras={selectedExtras}
                budget={budget}
                urgency={urgency}
                onToggleExtra={toggleExtra}
                onBudgetChange={setBudget}
                onUrgencyChange={setUrgency}
              />
            )}
            {step === 4 && (
              <ProposalStep
                quote={quote}
                business={business}
                budget={budget}
                urgency={urgency}
                saved={saved}
                onOrder={submitDemoOrder}
                onSave={saveEstimate}
                onReset={() => {
                  setStep(0)
                  setSaved(false)
                }}
              />
            )}
            <div className="wizard-controls">
              {step > 0 ? (
                <button className="button button-outline" onClick={() => setStep((value) => value - 1)}>
                  <ArrowRight size={16} /> مرحله قبل
                </button>
              ) : (
                <a className="text-link" href="/services">
                  مرور خدمات <ChevronLeft size={16} />
                </a>
              )}
              {step < 4 && (
                <button
                  className="button button-primary"
                  disabled={!canContinue}
                  onClick={() => setStep((value) => Math.min(4, value + 1))}
                >
                  ادامه <ArrowLeft size={16} />
                </button>
              )}
            </div>
          </div>
          <SummaryAside quote={quote} />
        </div>
        <p className="wizard-help wizard-plan-foot">
          تعرفه محاسبه‌شده با ضریب پلن «{PLAN_PRICING[plan].name}» (×
          {PLAN_PRICING[plan].multiplier.toLocaleString('fa-IR', { maximumFractionDigits: 2 })}) اعمال شده و تخفیف بسته
          چندخدمتی به‌صورت شفاف در پیش‌نمایش نمایش داده می‌شود. پلن‌های موجود:{' '}
          {plans.map((item) => item.name).join('، ')}.
        </p>
      </div>
    </section>
  )
}
