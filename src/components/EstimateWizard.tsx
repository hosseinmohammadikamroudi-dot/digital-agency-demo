import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ClipboardCheck, FileText, Plus, Printer, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react'
import { createDemoOrder } from '../data/demoStore'
import { getAdminQuestions, getAdminServices } from '../data/adminStore'
import { services, plans } from '../data/siteContent'

type ServiceKey = 'web-design' | 'ui-ux' | 'seo' | 'content' | 'marketing' | 'support' | 'training'
type Answers = { [key: string]: string | number | boolean }
type Business = { name: string; industry: string; audience: string; goal: string; currentSite: string; notes: string }

const serviceQuestions: Record<ServiceKey, { key: string; label: string; type: 'select' | 'number'; options?: string[]; min?: number; max?: number }[]> = {
  'web-design': [
    { key: 'siteType', label: 'نوع وب‌سایت', type: 'select', options: ['شرکتی و معرفی', 'فروشگاهی', 'آموزشی', 'رزرو و نوبت‌دهی', 'سامانه اختصاصی'] },
    { key: 'pageCount', label: 'تعداد صفحات یا الگوهای اصلی', type: 'number', min: 3, max: 80 },
    { key: 'complexity', label: 'سطح امکانات', type: 'select', options: ['پایه', 'متوسط', 'پیشرفته'] },
    { key: 'roles', label: 'نقش‌های کاربری', type: 'select', options: ['فقط مدیر', 'مدیر و کاربر', 'چند نقش با دسترسی متفاوت'] },
  ],
  'ui-ux': [
    { key: 'designScope', label: 'دامنه طراحی', type: 'select', options: ['وب‌سایت', 'اپلیکیشن', 'داشبورد و پنل', 'محصول چندبخشی'] },
    { key: 'screenCount', label: 'تعداد صفحات یا صفحه‌الگوها', type: 'number', min: 2, max: 100 },
    { key: 'prototype', label: 'نمونه اولیه تعاملی', type: 'select', options: ['نیاز ندارم', 'نمونه اولیه ساده', 'پروتوتایپ کامل'] },
  ],
  seo: [
    { key: 'seoSize', label: 'اندازه وب‌سایت', type: 'select', options: ['کمتر از ۲۰ صفحه', '۲۰ تا ۱۰۰ صفحه', 'بیش از ۱۰۰ صفحه'] },
    { key: 'seoScope', label: 'دامنه رقابت', type: 'select', options: ['محلی', 'ملی', 'رقابت بالا یا چندمنطقه‌ای'] },
    { key: 'seoDuration', label: 'مدت همکاری اولیه', type: 'select', options: ['یک ماه', 'سه ماه', 'شش ماه'] },
  ],
  content: [
    { key: 'contentType', label: 'نوع محتوای اصلی', type: 'select', options: ['مقاله و محتوای آموزشی', 'صفحات خدمات و معرفی', 'توضیحات محصولات', 'ترکیبی'] },
    { key: 'contentCount', label: 'تعداد محتوا در ماه', type: 'number', min: 1, max: 80 },
    { key: 'contentResearch', label: 'تحقیق کلمات کلیدی و تقویم محتوا', type: 'select', options: ['خیر', 'بله'] },
  ],
  marketing: [
    { key: 'channels', label: 'کانال‌های موردنیاز', type: 'select', options: ['شبکه‌های اجتماعی', 'تبلیغات و کمپین', 'سئو و محتوا', 'ترکیبی'] },
    { key: 'marketingGoal', label: 'هدف اصلی', type: 'select', options: ['آگاهی از برند', 'دریافت سرنخ و درخواست', 'فروش و تبدیل', 'بازگشت مشتری'] },
    { key: 'marketingDuration', label: 'مدت برنامه‌ریزی', type: 'select', options: ['یک ماه', 'سه ماه', 'شش ماه'] },
  ],
  support: [
    { key: 'supportLevel', label: 'سطح پشتیبانی', type: 'select', options: ['پایه', 'استاندارد', 'ویژه'] },
    { key: 'supportDuration', label: 'مدت موردنیاز', type: 'select', options: ['یک ماه', 'سه ماه', 'شش ماه'] },
    { key: 'supportScope', label: 'حوزه پشتیبانی', type: 'select', options: ['فنی', 'محتوا', 'فنی و محتوا'] },
  ],
  training: [
    { key: 'trainingFormat', label: 'شیوه آموزش', type: 'select', options: ['جلسه آنلاین', 'جلسه حضوری با توافق', 'ویدئو و مستندات', 'ترکیبی'] },
    { key: 'trainingSessions', label: 'تعداد جلسات', type: 'number', min: 1, max: 30 },
    { key: 'trainingAudience', label: 'مخاطب آموزش', type: 'select', options: ['مدیر سایت', 'تیم محتوا', 'تیم فنی', 'چند گروه'] },
  ],
}

const baseRates: Record<ServiceKey, number> = { 'web-design': 18000000, 'ui-ux': 9000000, seo: 6500000, content: 1800000, marketing: 7500000, support: 2500000, training: 1200000 }
const serviceLabels: Record<ServiceKey, string> = { 'web-design': 'طراحی و توسعه سایت', 'ui-ux': 'طراحی UI/UX', seo: 'سئو', content: 'تولید محتوا', marketing: 'بازاریابی دیجیتال', support: 'پشتیبانی', training: 'آموزش' }
const extras = [
  { id: 'pwa', label: 'افزودن قابلیت PWA', price: 3500000, recurring: false },
  { id: 'advanced-security', label: 'بررسی امنیت و سخت‌سازی تکمیلی', price: 2800000, recurring: false },
  { id: 'analytics', label: 'راه‌اندازی تحلیل و رویدادهای تبدیل', price: 2200000, recurring: false },
  { id: 'priority', label: 'اولویت زمانی بالاتر', price: 0, recurring: false },
]
const money = (value: number) => new Intl.NumberFormat('fa-IR').format(value) + ' تومان'

export default function EstimateWizard() {
  const params = new URLSearchParams(window.location.search)
  const [step, setStep] = useState(0)
  const [adminServices] = useState(() => getAdminServices())
  const [adminQuestions] = useState(() => getAdminQuestions())
  const [selected, setSelected] = useState<ServiceKey[]>(() => {
    const fromQuery = params.get('service') as ServiceKey | null
    if (fromQuery && fromQuery in baseRates && adminServices.some((item) => item.id === fromQuery && item.active)) return [fromQuery]
    const firstActive = adminServices.find((item) => item.active && item.id in baseRates)?.id as ServiceKey | undefined
    return [firstActive || 'web-design']
  })
  const [answers, setAnswers] = useState<Record<string, Answers>>({})
  const [business, setBusiness] = useState<Business>({ name: '', industry: '', audience: '', goal: '', currentSite: '', notes: '' })
  const [selectedExtras, setSelectedExtras] = useState<string[]>([])
  const [budget, setBudget] = useState('flexible')
  const [urgency, setUrgency] = useState('normal')
  const [plan, setPlan] = useState(params.get('plan') || 'professional')
  const [saved, setSaved] = useState(false)

  const quote = useMemo(() => {
    const items = selected.map((id) => {
      let amount = adminServices.find((service) => service.id === id)?.basePrice ?? baseRates[id]
      const a = answers[id] || {}
      if (id === 'web-design') amount += Math.max(0, Number(a.pageCount || 5) - 5) * 650000 + (a.complexity === 'پیشرفته' ? 12000000 : a.complexity === 'متوسط' ? 5000000 : 0) + (a.roles === 'چند نقش با دسترسی متفاوت' ? 6500000 : 0)
      if (id === 'ui-ux') amount += Math.max(0, Number(a.screenCount || 5) - 5) * 420000 + (a.prototype === 'پروتوتایپ کامل' ? 3500000 : a.prototype === 'نمونه اولیه ساده' ? 1500000 : 0)
      if (id === 'seo') amount *= a.seoScope === 'رقابت بالا یا چندمنطقه‌ای' ? 1.8 : a.seoScope === 'ملی' ? 1.35 : 1
      if (id === 'content') amount *= Math.max(1, Number(a.contentCount || 4))
      if (id === 'marketing') amount *= a.channels === 'ترکیبی' ? 1.8 : 1.25
      if (id === 'support') amount *= a.supportLevel === 'ویژه' ? 2 : a.supportLevel === 'استاندارد' ? 1.4 : 1
      if (id === 'training') amount *= Math.max(1, Number(a.trainingSessions || 2))
      return { id, label: adminServices.find((service) => service.id === id)?.label || serviceLabels[id], amount: Math.round(amount) }
    })
    const extrasTotal = selectedExtras.reduce((sum, id) => sum + (extras.find((item) => item.id === id)?.price || 0), 0)
    const subtotal = items.reduce((sum, item) => sum + item.amount, 0) + extrasTotal
    const discount = selected.length >= 3 ? Math.round(subtotal * 0.07) : selected.length === 2 ? Math.round(subtotal * 0.03) : 0
    const total = subtotal - discount
    const monthly = selected.includes('seo') || selected.includes('support') || selected.includes('marketing')
      ? items.filter((item) => ['seo', 'support', 'marketing'].includes(item.id)).reduce((sum, item) => sum + item.amount, 0)
      : 0
    return { items, extrasTotal, subtotal, discount, total, monthly }
  }, [selected, answers, selectedExtras, adminServices])

  const toggleService = (id: ServiceKey) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  const updateAnswer = (id: ServiceKey, key: string, value: string | number) => setAnswers((current) => ({ ...current, [id]: { ...current[id], [key]: value } }))
  const updateBusiness = (key: keyof Business, value: string) => setBusiness((current) => ({ ...current, [key]: value }))
  const canContinue = step !== 0 || selected.length > 0

  const saveEstimate = () => {
    const record = { id: `EST-${Date.now().toString().slice(-7)}`, createdAt: new Date().toISOString(), selected, answers, business, selectedExtras, budget, urgency, plan, quote, status: 'پیش‌نویس نمایشی' }
    try {
      const existing = JSON.parse(localStorage.getItem('agency-demo-estimates') || '[]') as unknown[]
      localStorage.setItem('agency-demo-estimates', JSON.stringify([record, ...existing]))
      setSaved(true)
    } catch { setSaved(false) }
  }

  const submitDemoOrder = () => {
    const lineItems = [
      ...quote.items,
      ...selectedExtras.filter((id) => id !== 'priority').map((id) => {
        const extra = extras.find((item) => item.id === id)!
        return { id: extra.id, label: extra.label, amount: extra.price }
      }),
    ]
    if (quote.discount > 0) lineItems.push({ id: 'package-discount', label: 'تخفیف بسته چندخدمتی نمایشی', amount: -quote.discount })
    const order = createDemoOrder({
      business,
      services: selected.map((id) => adminServices.find((service) => service.id === id)?.label || serviceLabels[id]),
      lineItems,
      total: quote.total,
      monthly: quote.monthly,
      plan: plans.find((item) => item.slug === plan)?.name || 'حرفه‌ای',
      budget,
      urgency,
    })
    window.location.href = `/account/orders/${order.id}?created=1`
  }

  const visibleServices = services.filter((service) => adminServices.some((item) => item.id === service.slug && item.active))
  const steps = ['خدمات', 'کسب‌وکار', 'جزئیات', 'اولویت‌ها', 'پیشنهاد']
  return <section className="marketing-section estimate-wizard-section"><div className="container">
    <div className="wizard-heading"><div><span className="eyebrow"><i className="eyebrow-dot" />نیازسنجی تعاملی / PROJECT ESTIMATOR</span><h2>پیشنهاد اولیه متناسب با پروژه شما</h2><p>چند انتخاب کوتاه انجام دهید؛ برآورد زیر بر اساس تعرفه‌های نمونه این نسخه محاسبه می‌شود.</p></div><span className="wizard-demo-badge"><Sparkles size={14} /> محاسبه نمایشی</span></div>
    <div className="wizard-progress" aria-label="مراحل برآورد">{steps.map((label, index) => <div key={label} className={`wizard-progress-step ${step === index ? 'active' : ''} ${step > index ? 'done' : ''}`}><span>{step > index ? <Check size={14} /> : index + 1}</span><small>{label}</small></div>)}</div>
    <div className="wizard-layout"><div className="wizard-main">
      {step === 0 && <div className="wizard-panel"><span className="wizard-kicker">مرحله ۱ از ۵</span><h3>به چه خدماتی نیاز دارید؟</h3><p className="wizard-help">می‌توانید چند خدمت را هم‌زمان انتخاب کنید. اگر هنوز مطمئن نیستید، انتخاب‌های فعلی قابل تغییرند.</p><div className="wizard-service-grid">{visibleServices.map((service) => { const Icon = service.icon; const active = selected.includes(service.slug as ServiceKey); return <button type="button" key={service.slug} className={`wizard-service-option ${active ? 'selected' : ''}`} onClick={() => toggleService(service.slug as ServiceKey)} aria-pressed={active}><span className="wizard-service-icon"><Icon size={20} /></span><span><strong>{adminServices.find((item) => item.id === service.slug)?.label || service.shortTitle}</strong><small>{service.summary}</small></span><i>{active ? <Check size={16} /> : <Plus size={16} />}</i></button> })}</div><div className="wizard-plan-select"><label htmlFor="wizard-plan">پلن پیشنهادی</label><select id="wizard-plan" value={plan} onChange={(event) => setPlan(event.target.value)}>{plans.map((item) => <option value={item.slug} key={item.slug}>{item.name} — {item.bestFor}</option>)}</select></div></div>}
      {step === 1 && <div className="wizard-panel"><span className="wizard-kicker">مرحله ۲ از ۵</span><h3>کمی درباره کسب‌وکارتان بگویید.</h3><p className="wizard-help">این اطلاعات برای فهم زمینه پروژه است و به‌تنهایی قیمت را تغییر نمی‌دهد.</p><div className="wizard-form-grid"><label>نام کسب‌وکار یا پروژه<input value={business.name} onChange={(e) => updateBusiness('name', e.target.value)} placeholder="مثلاً فروشگاه آفتاب" /></label><label>حوزه فعالیت<input value={business.industry} onChange={(e) => updateBusiness('industry', e.target.value)} placeholder="مثلاً پوشاک، آموزش، خدمات" /></label><label>مخاطبان اصلی<input value={business.audience} onChange={(e) => updateBusiness('audience', e.target.value)} placeholder="مشتریان یا کاربران شما چه کسانی‌اند؟" /></label><label>وب‌سایت فعلی<input value={business.currentSite} onChange={(e) => updateBusiness('currentSite', e.target.value)} placeholder="نشانی سایت یا «هنوز ندارم»" /></label><label className="wide">هدف اصلی پروژه<textarea value={business.goal} onChange={(e) => updateBusiness('goal', e.target.value)} placeholder="می‌خواهید چه مسئله‌ای حل شود یا به چه نتیجه‌ای برسید؟" rows={3} /></label><label className="wide">توضیحات تکمیلی<textarea value={business.notes} onChange={(e) => updateBusiness('notes', e.target.value)} placeholder="رقبا، نمونه‌های مورد علاقه یا محدودیت‌ها..." rows={3} /></label></div></div>}
      {step === 2 && <div className="wizard-panel"><span className="wizard-kicker">مرحله ۳ از ۵</span><h3>جزئیات هر خدمت را مشخص کنید.</h3><p className="wizard-help">پرسش‌ها با توجه به خدمات انتخاب‌شده تغییر می‌کنند.</p>{selected.map((id) => {
        const builtIn = serviceQuestions[id].filter((question) => adminQuestions.find((item) => item.id === question.key)?.active !== false)
        const custom = adminQuestions.filter((question) => question.serviceId === id && question.active && !serviceQuestions[id].some((item) => item.key === question.id))
        return <div className="wizard-service-questions" key={id}><h4>{adminServices.find((service) => service.id === id)?.label || serviceLabels[id]}</h4><div className="wizard-form-grid">
          {builtIn.map((question) => {
            const configured = adminQuestions.find((item) => item.id === question.key)
            return <label key={question.key}>{configured?.label || question.label}{question.type === 'select' ? <select value={String(answers[id]?.[question.key] ?? question.options?.[0] ?? '')} onChange={(e) => updateAnswer(id, question.key, e.target.value)}>{question.options?.map((option) => <option key={option}>{option}</option>)}</select> : <input type="number" min={question.min} max={question.max} value={Number(answers[id]?.[question.key] ?? (id === 'web-design' ? 5 : id === 'ui-ux' ? 5 : id === 'content' ? 4 : 2))} onChange={(e) => updateAnswer(id, question.key, Math.min(question.max || 999, Math.max(question.min || 0, Number(e.target.value))))} />}</label>
          })}
          {custom.map((question) => <label key={question.id}>{question.label}{question.type === 'select' && question.options.length ? <select value={String(answers[id]?.[question.id] ?? question.options[0])} onChange={(event) => updateAnswer(id, question.id, event.target.value)}>{question.options.map((option) => <option key={option}>{option}</option>)}</select> : question.type === 'number' ? <input type="number" min={question.min ?? 0} max={question.max ?? 999} value={Number(answers[id]?.[question.id] ?? 0)} onChange={(event) => updateAnswer(id, question.id, Number(event.target.value))} /> : <input type="text" value={String(answers[id]?.[question.id] ?? '')} onChange={(event) => updateAnswer(id, question.id, event.target.value)} />}</label>)}
        </div></div>
      })}</div>}
      {step === 3 && <div className="wizard-panel"><span className="wizard-kicker">مرحله ۴ از ۵</span><h3>امکانات تکمیلی و اولویت‌ها</h3><p className="wizard-help">امکانات انتخابی به برآورد اضافه می‌شوند. برخی خدمات، مانند سئو و پشتیبانی، ماهیت دوره‌ای دارند.</p><div className="wizard-extra-list">{extras.map((item) => <label className="wizard-extra-option" key={item.id}><input type="checkbox" checked={selectedExtras.includes(item.id)} onChange={() => setSelectedExtras((current) => current.includes(item.id) ? current.filter((value) => value !== item.id) : [...current, item.id])} /><span><strong>{item.label}</strong><small>{item.price ? `+ ${money(item.price)}` : 'پس از بررسی ظرفیت و زمان‌بندی مشخص می‌شود'}</small></span><Check size={17} /></label>)}</div><div className="wizard-form-grid wizard-priority-grid"><label>بودجه مدنظر<select value={budget} onChange={(e) => setBudget(e.target.value)}><option value="flexible">انعطاف‌پذیر؛ ابتدا محدوده کار مشخص شود</option><option value="under-30">کمتر از ۳۰ میلیون تومان</option><option value="30-80">۳۰ تا ۸۰ میلیون تومان</option><option value="80-150">۸۰ تا ۱۵۰ میلیون تومان</option><option value="over-150">بیش از ۱۵۰ میلیون تومان</option></select></label><label>اولویت زمانی<select value={urgency} onChange={(e) => setUrgency(e.target.value)}><option value="normal">زمان‌بندی استاندارد</option><option value="flexible">زمان‌بندی منعطف</option><option value="urgent">درخواست بررسی اجرای سریع‌تر</option></select></label></div><div className="wizard-note"><ShieldCheck size={18} /><p>بودجه برای پیشنهاد فازبندی استفاده می‌شود و قیمت محاسبه‌شده را به‌صورت مصنوعی تغییر نمی‌دهد. فوریت نیز تا بررسی ظرفیت، هزینه قطعی ندارد.</p></div></div>}
      {step === 4 && <div className="wizard-panel wizard-proposal"><span className="wizard-kicker">مرحله ۵ از ۵</span><div className="proposal-title-row"><div><h3>خلاصه پیشنهاد اولیه</h3><p className="wizard-help">این سند، پیش‌فاکتور رسمی یا تعهد اجرایی نیست.</p></div><span className="proposal-ref">پیش‌نمایش برآورد</span></div><div className="proposal-business"><strong>{business.name || 'پروژه بدون نام'}</strong><span>{business.industry || 'حوزه فعالیت مشخص نشده'}</span><small>پلن انتخابی: {plans.find((item) => item.slug === plan)?.name || 'حرفه‌ای'}</small></div><div className="proposal-table"><div className="proposal-table-head"><span>شرح خدمت</span><span>برآورد نمونه</span></div>{quote.items.map((item) => <div className="proposal-table-row" key={item.id}><span>{item.label}</span><strong>{money(item.amount)}</strong></div>)}{selectedExtras.filter((id) => id !== 'priority').map((id) => { const extra = extras.find((item) => item.id === id)!; return <div className="proposal-table-row" key={id}><span>{extra.label}</span><strong>{money(extra.price)}</strong></div> })}<div className="proposal-table-row"><span>جمع خدمات و امکانات</span><strong>{money(quote.subtotal)}</strong></div>{quote.discount > 0 && <div className="proposal-table-row discount"><span>تخفیف بسته چندخدمتی نمایشی</span><strong>− {money(quote.discount)}</strong></div>}<div className="proposal-table-total"><span>جمع برآورد اولیه</span><strong>{money(quote.total)}</strong></div></div>{quote.monthly > 0 && <div className="proposal-recurring"><span>بخشی از خدمات دارای ماهیت دوره‌ای است.</span><strong>سهم دوره‌ای تقریبی: {money(quote.monthly)} / ماه</strong><small>مبلغ فوق برای نمایش تفکیک شده و مدت/دامنه نهایی باید در پیشنهاد رسمی مشخص شود.</small></div>}<div className="proposal-meta-grid"><div><small>بودجه اعلامی</small><strong>{budget === 'flexible' ? 'انعطاف‌پذیر' : budget === 'under-30' ? 'کمتر از ۳۰ میلیون' : budget === '30-80' ? '۳۰ تا ۸۰ میلیون' : budget === '80-150' ? '۸۰ تا ۱۵۰ میلیون' : 'بیش از ۱۵۰ میلیون'}</strong></div><div><small>اولویت زمانی</small><strong>{urgency === 'urgent' ? 'بررسی اجرای سریع‌تر' : urgency === 'flexible' ? 'منعطف' : 'استاندارد'}</strong></div><div><small>خدمات انتخابی</small><strong>{selected.length} خدمت</strong></div></div><div className="proposal-disclaimer">تعرفه‌ها و اعداد این نسخه صرفاً داده نمایشی‌اند و قیمت واقعی بازار یا پیشنهاد قطعی این مجموعه محسوب نمی‌شوند. مبلغ نهایی پس از بررسی نیازمندی‌ها و توافق مکتوب تعیین می‌شود.</div><div className="proposal-actions"><button className="button button-primary" onClick={submitDemoOrder}><ClipboardCheck size={16} /> ثبت سفارش نمایشی</button><button className="button button-outline" onClick={saveEstimate}><FileText size={16} /> ذخیره برآورد</button><button className="button button-outline" onClick={() => window.print()}><Printer size={16} /> چاپ / ذخیره PDF</button><button className="button button-ghost" onClick={() => { setStep(0); setSaved(false) }}><RotateCcw size={15} /> ویرایش برآورد</button></div>{saved && <p className="wizard-saved"><Check size={16} /> برآورد در همین مرورگر ذخیره شد؛ برای ایجاد سفارش، «ثبت سفارش نمایشی» را انتخاب کنید.</p>}</div>}
      <div className="wizard-controls">{step > 0 ? <button className="button button-outline" onClick={() => setStep((value) => value - 1)}><ArrowRight size={16} /> مرحله قبل</button> : <a className="text-link" href="/services">مرور خدمات <ChevronLeft size={16} /></a>}{step < 4 && <button className="button button-primary" disabled={!canContinue} onClick={() => setStep((value) => Math.min(4, value + 1))}>ادامه <ArrowLeft size={16} /></button>}</div>
    </div><aside className="wizard-summary"><span className="wizard-summary-label">خلاصه زنده برآورد</span><h3>{selected.length} خدمت انتخاب‌شده</h3><ul>{selected.map((id) => <li key={id}><Check size={14} />{adminServices.find((service) => service.id === id)?.label || serviceLabels[id]}</li>)}</ul><div className="wizard-summary-divider" /><small>برآورد فعلی</small><strong className="wizard-summary-price">{money(quote.total)}</strong><small>تعرفه نمونه · قابل تغییر با پاسخ‌ها</small><div className="wizard-summary-foot"><ShieldCheck size={16} /><span>بدون نیاز به ثبت‌نام اولیه</span></div></aside></div>
  </div></section>
}
