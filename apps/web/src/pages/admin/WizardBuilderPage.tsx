import { useState, type FormEvent } from 'react'
import { Plus, Sparkles } from 'lucide-react'
import { saveAdminQuestions, type AdminQuestion, type AdminService } from '../../data/adminStore'
import { DEFAULT_QUESTIONS, isServiceId, type ServiceId } from '../../data/pricing'
import { PageHeading } from './AdminUi'

const defaultQuestionIds = new Set(DEFAULT_QUESTIONS.map((question) => question.id))

function parsePriceImpact(value: string): number | undefined {
  const amount = Number(value)
  return Number.isFinite(amount) && amount > 0 ? amount : undefined
}

export default function WizardBuilderPage({
  questions,
  setQuestions,
  services,
}: {
  questions: AdminQuestion[]
  setQuestions: (value: AdminQuestion[]) => void
  services: AdminService[]
}) {
  const [label, setLabel] = useState('')
  const [serviceId, setServiceId] = useState<ServiceId>(
    () => services.find((service) => service.active)?.id ?? services[0]?.id ?? 'web-design',
  )
  const [type, setType] = useState<AdminQuestion['type']>('text')
  const [optionsText, setOptionsText] = useState('')
  const [priceImpact, setPriceImpact] = useState('')

  const persist = (next: AdminQuestion[]) => {
    setQuestions(next)
    saveAdminQuestions(next)
  }

  const addQuestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!label.trim()) return
    const options =
      type === 'select'
        ? optionsText
            .split(/[،,]/)
            .map((item) => item.trim())
            .filter(Boolean)
        : []
    if (type === 'select' && !options.length) return
    const item: AdminQuestion = {
      id: `custom-${Date.now()}`,
      serviceId,
      label: label.trim(),
      type,
      options,
      defaultValue: type === 'number' ? 0 : undefined,
      priceImpact: type === 'number' ? parsePriceImpact(priceImpact) : undefined,
      required: false,
      active: true,
    }
    persist([...questions, item])
    setLabel('')
    setOptionsText('')
    setPriceImpact('')
  }

  const updateQuestion = (id: string, patch: Partial<AdminQuestion>) => {
    persist(questions.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }
  const toggle = (id: string, active: boolean) => updateQuestion(id, { active })
  const grouped = services
    .map((service) => ({ service, items: questions.filter((question) => question.serviceId === service.id) }))
    .filter((group) => group.items.length)

  return (
    <>
      <PageHeading
        eyebrow="WIZARD BUILDER"
        title="فرم‌ساز ویزارد سفارش"
        description="پرسش‌های نیازسنجی را بر اساس خدمت دسته‌بندی کنید، عنوان پرسش‌ها را ویرایش کنید و پرسش‌های سفارشی بسازید."
      />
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
              value={serviceId}
              onChange={(event) => {
                if (isServiceId(event.target.value)) setServiceId(event.target.value)
              }}
            >
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            نوع پاسخ
            <select value={type} onChange={(event) => setType(event.target.value as AdminQuestion['type'])}>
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
          <button className="button button-primary" type="submit">
            <Plus size={15} /> افزودن پرسش
          </button>
        </form>
      </section>
      {grouped.map(({ service, items }) => (
        <section className="portal-card admin-card" key={service.id}>
          <div className="portal-card-heading">
            <div>
              <h3>{service.label}</h3>
              <p>{items.length.toLocaleString('fa-IR')} پرسش تعریف‌شده</p>
            </div>
            <Sparkles size={18} />
          </div>
          <div className="admin-question-list">
            {items.map((question) => {
              const isCustom = !defaultQuestionIds.has(question.id)
              return (
                <div className="admin-question-row" key={question.id}>
                  <div className="admin-question-main">
                    <input
                      className="admin-question-label"
                      value={question.label}
                      onChange={(event) => updateQuestion(question.id, { label: event.target.value })}
                      aria-label={`عنوان پرسش ${question.id}`}
                    />
                    <small>
                      {question.type === 'select'
                        ? 'پاسخ انتخابی'
                        : question.type === 'number'
                          ? 'پاسخ عددی'
                          : 'پاسخ متنی'}{' '}
                      {question.required ? ' · اجباری' : ' · اختیاری'}
                      {isCustom ? ' · سفارشی' : ' · پیش‌فرض'}
                    </small>
                  </div>
                  {isCustom && question.type === 'number' && (
                    <label className="admin-question-impact">
                      اثر قیمت هر واحد (تومان)
                      <input
                        type="number"
                        min="0"
                        step="100000"
                        value={question.priceImpact ?? 0}
                        onChange={(event) =>
                          updateQuestion(question.id, { priceImpact: parsePriceImpact(event.target.value) })
                        }
                      />
                    </label>
                  )}
                  <label className="admin-switch">
                    <input
                      type="checkbox"
                      checked={question.active}
                      onChange={(event) => toggle(question.id, event.target.checked)}
                    />
                    <span />
                  </label>
                </div>
              )
            })}
          </div>
        </section>
      ))}
      <div className="admin-note">
        <Sparkles size={17} />
        <span>
          پرسش‌های پیش‌فرض و سفارشی فعال، همراه با عنوان‌های ویرایش‌شده در ویزارد برآورد نمایش داده می‌شوند. پرسش‌های
          عددیِ سفارشی با «اثر قیمت» مشخص‌شده به مبلغ برآورد اضافه می‌شوند و پاسخ همه پرسش‌های فعال در برآورد ذخیره‌شده و
          سفارش ثبت می‌شود.
        </span>
      </div>
    </>
  )
}
