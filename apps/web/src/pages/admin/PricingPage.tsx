import { useMemo, useState } from 'react'
import { CircleDollarSign, LockKeyhole, RefreshCw, Save } from 'lucide-react'
import type { Plan, PlanUpdateInput, Service } from '@agency/shared'
import { formatMoney } from '../../data/portalOrder'
import { useAdminCatalog, useUpdatePlan, useUpdateServicePricing } from '../../hooks/useAdmin'
import { toApiError } from '../../lib/api/client'
import { EmptyPanel, PageHeading } from './AdminUi'

type PlanDraft = {
  name: string
  english: string
  description: string
  multiplier: string
  featured: boolean
  bestFor: string
  featuresText: string
  active: boolean
}

function toPlanDraft(plan: Plan): PlanDraft {
  return {
    name: plan.name,
    english: plan.english,
    description: plan.description,
    multiplier: String(plan.multiplier),
    featured: plan.featured,
    bestFor: plan.bestFor,
    featuresText: plan.features.join('\n'),
    active: plan.active,
  }
}

function parseFeatures(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

function buildPlanPatch(plan: Plan, draft: PlanDraft): PlanUpdateInput | null {
  const patch: PlanUpdateInput = {}
  if (draft.name.trim() !== plan.name) patch.name = draft.name.trim()
  if (draft.english.trim() !== plan.english) patch.english = draft.english.trim()
  if (draft.description.trim() !== plan.description) patch.description = draft.description.trim()
  const multiplier = Number(draft.multiplier)
  if (Number.isFinite(multiplier) && multiplier !== plan.multiplier) patch.multiplier = multiplier
  if (draft.featured !== plan.featured) patch.featured = draft.featured
  if (draft.bestFor.trim() !== plan.bestFor) patch.bestFor = draft.bestFor.trim()
  const features = parseFeatures(draft.featuresText)
  if (features.join('\n') !== plan.features.join('\n')) patch.features = features
  if (draft.active !== plan.active) patch.active = draft.active
  return Object.keys(patch).length ? patch : null
}

export default function PricingPage() {
  const catalogQuery = useAdminCatalog()
  const updateServicePricing = useUpdateServicePricing()
  const updatePlan = useUpdatePlan()
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({})
  const [planDrafts, setPlanDrafts] = useState<Record<string, PlanDraft>>({})
  const [savedServiceId, setSavedServiceId] = useState<string | null>(null)
  const [savedPlanSlug, setSavedPlanSlug] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const services = useMemo(() => catalogQuery.data?.services ?? [], [catalogQuery.data])
  const plans = useMemo(() => catalogQuery.data?.plans ?? [], [catalogQuery.data])

  const savePrice = async (service: Service) => {
    const raw = priceDrafts[service.id] ?? String(service.basePrice)
    const amount = Number(raw)
    if (!Number.isFinite(amount) || amount < 0 || !Number.isInteger(amount)) {
      setError('قیمت پایه باید یک عدد صحیح و غیرمنفی به تومان باشد.')
      return
    }
    if (amount === service.basePrice) return
    setError(null)
    setSavedServiceId(null)
    try {
      const { service: updated } = await updateServicePricing.mutateAsync({
        id: service.id,
        input: { basePrice: amount },
      })
      setPriceDrafts((current) => ({ ...current, [service.id]: String(updated.basePrice) }))
      setSavedServiceId(service.id)
    } catch (saveError) {
      setError(toApiError(saveError).message)
    }
  }

  const updatePlanDraft = (plan: Plan, patch: Partial<PlanDraft>) => {
    setSavedPlanSlug(null)
    setError(null)
    setPlanDrafts((current) => ({
      ...current,
      [plan.slug]: { ...(current[plan.slug] ?? toPlanDraft(plan)), ...patch },
    }))
  }

  const savePlan = async (plan: Plan) => {
    const draft = planDrafts[plan.slug] ?? toPlanDraft(plan)
    const multiplier = Number(draft.multiplier)
    if (!Number.isFinite(multiplier) || multiplier < 0.1 || multiplier > 5) {
      setError('ضریب پلن باید عددی بین ۰.۱ تا ۵ باشد.')
      return
    }
    const patch = buildPlanPatch(plan, draft)
    if (!patch) return
    if ((patch.name !== undefined && !patch.name) || (patch.english !== undefined && !patch.english)) {
      setError('نام فارسی و انگلیسی پلن نمی‌توانند خالی باشند.')
      return
    }
    setError(null)
    setSavedPlanSlug(null)
    try {
      const { plan: updated } = await updatePlan.mutateAsync({ slug: plan.slug, input: patch })
      setPlanDrafts((current) => ({ ...current, [plan.slug]: toPlanDraft(updated) }))
      setSavedPlanSlug(plan.slug)
    } catch (saveError) {
      setError(toApiError(saveError).message)
    }
  }

  const activeCount = services.filter((item) => item.active).length

  return (
    <>
      <PageHeading
        eyebrow="PRICING ENGINE"
        title="مدیریت تعرفه‌ها"
        description="قیمت پایه خدمات و ضریب پلن‌ها را تغییر دهید؛ ارقام جدید در برآوردها و سفارش‌های بعدی ویزارد استفاده می‌شوند."
      />
      {error && (
        <div className="portal-error-banner" role="alert">
          <span>{error}</span>
        </div>
      )}
      {catalogQuery.isLoading ? (
        <section className="portal-card admin-card">
          <div className="portal-loading-row">
            <span className="auth-gate-spinner" aria-hidden="true" />
            در حال دریافت تعرفه‌ها...
          </div>
        </section>
      ) : catalogQuery.isError ? (
        <section className="portal-card admin-card">
          <EmptyPanel
            title="دریافت تعرفه‌ها ناموفق بود"
            description={toApiError(catalogQuery.error).message}
            action={
              <button type="button" className="button button-primary" onClick={() => void catalogQuery.refetch()}>
                تلاش دوباره <RefreshCw size={15} />
              </button>
            }
          />
        </section>
      ) : (
        <>
          <section className="portal-card admin-card">
            <div className="portal-card-heading">
              <div>
                <h3>تعرفه پایه خدمات</h3>
                <p>{activeCount.toLocaleString('fa-IR')} خدمت فعال · واحد پولی تومان</p>
              </div>
              <CircleDollarSign size={19} />
            </div>
            <div className="admin-pricing-list">
              {services.map((service) => {
                const raw = priceDrafts[service.id] ?? String(service.basePrice)
                const amount = Number(raw)
                const changed = Number.isFinite(amount) && amount !== service.basePrice
                const pending = updateServicePricing.isPending && updateServicePricing.variables?.id === service.id
                return (
                  <div className="admin-pricing-row" key={service.id}>
                    <div>
                      <strong>{service.label}</strong>
                      <small>
                        {service.billing === 'monthly' ? 'پرداخت دوره‌ای ماهانه' : 'هزینه یک‌باره پروژه'} ·{' '}
                        {service.active ? 'فعال' : 'غیرفعال'} · تعرفه فعلی: {formatMoney(service.basePrice)}
                      </small>
                    </div>
                    <div className="admin-price-edit">
                      <label>
                        <input
                          type="number"
                          min="0"
                          step="100000"
                          value={raw}
                          onChange={(event) => {
                            setSavedServiceId(null)
                            setError(null)
                            setPriceDrafts((current) => ({ ...current, [service.id]: event.target.value }))
                          }}
                          aria-label={`تعرفه پایه ${service.label}`}
                        />
                        <span>تومان</span>
                      </label>
                      <button
                        type="button"
                        className="button button-outline admin-save-button"
                        disabled={!changed || pending}
                        onClick={() => void savePrice(service)}
                      >
                        <Save size={14} />{' '}
                        {pending ? 'در حال ذخیره...' : savedServiceId === service.id && !changed ? 'ذخیره شد' : 'ذخیره'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="portal-card admin-card">
            <div className="portal-card-heading">
              <div>
                <h3>پلن‌ها و ضریب محاسبه</h3>
                <p>شناسه پلن‌ها ثابت است؛ نام، ضریب، توضیحات و وضعیت فعال‌بودن قابل ویرایش‌اند.</p>
              </div>
              <CircleDollarSign size={19} />
            </div>
            <div className="admin-plan-grid">
              {plans.map((plan) => {
                const draft = planDrafts[plan.slug] ?? toPlanDraft(plan)
                const patch = buildPlanPatch(plan, draft)
                const pending = updatePlan.isPending && updatePlan.variables?.slug === plan.slug
                return (
                  <article className={`admin-plan-card ${!draft.active ? 'disabled' : ''}`} key={plan.slug}>
                    <div className="admin-plan-head">
                      <div>
                        <code>{plan.slug}</code>
                        <strong>{plan.name}</strong>
                      </div>
                      <div className="admin-plan-switches">
                        <label className="admin-inline-check">
                          <input
                            type="checkbox"
                            checked={draft.featured}
                            onChange={(event) => updatePlanDraft(plan, { featured: event.target.checked })}
                          />
                          پیشنهادی
                        </label>
                        <label className="admin-switch" title="فعال بودن پلن">
                          <input
                            type="checkbox"
                            checked={draft.active}
                            onChange={(event) => updatePlanDraft(plan, { active: event.target.checked })}
                          />
                          <span />
                        </label>
                      </div>
                    </div>
                    <div className="admin-form-grid">
                      <label>
                        نام فارسی
                        <input
                          value={draft.name}
                          onChange={(event) => updatePlanDraft(plan, { name: event.target.value })}
                        />
                      </label>
                      <label>
                        نام انگلیسی
                        <input
                          dir="ltr"
                          value={draft.english}
                          onChange={(event) => updatePlanDraft(plan, { english: event.target.value })}
                        />
                      </label>
                      <label>
                        ضریب محاسبه
                        <input
                          type="number"
                          min="0.1"
                          max="5"
                          step="0.05"
                          dir="ltr"
                          value={draft.multiplier}
                          onChange={(event) => updatePlanDraft(plan, { multiplier: event.target.value })}
                        />
                      </label>
                      <label>
                        مناسب برای
                        <input
                          value={draft.bestFor}
                          onChange={(event) => updatePlanDraft(plan, { bestFor: event.target.value })}
                        />
                      </label>
                    </div>
                    <label className="admin-form-field">
                      توضیح کوتاه
                      <textarea
                        rows={2}
                        value={draft.description}
                        onChange={(event) => updatePlanDraft(plan, { description: event.target.value })}
                      />
                    </label>
                    <label className="admin-form-field">
                      ویژگی‌ها (هر خط یک مورد)
                      <textarea
                        rows={5}
                        value={draft.featuresText}
                        onChange={(event) => updatePlanDraft(plan, { featuresText: event.target.value })}
                      />
                    </label>
                    <div className="admin-plan-foot">
                      <span>
                        {savedPlanSlug === plan.slug && !patch
                          ? 'تغییرات در سرور ذخیره شد'
                          : draft.active
                            ? 'پلن فعال'
                            : 'پلن غیرفعال'}
                      </span>
                      <button
                        type="button"
                        className="button button-primary admin-save-button"
                        disabled={!patch || pending}
                        onClick={() => void savePlan(plan)}
                      >
                        <Save size={15} /> {pending ? 'در حال ذخیره...' : 'ذخیره پلن'}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        </>
      )}
      <div className="admin-note">
        <LockKeyhole size={17} />
        <span>
          این تعرفه‌ها قابل تغییرند و در سرور ذخیره می‌شوند. تغییر تعرفه یا ضریب پلن، سفارش‌ها و پیش‌فاکتورهایی را که
          قبلاً ثبت شده‌اند بازنویسی نمی‌کند. حداقل یک پلن باید فعال بماند.
        </span>
      </div>
    </>
  )
}
