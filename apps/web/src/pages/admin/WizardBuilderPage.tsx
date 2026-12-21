import { useMemo, useState, type FormEvent } from 'react'
import { Plus, RefreshCw, Save, Sparkles, Trash2 } from 'lucide-react'
import type { Question, QuestionCreateInput, QuestionUpdateInput, ServiceId } from '@agency/shared'
import { DEFAULT_QUESTIONS, isServiceId } from '../../data/pricing'
import { useAdminCatalog, useCreateQuestion, useDeleteQuestion, useUpdateQuestion } from '../../hooks/useAdmin'
import { toApiError } from '../../lib/api/client'
import { EmptyPanel, PageHeading } from './AdminUi'

const defaultQuestionIds = new Set(DEFAULT_QUESTIONS.map((question) => question.id))

type QuestionDraft = {
  label: string
  active: boolean
  required: boolean
  priceImpact: string
}

function toDraft(question: Question): QuestionDraft {
  return {
    label: question.label,
    active: question.active,
    required: question.required,
    priceImpact: question.priceImpact === null ? '' : String(question.priceImpact),
  }
}

function parsePriceImpact(value: string): number | null | 'invalid' {
  const trimmed = value.trim()
  if (!trimmed) return null
  const amount = Number(trimmed)
  if (!Number.isFinite(amount) || amount < 0) return 'invalid'
  return Math.round(amount)
}

function buildPatch(question: Question, draft: QuestionDraft): QuestionUpdateInput | null {
  const patch: QuestionUpdateInput = {}
  const label = draft.label.trim()
  if (label !== question.label) patch.label = label
  if (draft.active !== question.active) patch.active = draft.active
  if (draft.required !== question.required) patch.required = draft.required
  if (question.type === 'number') {
    const impact = parsePriceImpact(draft.priceImpact)
    if (impact === 'invalid') return null
    if (impact !== question.priceImpact) patch.priceImpact = impact
  }
  return Object.keys(patch).length ? patch : null
}

function questionTypeLabel(type: Question['type']): string {
  if (type === 'select') return 'پاسخ انتخابی'
  if (type === 'number') return 'پاسخ عددی'
  return 'پاسخ متنی'
}

export default function WizardBuilderPage() {
  const catalogQuery = useAdminCatalog()
  const createQuestion = useCreateQuestion()
  const updateQuestion = useUpdateQuestion()
  const deleteQuestion = useDeleteQuestion()

  const [drafts, setDrafts] = useState<Record<string, QuestionDraft>>({})
  const [savedId, setSavedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [label, setLabel] = useState('')
  const [serviceId, setServiceId] = useState<ServiceId>('web-design')
  const [type, setType] = useState<Question['type']>('text')
  const [optionsText, setOptionsText] = useState('')
  const [priceImpact, setPriceImpact] = useState('')

  const services = useMemo(() => catalogQuery.data?.services ?? [], [catalogQuery.data])
  const questions = useMemo(() => catalogQuery.data?.questions ?? [], [catalogQuery.data])
  const effectiveServiceId = services.some((service) => service.id === serviceId)
    ? serviceId
    : ((services.find((service) => service.active) ?? services[0])?.id ?? serviceId)

  const updateDraft = (question: Question, patch: Partial<QuestionDraft>) => {
    setSavedId(null)
    setError(null)
    setDrafts((current) => ({
      ...current,
      [question.id]: { ...(current[question.id] ?? toDraft(question)), ...patch },
    }))
  }

  const saveQuestion = async (question: Question) => {
    const draft = drafts[question.id] ?? toDraft(question)
    if (!draft.label.trim()) {
      setError('متن پرسش نمی‌تواند خالی باشد.')
      return
    }
    if (question.type === 'number' && parsePriceImpact(draft.priceImpact) === 'invalid') {
      setError('اثر قیمت باید یک عدد صحیح و غیرمنفی به تومان باشد.')
      return
    }
    const patch = buildPatch(question, draft)
    if (!patch) return
    setError(null)
    setSavedId(null)
    try {
      const { question: updated } = await updateQuestion.mutateAsync({ id: question.id, input: patch })
      setDrafts((current) => ({ ...current, [question.id]: toDraft(updated) }))
      setSavedId(question.id)
    } catch (saveError) {
      setError(toApiError(saveError).message)
    }
  }

  const removeQuestion = async (question: Question) => {
    if (!window.confirm(`پرسش «${question.label}» حذف شود؟ پاسخ‌های ثبت‌شده در سفارش‌های قبلی حفظ می‌شوند.`)) return
    setError(null)
    setSavedId(null)
    try {
      await deleteQuestion.mutateAsync(question.id)
      setDrafts((current) => {
        const next = { ...current }
        delete next[question.id]
        return next
      })
    } catch (deleteError) {
      setError(toApiError(deleteError).message)
    }
  }

  const addQuestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (!label.trim()) {
      setError('متن پرسش را وارد کنید.')
      return
    }
    const options =
      type === 'select'
        ? optionsText
            .split(/[،,]/)
            .map((item) => item.trim())
            .filter(Boolean)
        : []
    if (type === 'select' && options.length === 0) {
      setError('برای پرسش انتخابی حداقل یک گزینه وارد کنید.')
      return
    }
    const impact = type === 'number' ? parsePriceImpact(priceImpact) : null
    if (impact === 'invalid') {
      setError('اثر قیمت باید یک عدد صحیح و غیرمنفی به تومان باشد.')
      return
    }
    const input: QuestionCreateInput = {
      serviceId: effectiveServiceId,
      label: label.trim(),
      type,
      options,
      required: false,
      active: true,
      ...(type === 'number' && impact !== null ? { priceImpact: impact } : {}),
    }
    try {
      const created = await createQuestion.mutateAsync(input)
      setDrafts((current) => ({ ...current, [created.question.id]: toDraft(created.question) }))
      setSavedId(created.question.id)
      setLabel('')
      setOptionsText('')
      setPriceImpact('')
    } catch (createError) {
      setError(toApiError(createError).message)
    }
  }

  const grouped = services
    .map((service) => ({
      service,
      items: questions.filter((question) => question.serviceId === service.id),
    }))
    .filter((group) => group.items.length > 0)

  return (
    <>
      <PageHeading
        eyebrow="WIZARD BUILDER"
        title="فرم‌ساز ویزارد سفارش"
        description="پرسش‌های نیازسنجی را بر اساس خدمت مدیریت کنید؛ ویرایش‌ها پس از ذخیره در سرور در ویزارد برآورد و سفارش‌های بعدی اعمال می‌شوند."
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
            در حال دریافت پرسش‌های ویزارد...
          </div>
        </section>
      ) : catalogQuery.isError ? (
        <section className="portal-card admin-card">
          <EmptyPanel
            title="دریافت پرسش‌های ویزارد ناموفق بود"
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
                <h3>افزودن پرسش جدید</h3>
                <p>پرسش جدید به فرم نیازسنجی خدمت انتخاب‌شده اضافه می‌شود و پاسخ آن در برآورد و سفارش ثبت می‌شود.</p>
              </div>
              <Plus size={18} />
            </div>
            <form className="admin-add-question" onSubmit={addQuestion}>
              <label>
                متن پرسش
                <input
                  value={label}
                  onChange={(event) => setLabel(event.target.value)}
                  placeholder="مثلاً بازار هدف شما کدام است؟"
                  required
                />
              </label>
              <label>
                خدمت
                <select
                  value={effectiveServiceId}
                  onChange={(event) => {
                    if (isServiceId(event.target.value)) setServiceId(event.target.value)
                  }}
                >
                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.label}
                      {service.active ? '' : ' (غیرفعال)'}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                نوع پاسخ
                <select value={type} onChange={(event) => setType(event.target.value as Question['type'])}>
                  <option value="text">متن کوتاه</option>
                  <option value="number">عدد</option>
                  <option value="select">انتخابی</option>
                </select>
              </label>
              {type === 'select' && (
                <label>
                  گزینه‌ها با ویرگول فارسی
                  <input
                    value={optionsText}
                    onChange={(event) => setOptionsText(event.target.value)}
                    placeholder="بله، خیر، مطمئن نیستم"
                    required
                  />
                </label>
              )}
              {type === 'number' && (
                <label>
                  اثر قیمت هر واحد (تومان) — اختیاری
                  <input
                    type="number"
                    min="0"
                    step="100000"
                    value={priceImpact}
                    onChange={(event) => setPriceImpact(event.target.value)}
                    placeholder="مثلاً ۱۵۰۰۰۰۰"
                  />
                </label>
              )}
              <button className="button button-primary" type="submit" disabled={createQuestion.isPending}>
                <Plus size={15} /> {createQuestion.isPending ? 'در حال افزودن...' : 'افزودن پرسش'}
              </button>
            </form>
          </section>
          {grouped.length === 0 ? (
            <section className="portal-card admin-card">
              <EmptyPanel title="پرسشی ثبت نشده است" description="برای شروع یک پرسش جدید به فرم بالا اضافه کنید." />
            </section>
          ) : (
            grouped.map(({ service, items }) => (
              <section className="portal-card admin-card" key={service.id}>
                <div className="portal-card-heading">
                  <div>
                    <h3>
                      {service.label}
                      {service.active ? '' : ' (غیرفعال)'}
                    </h3>
                    <p>{items.length.toLocaleString('fa-IR')} پرسش تعریف‌شده</p>
                  </div>
                  <Sparkles size={18} />
                </div>
                <div className="admin-question-list">
                  {items.map((question) => {
                    const isCustom = !defaultQuestionIds.has(question.id)
                    const draft = drafts[question.id] ?? toDraft(question)
                    const patch = buildPatch(question, draft)
                    const pending = updateQuestion.isPending && updateQuestion.variables?.id === question.id
                    const deleting = deleteQuestion.isPending && deleteQuestion.variables === question.id
                    return (
                      <div className="admin-question-row" key={question.id}>
                        <div className="admin-question-main">
                          <input
                            className="admin-question-label"
                            value={draft.label}
                            onChange={(event) => updateDraft(question, { label: event.target.value })}
                            aria-label={`عنوان پرسش ${question.id}`}
                          />
                          <small>
                            {questionTypeLabel(question.type)}
                            {isCustom ? ' · سفارشی' : ' · پیش‌فرض'}
                            {question.type === 'select' && question.options.length > 0
                              ? ` · گزینه‌ها: ${question.options.join('، ')}`
                              : ''}
                          </small>
                        </div>
                        {question.type === 'number' && (
                          <label className="admin-question-impact">
                            اثر قیمت هر واحد (تومان)
                            <input
                              type="number"
                              min="0"
                              step="100000"
                              value={draft.priceImpact}
                              onChange={(event) => updateDraft(question, { priceImpact: event.target.value })}
                              aria-label={`اثر قیمت پرسش ${question.label}`}
                            />
                          </label>
                        )}
                        <label className="admin-inline-check">
                          <input
                            type="checkbox"
                            checked={draft.required}
                            onChange={(event) => updateDraft(question, { required: event.target.checked })}
                          />
                          اجباری
                        </label>
                        <label className="admin-switch" title="نمایش در ویزارد">
                          <input
                            type="checkbox"
                            checked={draft.active}
                            onChange={(event) => updateDraft(question, { active: event.target.checked })}
                          />
                          <span />
                        </label>
                        <div className="admin-question-actions">
                          <button
                            type="button"
                            className="button button-outline admin-save-button"
                            disabled={!patch || pending}
                            onClick={() => void saveQuestion(question)}
                          >
                            <Save size={14} />{' '}
                            {pending ? 'در حال ذخیره...' : savedId === question.id && !patch ? 'ذخیره شد' : 'ذخیره'}
                          </button>
                          {isCustom && (
                            <button
                              type="button"
                              className="button admin-row-delete"
                              disabled={deleting}
                              onClick={() => void removeQuestion(question)}
                              aria-label={`حذف پرسش ${question.label}`}
                              title="حذف پرسش سفارشی"
                            >
                              <Trash2 size={14} /> {deleting ? '...' : 'حذف'}
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            ))
          )}
        </>
      )}
      <div className="admin-note">
        <Sparkles size={17} />
        <span>
          پرسش‌های پیش‌فرض قابل حذف نیستند و برای کنار گذاشتن آن‌ها می‌توانید غیرفعالشان کنید. تغییرات هر ردیف با دکمه
          ذخیره به سرور اعمال می‌شود و پرسش‌های عددی با «اثر قیمت» مشخص‌شده به مبلغ برآورد اضافه می‌شوند.
        </span>
      </div>
    </>
  )
}
