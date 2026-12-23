import { useMemo, useState, type FormEvent } from 'react'
import { Plus, RefreshCw, Save, ShieldCheck, Trash2 } from 'lucide-react'
import { LEGACY_SERVICE_IDS, type Service, type ServiceCreateInput, type ServiceUpdateInput } from '@agency/shared'
import { SERVICE_ICON_OPTIONS, resolveServiceIcon } from '../../data/siteContent'
import { useAdminCatalog, useCreateService, useDeleteService, useUpdateService } from '../../hooks/useAdmin'
import { toApiError } from '../../lib/api/client'
import { EmptyPanel, PageHeading } from './AdminUi'

type ServiceDraft = {
  label: string
  shortLabel: string
  category: string
  description: string
  tagline: string
  longDescription: string
  featuresText: string
  icon: string
  seoTitle: string
  seoDescription: string
  seoKeywordsText: string
  billing: Service['billing']
  pricingMode: Service['pricingMode']
  active: boolean
}

function parseLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

function parseKeywords(value: string): string[] {
  return value
    .split(/[،,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function toDraft(service: Service): ServiceDraft {
  return {
    label: service.label,
    shortLabel: service.shortLabel,
    category: service.category,
    description: service.description,
    tagline: service.tagline,
    longDescription: service.longDescription,
    featuresText: service.features.join('\n'),
    icon: service.icon || 'briefcase',
    seoTitle: service.seoTitle,
    seoDescription: service.seoDescription,
    seoKeywordsText: service.seoKeywords.join('، '),
    billing: service.billing,
    pricingMode: service.pricingMode,
    active: service.active,
  }
}

function buildServicePatch(service: Service, draft: ServiceDraft): ServiceUpdateInput | null {
  const patch: ServiceUpdateInput = {}
  if (draft.label.trim() !== service.label) patch.label = draft.label.trim()
  if (draft.shortLabel.trim() !== service.shortLabel) patch.shortLabel = draft.shortLabel.trim()
  if (draft.category.trim() !== service.category) patch.category = draft.category.trim()
  if (draft.description.trim() !== service.description) patch.description = draft.description.trim()
  if (draft.tagline.trim() !== service.tagline) patch.tagline = draft.tagline.trim()
  if (draft.longDescription.trim() !== service.longDescription) patch.longDescription = draft.longDescription.trim()
  const features = parseLines(draft.featuresText)
  if (features.join('\n') !== service.features.join('\n')) patch.features = features
  if (draft.icon.trim() !== service.icon) patch.icon = draft.icon.trim()
  if (draft.seoTitle.trim() !== service.seoTitle) patch.seoTitle = draft.seoTitle.trim()
  if (draft.seoDescription.trim() !== service.seoDescription) patch.seoDescription = draft.seoDescription.trim()
  const keywords = parseKeywords(draft.seoKeywordsText)
  if (keywords.join('\n') !== service.seoKeywords.join('\n')) patch.seoKeywords = keywords
  if (draft.billing !== service.billing) patch.billing = draft.billing
  if (draft.pricingMode !== service.pricingMode) patch.pricingMode = draft.pricingMode
  if (draft.active !== service.active) patch.active = draft.active
  return Object.keys(patch).length ? patch : null
}

function isLegacyService(id: string): boolean {
  return (LEGACY_SERVICE_IDS as readonly string[]).includes(id)
}

const EMPTY_CREATE_FORM = {
  id: '',
  label: '',
  shortLabel: '',
  category: '',
  description: '',
  tagline: '',
  longDescription: '',
  featuresText: '',
  icon: 'briefcase',
  seoTitle: '',
  seoDescription: '',
  seoKeywordsText: '',
  basePrice: '',
  billing: 'project' as Service['billing'],
  pricingMode: 'generic' as Service['pricingMode'],
  active: true,
}

export default function ServicesPage() {
  const catalogQuery = useAdminCatalog()
  const createService = useCreateService()
  const updateService = useUpdateService()
  const deleteService = useDeleteService()
  const [drafts, setDrafts] = useState<Record<string, ServiceDraft>>({})
  const [savedId, setSavedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState(EMPTY_CREATE_FORM)
  const [createdLabel, setCreatedLabel] = useState<string | null>(null)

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

  const remove = async (service: Service) => {
    if (!window.confirm(`خدمت «${service.label}» حذف شود؟ این عمل قابل بازگشت نیست.`)) return
    setError(null)
    setSavedId(null)
    try {
      await deleteService.mutateAsync(service.id)
      setDrafts((current) => {
        const next = { ...current }
        delete next[service.id]
        return next
      })
    } catch (deleteError) {
      setError(toApiError(deleteError).message)
    }
  }

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setCreatedLabel(null)
    if (!form.label.trim() || !form.shortLabel.trim() || !form.category.trim()) {
      setError('عنوان، عنوان کوتاه و دسته‌بندی خدمت الزامی است.')
      return
    }
    const basePrice = Number(form.basePrice)
    if (!Number.isFinite(basePrice) || basePrice < 0 || !Number.isInteger(basePrice)) {
      setError('قیمت پایه باید یک عدد صحیح و غیرمنفی به تومان باشد.')
      return
    }
    const id = form.id.trim()
    if (id && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
      setError('شناسه باید فقط شامل حروف کوچک انگلیسی، عدد و خط تیره باشد (مثلاً app-development).')
      return
    }
    const input: ServiceCreateInput = {
      ...(id ? { id } : {}),
      label: form.label.trim(),
      shortLabel: form.shortLabel.trim(),
      category: form.category.trim(),
      description: form.description.trim(),
      tagline: form.tagline.trim(),
      longDescription: form.longDescription.trim(),
      features: parseLines(form.featuresText),
      icon: form.icon,
      seoTitle: form.seoTitle.trim(),
      seoDescription: form.seoDescription.trim(),
      seoKeywords: parseKeywords(form.seoKeywordsText),
      basePrice,
      billing: form.billing,
      pricingMode: form.pricingMode,
      active: form.active,
    }
    try {
      const { service } = await createService.mutateAsync(input)
      setDrafts((current) => ({ ...current, [service.id]: toDraft(service) }))
      setCreatedLabel(service.label)
      setForm(EMPTY_CREATE_FORM)
    } catch (createError) {
      setError(toApiError(createError).message)
    }
  }

  const renderIconOptions = () => (
    <>
      {SERVICE_ICON_OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </>
  )

  return (
    <>
      <PageHeading
        eyebrow="SERVICE CATALOG"
        title="مدیریت خدمات"
        description="خدمات جدید بسازید، محتوای عمومی و سئوی خدمات را ویرایش کنید و وضعیت ارائه آن‌ها را کنترل کنید. خدمات پیش‌فرض قابل حذف نیستند."
      />
      {error && (
        <div className="portal-error-banner" role="alert">
          <span>{error}</span>
        </div>
      )}
      {createdLabel && (
        <div className="portal-success-banner" role="status">
          <span>خدمت «{createdLabel}» با شناسه یکتا ایجاد شد و در ویزارد و صفحات عمومی قابل استفاده است.</span>
        </div>
      )}
      <details className="portal-card admin-card admin-create-panel">
        <summary>
          <Plus size={17} />
          <span>
            <strong>افزودن خدمت جدید</strong>
            <small>شناسه، عنوان، دسته‌بندی، قیمت پایه و محتوای نمایشی خدمت را تعیین کنید.</small>
          </span>
        </summary>
        <form className="admin-editor-form admin-create-form" onSubmit={create}>
          <div className="admin-form-grid">
            <label>
              شناسه خدمت (اختیاری)
              <input
                dir="ltr"
                value={form.id}
                onChange={(event) => setForm((current) => ({ ...current, id: event.target.value }))}
                placeholder="app-development"
              />
            </label>
            <label>
              عنوان خدمت
              <input
                value={form.label}
                onChange={(event) => setForm((current) => ({ ...current, label: event.target.value }))}
                placeholder="توسعه اپلیکیشن موبایل"
                required
              />
            </label>
            <label>
              عنوان کوتاه
              <input
                value={form.shortLabel}
                onChange={(event) => setForm((current) => ({ ...current, shortLabel: event.target.value }))}
                placeholder="اپلیکیشن موبایل"
                required
              />
            </label>
            <label>
              دسته‌بندی
              <input
                value={form.category}
                onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
                placeholder="طراحی و توسعه"
                required
              />
            </label>
            <label>
              قیمت پایه (تومان)
              <input
                type="number"
                min="0"
                step="100000"
                dir="ltr"
                value={form.basePrice}
                onChange={(event) => setForm((current) => ({ ...current, basePrice: event.target.value }))}
                required
              />
            </label>
            <label>
              نوع تعرفه
              <select
                value={form.billing}
                onChange={(event) =>
                  setForm((current) => ({ ...current, billing: event.target.value as Service['billing'] }))
                }
              >
                <option value="project">پروژه‌ای</option>
                <option value="monthly">ماهانه</option>
              </select>
            </label>
            <label>
              حالت محاسبه
              <select
                value={form.pricingMode}
                onChange={(event) =>
                  setForm((current) => ({ ...current, pricingMode: event.target.value as Service['pricingMode'] }))
                }
              >
                <option value="generic">عمومی (پایه + پرسش‌های قیمتی)</option>
                <option value="legacy">فرمول قدیمی (فقط خدمات پیش‌فرض)</option>
              </select>
            </label>
            <label>
              آیکون
              <select
                value={form.icon}
                onChange={(event) => setForm((current) => ({ ...current, icon: event.target.value }))}
              >
                {renderIconOptions()}
              </select>
            </label>
          </div>
          <label className="admin-form-field">
            توضیح کوتاه (نمایش در کارت خدمت)
            <textarea
              rows={2}
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            />
          </label>
          <label className="admin-form-field">
            شعار / برچسب خدمت
            <input
              value={form.tagline}
              onChange={(event) => setForm((current) => ({ ...current, tagline: event.target.value }))}
              placeholder="اپلیکیشن‌هایی که تجربه کاربر را ساده می‌کنند"
            />
          </label>
          <label className="admin-form-field">
            توضیح کامل صفحه خدمت
            <textarea
              rows={3}
              value={form.longDescription}
              onChange={(event) => setForm((current) => ({ ...current, longDescription: event.target.value }))}
            />
          </label>
          <div className="admin-form-grid">
            <label>
              مزیت‌ها / خروجی‌ها (هر خط یک مورد)
              <textarea
                rows={4}
                value={form.featuresText}
                onChange={(event) => setForm((current) => ({ ...current, featuresText: event.target.value }))}
              />
            </label>
            <label>
              کلیدواژه‌های سئو (با ویرگول جدا کنید)
              <textarea
                rows={4}
                value={form.seoKeywordsText}
                onChange={(event) => setForm((current) => ({ ...current, seoKeywordsText: event.target.value }))}
              />
            </label>
            <label>
              عنوان سئو
              <input
                value={form.seoTitle}
                onChange={(event) => setForm((current) => ({ ...current, seoTitle: event.target.value }))}
              />
            </label>
            <label>
              توضیح سئو
              <textarea
                rows={2}
                value={form.seoDescription}
                onChange={(event) => setForm((current) => ({ ...current, seoDescription: event.target.value }))}
              />
            </label>
          </div>
          <div className="admin-editor-actions">
            <label className="admin-inline-check">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
              />
              فعال در کاتالوگ
            </label>
            <button
              className="button button-primary admin-save-button"
              type="submit"
              disabled={createService.isPending}
            >
              <Plus size={15} /> {createService.isPending ? 'در حال ایجاد...' : 'ایجاد خدمت'}
            </button>
          </div>
        </form>
      </details>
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
            const deleting = deleteService.isPending && deleteService.variables === service.id
            const Icon = resolveServiceIcon(draft.icon)
            const legacy = isLegacyService(service.id)
            return (
              <article className={`portal-card admin-service-card ${!draft.active ? 'disabled' : ''}`} key={service.id}>
                <div className="admin-service-top">
                  <span className="portal-order-icon">
                    <Icon size={18} />
                  </span>
                  <div className="admin-service-top-meta">
                    <code dir="ltr">{service.id}</code>
                    <label className="admin-switch">
                      <input
                        type="checkbox"
                        checked={draft.active}
                        onChange={(event) => updateDraft(service, { active: event.target.checked })}
                      />
                      <span />
                    </label>
                  </div>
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
                <input
                  className="admin-edit-meta"
                  value={draft.tagline}
                  onChange={(event) => updateDraft(service, { tagline: event.target.value })}
                  aria-label={`شعار ${service.label}`}
                  placeholder="شعار خدمت"
                />
                <textarea
                  value={draft.description}
                  onChange={(event) => updateDraft(service, { description: event.target.value })}
                  aria-label={`توضیح ${service.label}`}
                  placeholder="توضیح کوتاه"
                  rows={2}
                />
                <textarea
                  value={draft.longDescription}
                  onChange={(event) => updateDraft(service, { longDescription: event.target.value })}
                  aria-label={`توضیح کامل ${service.label}`}
                  placeholder="توضیح کامل صفحه خدمت"
                  rows={3}
                />
                <textarea
                  value={draft.featuresText}
                  onChange={(event) => updateDraft(service, { featuresText: event.target.value })}
                  aria-label={`مزیت‌های ${service.label}`}
                  placeholder="مزیت‌ها و خروجی‌ها (هر خط یک مورد)"
                  rows={3}
                />
                <div className="admin-form-grid admin-service-fields">
                  <label>
                    آیکون
                    <select
                      value={draft.icon || 'briefcase'}
                      onChange={(event) => updateDraft(service, { icon: event.target.value })}
                    >
                      {renderIconOptions()}
                    </select>
                  </label>
                  <label>
                    نوع تعرفه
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
                  <label>
                    حالت محاسبه
                    <select
                      value={draft.pricingMode}
                      onChange={(event) =>
                        updateDraft(service, { pricingMode: event.target.value as ServiceDraft['pricingMode'] })
                      }
                    >
                      <option value="generic">عمومی</option>
                      <option value="legacy">فرمول قدیمی</option>
                    </select>
                  </label>
                </div>
                <input
                  className="admin-edit-meta"
                  value={draft.seoTitle}
                  onChange={(event) => updateDraft(service, { seoTitle: event.target.value })}
                  aria-label={`عنوان سئوی ${service.label}`}
                  placeholder="عنوان سئو"
                />
                <input
                  className="admin-edit-meta"
                  value={draft.seoKeywordsText}
                  onChange={(event) => updateDraft(service, { seoKeywordsText: event.target.value })}
                  aria-label={`کلیدواژه‌های سئوی ${service.label}`}
                  placeholder="کلیدواژه‌ها با ویرگول"
                />
                <div className="admin-service-foot">
                  <span>{draft.billing === 'monthly' ? 'تعرفه پایه ماهانه' : 'تعرفه پایه پروژه'}</span>
                  <strong>{savedId === service.id && !patch ? 'ذخیره شد' : draft.active ? 'فعال' : 'غیرفعال'}</strong>
                </div>
                <div className="admin-row-actions">
                  <button
                    type="button"
                    className="button button-primary admin-save-button"
                    disabled={!patch || pending}
                    onClick={() => void save(service)}
                  >
                    <Save size={15} /> {pending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                  </button>
                  {!legacy && (
                    <button
                      type="button"
                      className="button admin-row-delete"
                      disabled={deleting}
                      onClick={() => void remove(service)}
                      title="حذف خدمت سفارشی"
                    >
                      <Trash2 size={14} /> {deleting ? '...' : 'حذف'}
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
      <div className="admin-note">
        <ShieldCheck size={17} />
        <span>
          خدمات پیش‌فرض قابل حذف نیستند و خدمات استفاده‌شده در سفارش‌ها یا برآوردها به جای حذف باید غیرفعال شوند. حداقل
          یک خدمت باید فعال بماند. محتوای هر خدمت بلافاصله در ویزارد، صفحات عمومی و جست‌وجوی سریع بازتاب پیدا می‌کند.
        </span>
      </div>
    </>
  )
}
