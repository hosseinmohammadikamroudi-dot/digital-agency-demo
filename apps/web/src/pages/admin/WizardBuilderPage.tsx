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
  optionsText: string
  optionImpacts: Record<string, string>
  active: boolean
  required: boolean
  priceImpact: string
}

function toDraft(question: Question): QuestionDraft {
  return {
    label: question.label,
    optionsText: question.options.join('، '),
    optionImpacts: Object.fromEntries(
      question.options.map((option) => [
        option,
        question.optionImpacts[option] === undefined ? '' : String(question.optionImpacts[option]),
      ]),
    ),
    active: question.active,
    required: question.required,
    priceImpact: question.priceImpact === null ? '' : String(question.priceImpact),
  }
}

function parseOptions(value: string): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const item of value.split(/[،,\n]/)) {
    const option = item.trim()
    if (!option || seen.has(option)) continue
    seen.add(option)
    result.push(option)
  }
  return result
}

function parsePriceImpact(value: string): number | null | 'invalid' {
  const trimmed = value.trim()
  if (!trimmed) return null
  const amount = Number(trimmed)
  if (!Number.isFinite(amount) || amount < 0) return 'invalid'
  return Math.round(amount)
}

function parseOptionImpacts(
  options: readonly string[],
  raw: Record<string, string>,
): Record<string, number> | 'invalid' {
  const result: Record<string, number> = {}
  for (const option of options) {
    const trimmed = (raw[option] ?? '').trim()
    if (!trimmed) continue
    const amount = Number(trimmed)
    if (!Number.isFinite(amount)) return 'invalid'
    const rounded = Math.round(amount)
    if (rounded !== 0) result[option] = rounded
  }
  return result
}

function sameNumberRecord(a: Record<string, number>, b: Record<string, number>): boolean {
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  return keysA.every((key) => a[key] === b[key])
}

type NormalizedQuestionDraft =
  | { ok: true; options: string[]; optionImpacts: Record<string, number>; priceImpact: number | null }
  | { ok: false; error: string }

function normalizeDraft(question: Question, draft: QuestionDraft): NormalizedQuestionDraft {
  const options = question.type === 'select' ? parseOptions(draft.optionsText) : question.options
  if (question.type === 'select' && options.length === 0) {
    return { ok: false, error: 'برای پرسش انتخابی حداقل یک گزینه وارد کنید.' }
  }
  if (question.type === 'select') {
    const optionImpacts = parseOptionImpacts(options, draft.optionImpacts)
    if (optionImpacts === 'invalid') {
      return { ok: false, error: 'اثر قیمت گزینه‌ها باید عددی معتبر به تومان باشد.' }
    }
    return { ok: true, options, optionImpacts, priceImpact: question.priceImpact }
  }
  if (question.type === 'number') {
    const priceImpact = parsePriceImpact(draft.priceImpact)
    if (priceImpact === 'invalid') {
      return { ok: false, error: 'اثر قیمت باید یک عدد صحیح و غیرمنفی به تومان باشد.' }
    }
    return { ok: true, options, optionImpacts: {}, priceImpact }
  }
  return { ok: true, options, optionImpacts: {}, priceImpact: question.priceImpact }
}

function buildPatch(
  question: Question,
  draft: QuestionDraft,
  normalized: NormalizedQuestionDraft,
): QuestionUpdateInput | null {
  if (!normalized.ok) return null
  const patch: QuestionUpdateInput = {}
  const label = draft.label.trim()
  if (label !== question.label) patch.label = label
  if (draft.active !== question.active) patch.active = draft.active
  if (draft.required !== question.required) patch.required = draft.required
  if (question.type === 'select') {
    if (normalized.options.join('\n') !== question.options.join('\n')) patch.options = normalized.options
    if (!sameNumberRecord(normalized.optionImpacts, question.optionImpacts)) {
      patch.optionImpacts = normalized.optionImpacts
    }
  }
  if (question.type === 'number' && normalized.priceImpact !== question.priceImpact) {
    patch.priceImpact = normalized.priceImpact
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
  const [createOptionImpacts, setCreateOptionImpacts] = useState<Record<string, string>>({})
  const [priceImpact, setPriceImpact] = useState('')

  const services = useMemo(() => catalogQuery.data?.services ?? [], [catalogQuery.data])
  const questions = useMemo(() => catalogQuery.data?.questions ?? [], [catalogQuery.data])
  const effectiveServiceId = services.some((service) => service.id === serviceId)
    ? serviceId
    : ((services.find((service) => service.active) ?? services[0])?.id ?? serviceId)
  const createOptions = type === 'select' ? parseOptions(optionsText) : []

  const updateDraft = (question: Question, patch: Partial<QuestionDraft>) => {
    setSavedId(null)
    setError(null)
    setDrafts((current) => ({
      ...current,
      [question.id]: { ...(current[question.id] ?? toDraft(question)), ...patch },
    }))
  }

  const updateOptionImpact = (question: Question, option: string, value: string) => {
    const base = drafts[question.id] ?? toDraft(question)
    updateDraft(question, { optionImpacts: { ...base.optionImpacts, [option]: value } })
  }

  const saveQuestion = async (question: Question) => {
    const draft = drafts[question.id] ?? toDraft(question)
    if (!draft.label.trim()) {
      setError('متن پرسش نمی‌تواند خالی باشد.')
      return
    }
    const normalized = normalizeDraft(question, draft)
    if (!normalized.ok) {
      setError(normalized.error)
      return
    }
    const patch = buildPatch(question, draft, normalized)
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
    if (type === 'select' && createOptions.length === 0) {
      setError('برای پرسش انتخابی حداقل یک گزینه وارد کنید.')
      return
    }
    const impact = type === 'number' ? parsePriceImpact(priceImpact) : null
    if (impact === 'invalid') {
      setError('اثر قیمت باید یک عدد صحیح و غیرمنفی به تومان باشد.')
      return
    }
    const optionImpacts = type === 'select' ? parseOptionImpacts(createOptions, createOptionImpacts) : {}
    if (optionImpacts === 'invalid') {
      setError('اثر قیمت گزینه‌ها باید عددی معتبر به تومان باشد.')
      return
    }
    const input: QuestionCreateInput = {
      serviceId: effectiveServiceId,
      label: label.trim(),
      type,
      options: createOptions,
      optionImpacts: type === 'select' ? optionImpacts : {},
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
      setCreateOptionImpacts({})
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
              {type === 'select' && createOptions.length > 0 && (
                <div className="admin-option-impacts admin-create-option-impacts">
                  <span>اثر قیمت هر گزینه (تومان، اختیاری؛ می‌تواند منفی باشد)</span>
                  {createOptions.map((option) => (
                    <label key={option}>
                      <span>{option}</span>
                      <input
                        type="number"
                        step="100000"
                        dir="ltr"
                        value={createOptionImpacts[option] ?? ''}
                        onChange={(event) =>
                          setCreateOptionImpacts((current) => ({ ...current, [option]: event.target.value }))
                        }
                        placeholder="0"
                      />
                    </label>
                  ))}
                </div>
              )}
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
                    const normalized = normalizeDraft(question, draft)
                    const patch = buildPatch(question, draft, normalized)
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
                            {question.type === 'select' && !draft.optionsText.trim() ? ' · بدون گزینه' : ''}
                          </small>
                          {question.type === 'select' && (
                            <>
                              <input
                                className="admin-question-options-input"
                                value={draft.optionsText}
                                onChange={(event) => updateDraft(question, { optionsText: event.target.value })}
                                aria-label={`گزینه‌های پرسش ${question.label}`}
                                placeholder="گزینه‌ها را با ویرگول جدا کنید"
                              />
                              <div className="admin-option-impacts">
                                <span>اثر قیمت هر گزینه (تومان)</span>
                                {normalized.ok &&
                                  normalized.options.map((option) => (
                                    <label key={option}>
                                      <span>{option}</span>
                                      <input
                                        type="number"
                                        step="100000"
                                        dir="ltr"
                                        value={draft.optionImpacts[option] ?? ''}
                                        onChange={(event) => updateOptionImpact(question, option, event.target.value)}
                                        aria-label={`اثر قیمت گزینه ${option} برای ${question.label}`}
                                        placeholder="0"
                                      />
                                    </label>
                                  ))}
                              </div>
                            </>
                          )}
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
          پرسش‌های پیش‌فرض قابل حذف نیستند و برای کنار گذاشتن آن‌ها می‌توانید غیرفعالشان کنید. پرسش‌های عددی با «اثر
          قیمت هر واحد» و پرسش‌های انتخابی با «اثر قیمت گزینه‌ها» به مبلغ برآورد اضافه می‌شوند.
        </span>
      </div>
    </>
  )
}
