import { Check, Plus } from 'lucide-react'
import type { Plan } from '@agency/shared'
import { isPlanSlug, type PlanSlug, type ServiceId } from '../../data/pricing'
import type { ServiceContentEntry } from '../../data/siteContent'

type ServiceOption = {
  id: ServiceId
  icon: ServiceContentEntry['icon']
  summary: string
  label: string
}

type ServiceStepProps = {
  services: ServiceOption[]
  plans: Plan[]
  selected: ServiceId[]
  plan: PlanSlug
  onToggle: (id: ServiceId) => void
  onPlanChange: (plan: PlanSlug) => void
}

function formatMultiplier(multiplier: number): string {
  return multiplier.toLocaleString('fa-IR', { maximumFractionDigits: 2 })
}

export default function ServiceStep({ services, plans, selected, plan, onToggle, onPlanChange }: ServiceStepProps) {
  const selectedPlan = plans.find((item) => item.slug === plan) ?? plans[0]
  return (
    <div className="wizard-panel">
      <span className="wizard-kicker">مرحله ۱ از ۵</span>
      <h3>به چه خدماتی نیاز دارید؟</h3>
      <p className="wizard-help">
        می‌توانید چند خدمت را هم‌زمان انتخاب کنید. اگر هنوز مطمئن نیستید، انتخاب‌های فعلی قابل تغییرند.
      </p>
      {services.length ? (
        <div className="wizard-service-grid">
          {services.map((service) => {
            const Icon = service.icon
            const active = selected.includes(service.id)
            return (
              <button
                type="button"
                key={service.id}
                className={`wizard-service-option ${active ? 'selected' : ''}`}
                onClick={() => onToggle(service.id)}
                aria-pressed={active}
              >
                <span className="wizard-service-icon">
                  <Icon size={20} />
                </span>
                <span>
                  <strong>{service.label}</strong>
                  <small>{service.summary}</small>
                </span>
                <i>{active ? <Check size={16} /> : <Plus size={16} />}</i>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="wizard-note">
          <p>در حال حاضر هیچ خدمتی در کاتالوگ مدیریت فعال نیست؛ از پنل مدیریت حداقل یک خدمت را فعال کنید.</p>
        </div>
      )}
      <div className="wizard-plan-select">
        <label htmlFor="wizard-plan">پلن پیشنهادی</label>
        <select
          id="wizard-plan"
          value={selectedPlan?.slug ?? plan}
          onChange={(event) => {
            if (isPlanSlug(event.target.value)) onPlanChange(event.target.value)
          }}
        >
          {plans.map((item) => (
            <option value={item.slug} key={item.slug}>
              {item.name} — {item.bestFor}
            </option>
          ))}
        </select>
        {selectedPlan && (
          <p className="wizard-help">
            تعدیل پلن روی جمع برآورد اعمال می‌شود: {selectedPlan.name} با ضریب ×
            {formatMultiplier(selectedPlan.multiplier)} — {selectedPlan.description}
          </p>
        )}
      </div>
    </div>
  )
}
