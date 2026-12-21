import { useMemo, useState } from 'react'
import { BriefcaseBusiness, RefreshCw, Save, ShieldCheck } from 'lucide-react'
import type { Service, ServiceUpdateInput } from '@agency/shared'
import { useAdminCatalog, useUpdateService } from '../../hooks/useAdmin'
import { toApiError } from '../../lib/api/client'
import { EmptyPanel, PageHeading } from './AdminUi'

type ServiceDraft = Pick<Service, 'label' | 'shortLabel' | 'category' | 'description' | 'billing' | 'active'>

function toDraft(service: Service): ServiceDraft {
  return {
    label: service.label,
    shortLabel: service.shortLabel,
    category: service.category,
    description: service.description,
    billing: service.billing,
    active: service.active,
  }
}

function buildServicePatch(service: Service, draft: ServiceDraft): ServiceUpdateInput | null {
  const patch: ServiceUpdateInput = {}
  if (draft.label.trim() !== service.label) patch.label = draft.label.trim()
  if (draft.shortLabel.trim() !== service.shortLabel) patch.shortLabel = draft.shortLabel.trim()
  if (draft.category.trim() !== service.category) patch.category = draft.category.trim()
  if (draft.description.trim() !== service.description) patch.description = draft.description.trim()
  if (draft.billing !== service.billing) patch.billing = draft.billing
  if (draft.active !== service.active) patch.active = draft.active
  return Object.keys(patch).length ? patch : null
}

export default function ServicesPage() {
  const catalogQuery = useAdminCatalog()
  const updateService = useUpdateService()
  const [drafts, setDrafts] = useState<Record<string, ServiceDraft>>({})
  const [savedId, setSavedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const services = useMemo(() => catalogQuery.data?.services ?? [], [catalogQuery.data])

  const updateDraft = (service: Service, patch: Partial<ServiceDraft>) => {
    setSavedId(null)
    setError(null)
    setDrafts((current) => {
      const base = current[service.id] ?? toDraft(service)
      return { ...current, [service.id]: { ...base, ...patch } }
    })
  }

  const save = async (service: Service) => {
    const draft = drafts[service.id] ?? toDraft(service)
    const patch = buildServicePatch(service, draft)
    if (!patch) return
    if (
      (patch.label !== undefined && !patch.label) ||
      (patch.shortLabel !== undefined && !patch.shortLabel) ||
      (patch.category !== undefined && !patch.category)
    ) {
      setError('عنوان، عنوان کوتاه و دسته‌بندی خدمت نمی‌توانند خالی باشند.')
      return
    }
    setError(null)
    setSavedId(null)
    try {
      const { service: updated } = await updateService.mutateAsync({ id: service.id, input: patch })
      setDrafts((current) => ({ ...current, [service.id]: toDraft(updated) }))
      setSavedId(service.id)
    } catch (saveError) {
      setError(toApiError(saveError).message)
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="SERVICE CATALOG"
        title="مدیریت خدمات"
        description="عنوان، توضیح و وضعیت ارائه خدمات را کنترل کنید. غیرفعال‌کردن خدمت آن را از انتخاب‌های ویزارد و صفحات عمومی حذف می‌کند."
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
            در حال دریافت کاتالوگ خدمات...
          </div>
        </section>
      ) : catalogQuery.isError ? (
        <section className="portal-card admin-card">
          <EmptyPanel
            title="دریافت کاتالوگ ناموفق بود"
            description={toApiError(catalogQuery.error).message}
            action={
              <button type="button" className="button button-primary" onClick={() => void catalogQuery.refetch()}>
                تلاش دوباره <RefreshCw size={15} />
              </button>
            }
          />
        </section>
      ) : (
        <div className="admin-service-grid">
          {services.map((service) => {
            const draft = drafts[service.id] ?? toDraft(service)
            const patch = buildServicePatch(service, draft)
            const pending = updateService.isPending && updateService.variables?.id === service.id
            return (
              <article className={`portal-card admin-service-card ${!draft.active ? 'disabled' : ''}`} key={service.id}>
                <div className="admin-service-top">
                  <span className="portal-order-icon">
                    <BriefcaseBusiness size={18} />
                  </span>
                  <label className="admin-switch">
                    <input
                      type="checkbox"
                      checked={draft.active}
                      onChange={(event) => updateDraft(service, { active: event.target.checked })}
                    />
                    <span />
                  </label>
                </div>
                <input
                  className="admin-edit-meta"
                  value={draft.category}
                  onChange={(event) => updateDraft(service, { category: event.target.value })}
                  aria-label={`دسته‌بندی ${service.label}`}
                  placeholder="دسته‌بندی"
                />
                <input
                  className="admin-edit-title"
                  value={draft.label}
                  onChange={(event) => updateDraft(service, { label: event.target.value })}
                  aria-label={`عنوان ${service.label}`}
                />
                <input
                  className="admin-edit-meta"
                  value={draft.shortLabel}
                  onChange={(event) => updateDraft(service, { shortLabel: event.target.value })}
                  aria-label={`عنوان کوتاه ${service.label}`}
                  placeholder="عنوان کوتاه"
                />
                <textarea
                  value={draft.description}
                  onChange={(event) => updateDraft(service, { description: event.target.value })}
                  aria-label={`توضیح ${service.label}`}
                  rows={2}
                />
                <label className="admin-field-inline">
                  <span>نوع تعرفه</span>
                  <select
                    value={draft.billing}
                    onChange={(event) =>
                      updateDraft(service, { billing: event.target.value as ServiceDraft['billing'] })
                    }
                  >
                    <option value="project">پروژه‌ای</option>
                    <option value="monthly">ماهانه</option>
                  </select>
                </label>
                <div className="admin-service-foot">
                  <span>{draft.billing === 'monthly' ? 'تعرفه پایه ماهانه' : 'تعرفه پایه پروژه'}</span>
                  <strong>{savedId === service.id && !patch ? 'ذخیره شد' : draft.active ? 'فعال' : 'غیرفعال'}</strong>
                </div>
                <button
                  type="button"
                  className="button button-primary admin-save-button"
                  disabled={!patch || pending}
                  onClick={() => void save(service)}
                >
                  <Save size={15} /> {pending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                </button>
              </article>
            )
          })}
        </div>
      )}
      <div className="admin-note">
        <ShieldCheck size={17} />
        <span>
          تغییرات پس از ذخیره در پایگاه‌داده اعمال می‌شوند و بلافاصله در ویزارد برآورد، ثبت سفارش و صفحات عمومی سایت
          بازتاب پیدا می‌کنند. شناسه خدمات ثابت است و خدمت جدیدی از این بخش ساخته نمی‌شود.
        </span>
      </div>
    </>
  )
}
