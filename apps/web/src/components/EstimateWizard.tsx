import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronLeft, RefreshCw, Sparkles } from 'lucide-react'
import { BUDGETS, URGENCIES, type AnswerMap, type AnswerValue, type Budget, type Urgency } from '@agency/shared'
import { useAuth } from '../auth/useAuth'
import { useCatalog } from '../hooks/useCatalog'
import { useCreateEstimate } from '../hooks/useEstimates'
import { useCreateOrder } from '../hooks/useOrders'
import { toApiError } from '../lib/api/client'
import { calculateQuote, isPlanSlug, isServiceId, resolveAnswers, type PlanSlug, type ServiceId } from '../data/pricing'
import { toMarketingServices } from '../data/siteContent'
import BusinessStep from './wizard/BusinessStep'
import DetailsStep from './wizard/DetailsStep'
import ExtrasStep from './wizard/ExtrasStep'
import ProposalStep from './wizard/ProposalStep'
import ServiceStep from './wizard/ServiceStep'
import SummaryAside from './wizard/SummaryAside'
import WizardProgress from './wizard/WizardProgress'
import { EMPTY_BUSINESS, type Business, type BusinessField } from './wizard/types'

const steps = ['خدمات', 'کسب‌وکار', 'جزئیات', 'اولویت‌ها', 'پیشنهاد']
const DRAFT_KEY = 'agency-estimate-draft'

type WizardDraft = {
  selected: ServiceId[]
  answers: AnswerMap
  business: Business
  selectedExtras: string[]
  budget: Budget
  urgency: Urgency
  plan: PlanSlug
  step: number
  saved: boolean
  savedCode: string | null
}

function isBudget(value: unknown): value is Budget {
  return typeof value === 'string' && (BUDGETS as readonly string[]).includes(value)
}

function isUrgency(value: unknown): value is Urgency {
  return typeof value === 'string' && (URGENCIES as readonly string[]).includes(value)
}

function normalizeBusiness(value: unknown): Business {
  const source = value && typeof value === 'object' ? (value as Partial<Record<BusinessField, unknown>>) : {}
  const result: Business = { ...EMPTY_BUSINESS }
  for (const key of Object.keys(EMPTY_BUSINESS) as BusinessField[]) {
    if (typeof source[key] === 'string') result[key] = source[key]
  }
  return result
}

function readDraft(): WizardDraft | null {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const value = JSON.parse(raw) as Partial<WizardDraft> | null
    if (!value || typeof value !== 'object') return null
    const selected = Array.isArray(value.selected) ? value.selected.filter(isServiceId) : []
    const selectedExtras = Array.isArray(value.selectedExtras)
      ? value.selectedExtras.filter((item): item is string => typeof item === 'string')
      : []
    const answers = value.answers && typeof value.answers === 'object' ? (value.answers as AnswerMap) : {}
    const step = typeof value.step === 'number' && value.step >= 0 && value.step <= 4 ? Math.floor(value.step) : 0
    return {
      selected,
      answers,
      business: normalizeBusiness(value.business),
      selectedExtras,
      budget: isBudget(value.budget) ? value.budget : 'flexible',
      urgency: isUrgency(value.urgency) ? value.urgency : 'normal',
      plan: isPlanSlug(value.plan) ? value.plan : ('professional' as PlanSlug),
      step,
      saved: value.saved === true,
      savedCode: typeof value.savedCode === 'string' ? value.savedCode : null,
    }
  } catch {
    return null
  }
}

function writeDraft(draft: WizardDraft): void {
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
  } catch {
    /* session storage is optional */
  }
}

function clearDraft(): void {
  try {
    window.sessionStorage.removeItem(DRAFT_KEY)
  } catch {
    /* session storage is optional */
  }
}

function redirectToLogin(): void {
  const returnTo = `/estimate${window.location.search}`
  window.location.assign(`/login?redirect=${encodeURIComponent(returnTo)}`)
}

export default function EstimateWizard() {
  const [params] = useState(() => new URLSearchParams(window.location.search))
  const [draft] = useState<WizardDraft | null>(() => readDraft())
  const { status } = useAuth()
  const catalogQuery = useCatalog()
  const createEstimate = useCreateEstimate()
  const createOrder = useCreateOrder()

  const [step, setStep] = useState(draft?.step ?? 0)
  const [selected, setSelected] = useState<ServiceId[] | null>(() =>
    draft && draft.selected.length > 0 ? draft.selected : null,
  )
  const [answers, setAnswers] = useState<AnswerMap>(draft?.answers ?? {})
  const [business, setBusiness] = useState<Business>(draft?.business ?? { ...EMPTY_BUSINESS })
  const [selectedExtras, setSelectedExtras] = useState<string[]>(draft?.selectedExtras ?? [])
  const [budget, setBudget] = useState<Budget>(draft?.budget ?? 'flexible')
  const [urgency, setUrgency] = useState<Urgency>(draft?.urgency ?? 'normal')
  const [plan, setPlan] = useState<PlanSlug>(() => {
    const fromQuery = params.get('plan')
    if (isPlanSlug(fromQuery)) return fromQuery
    return draft?.plan ?? ('professional' as PlanSlug)
  })
  const [saved, setSaved] = useState(draft?.saved ?? false)
  const [savedCode, setSavedCode] = useState<string | null>(draft?.savedCode ?? null)
  const [pendingAction, setPendingAction] = useState<'save' | 'order' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const pricingServices = useMemo(() => catalogQuery.data?.pricingServices ?? [], [catalogQuery.data])
  const questions = useMemo(() => catalogQuery.data?.questions ?? [], [catalogQuery.data])
  const catalogPlans = useMemo(() => catalogQuery.data?.plans ?? [], [catalogQuery.data])

  const effectivePlan = useMemo<PlanSlug>(() => {
    if (catalogPlans.some((item) => item.slug === plan)) return plan
    const fallback = catalogPlans.find((item) => item.featured) ?? catalogPlans[0]
    return fallback?.slug ?? plan
  }, [catalogPlans, plan])

  const defaultSelected = useMemo<ServiceId[]>(() => {
    if (selected !== null || !catalogQuery.data) return []
    const fromQuery = params.get('service')
    const activeIds = catalogQuery.data.pricingServices.filter((item) => item.active).map((item) => item.id)
    if (isServiceId(fromQuery) && activeIds.includes(fromQuery)) return [fromQuery]
    return activeIds[0] ? [activeIds[0]] : []
  }, [catalogQuery.data, params, selected])
  const effectiveSelected = useMemo(() => selected ?? defaultSelected, [selected, defaultSelected])

  useEffect(() => {
    writeDraft({
      selected: effectiveSelected,
      answers,
      business,
      selectedExtras,
      budget,
      urgency,
      plan: effectivePlan,
      step,
      saved,
      savedCode,
    })
  }, [effectiveSelected, answers, business, selectedExtras, budget, urgency, effectivePlan, step, saved, savedCode])

  const resolvedAnswers = useMemo(
    () => resolveAnswers(effectiveSelected, questions, answers),
    [effectiveSelected, questions, answers],
  )

  const quote = useMemo(
    () =>
      calculateQuote({
        selected: effectiveSelected,
        answers: resolvedAnswers,
        selectedExtras,
        plan: effectivePlan,
        services: pricingServices,
        questions,
        plans: catalogPlans,
      }),
    [effectiveSelected, resolvedAnswers, selectedExtras, effectivePlan, pricingServices, questions, catalogPlans],
  )

  const catalogServices = useMemo(() => catalogQuery.data?.services ?? [], [catalogQuery.data])

  const visibleServices = useMemo(
    () =>
      toMarketingServices(catalogServices.filter((service) => service.active)).map((service) => ({
        id: service.id,
        icon: service.icon,
        summary: service.summary,
        label: service.title,
      })),
    [catalogServices],
  )

  const toggleService = (id: ServiceId) => {
    setSaved(false)
    setSelected((current) => {
      const base = current ?? effectiveSelected
      return base.includes(id) ? base.filter((item) => item !== id) : [...base, id]
    })
  }

  const updateAnswer = (serviceId: ServiceId, questionId: string, value: AnswerValue) => {
    setSaved(false)
    setAnswers((current) => ({
      ...current,
      [serviceId]: { ...current[serviceId], [questionId]: value },
    }))
  }

  const updateBusiness = (key: BusinessField, value: string) => {
    setSaved(false)
    setBusiness((current) => ({ ...current, [key]: value }))
  }

  const toggleExtra = (id: string) => {
    setSaved(false)
    setSelectedExtras((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]))
  }

  const buildPayload = () => ({
    selected: effectiveSelected,
    answers: resolvedAnswers,
    selectedExtras,
    plan: effectivePlan,
    business,
    budget,
    urgency,
  })

  const ensureAuthenticated = (): boolean => {
    if (status === 'authenticated') return true
    writeDraft({
      selected: effectiveSelected,
      answers,
      business,
      selectedExtras,
      budget,
      urgency,
      plan: effectivePlan,
      step,
      saved,
      savedCode,
    })
    redirectToLogin()
    return false
  }

  const saveEstimate = async () => {
    if (!ensureAuthenticated() || effectiveSelected.length === 0) return
    setPendingAction('save')
    setActionError(null)
    try {
      const estimate = await createEstimate.mutateAsync(buildPayload())
      setSaved(true)
      setSavedCode(estimate.code)
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.status === 401) {
        redirectToLogin()
        return
      }
      setActionError(apiError.message)
    } finally {
      setPendingAction(null)
    }
  }

  const submitOrder = async () => {
    if (!ensureAuthenticated() || effectiveSelected.length === 0) return
    setPendingAction('order')
    setActionError(null)
    try {
      const order = await createOrder.mutateAsync(buildPayload())
      clearDraft()
      window.location.assign(`/account/orders/${order.id}?created=1`)
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.status === 401) {
        redirectToLogin()
        return
      }
      setActionError(apiError.message)
      setPendingAction(null)
    }
  }

  const canContinue = step !== 0 || effectiveSelected.length > 0

  if (catalogQuery.isLoading) {
    return (
      <section className="marketing-section estimate-wizard-section">
        <div className="container">
          <div className="portal-card">
            <div className="portal-loading-row">
              <span className="auth-gate-spinner" aria-hidden="true" />
              در حال دریافت خدمات و پرسش‌های ویزارد...
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (catalogQuery.isError || !catalogQuery.data) {
    return (
      <section className="marketing-section estimate-wizard-section">
        <div className="container">
          <div className="portal-card">
            <div className="portal-empty">
              <span>
                <RefreshCw size={27} />
              </span>
              <h3>دریافت کاتالوگ خدمات ناموفق بود</h3>
              <p>ارتباط با سرور برقرار نشد. لطفاً از اجرای API مطمئن شوید و دوباره تلاش کنید.</p>
              <button type="button" className="button button-primary" onClick={() => void catalogQuery.refetch()}>
                تلاش دوباره <RefreshCw size={15} />
              </button>
            </div>
          </div>
        </div>
      </section>
    )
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
            <p>
              چند انتخاب کوتاه انجام دهید؛ برآورد زیر بر اساس خدمات کاتالوگ و پلن انتخابی محاسبه و در سرور ثبت می‌شود.
            </p>
          </div>
          <span className="wizard-demo-badge">
            <Sparkles size={14} /> محاسبه بر اساس کاتالوگ سرور
          </span>
        </div>
        <WizardProgress steps={steps} current={step} />
        <div className="wizard-layout">
          <div className="wizard-main">
            {step === 0 && (
              <ServiceStep
                services={visibleServices}
                plans={catalogPlans}
                selected={effectiveSelected}
                plan={effectivePlan}
                onToggle={toggleService}
                onPlanChange={setPlan}
              />
            )}
            {step === 1 && <BusinessStep business={business} onChange={updateBusiness} />}
            {step === 2 && (
              <DetailsStep
                selected={effectiveSelected}
                answers={answers}
                questions={questions}
                services={pricingServices}
                onAnswer={updateAnswer}
              />
            )}
            {step === 3 && (
              <ExtrasStep
                selectedExtras={selectedExtras}
                budget={budget}
                urgency={urgency}
                onToggleExtra={toggleExtra}
                onBudgetChange={(value) => {
                  if (isBudget(value)) setBudget(value)
                }}
                onUrgencyChange={(value) => {
                  if (isUrgency(value)) setUrgency(value)
                }}
              />
            )}
            {step === 4 && (
              <ProposalStep
                quote={quote}
                business={business}
                budget={budget}
                urgency={urgency}
                saved={saved}
                savedCode={savedCode}
                isAuthenticated={status === 'authenticated'}
                pendingAction={pendingAction}
                error={actionError}
                onOrder={() => void submitOrder()}
                onSave={() => void saveEstimate()}
                onReset={() => {
                  setStep(0)
                  setSaved(false)
                  setSavedCode(null)
                  setActionError(null)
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
          تعرفه محاسبه‌شده با ضریب پلن «{quote.planLabel}» (×
          {quote.planMultiplier.toLocaleString('fa-IR', { maximumFractionDigits: 2 })}) اعمال شده و تخفیف بسته چندخدمتی
          به‌صورت شفاف در پیش‌نمایش نمایش داده می‌شود. پلن‌های موجود: {catalogPlans.map((item) => item.name).join('، ')}
          .
        </p>
      </div>
    </section>
  )
}
