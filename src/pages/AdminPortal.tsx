import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  Activity, ArrowLeft, ArrowUpLeft, BarChart3, BookOpen, BriefcaseBusiness,
  ChevronDown, CircleDollarSign, ClipboardList, FileText, FolderOpen, Gauge,
  LayoutDashboard, ListFilter, LockKeyhole, Moon, Plus, Search, Settings,
  ShieldCheck, Sun, Users, Wallet, Sparkles, X,
} from 'lucide-react'
import {
  getDemoOrders, getPaidTotal, getOrderStatusLabel, persistDemoOrder,
  formatDate, formatMoney, createDemoOrder, type DemoOrder, type DemoOrderStatus,
} from '../data/demoStore'
import { PhaseSixQuickTools } from '../components/PhaseSixTools'
import {
  adminPermissionLabels, getAdminArticles, getAdminQuestions, getAdminRoles, getAdminServices,
  saveAdminArticles, saveAdminQuestions, saveAdminRoles, saveAdminServices,
  type AdminArticle, type AdminQuestion, type AdminRole, type AdminService,
} from '../data/adminStore'

const navigation = [
  { href: '/admin', label: 'داشبورد', icon: LayoutDashboard },
  { href: '/admin/customers', label: 'مشتریان', icon: Users },
  { href: '/admin/orders', label: 'سفارش‌ها', icon: ClipboardList },
  { href: '/admin/projects', label: 'پروژه‌ها', icon: FolderOpen },
  { href: '/admin/services', label: 'خدمات', icon: BriefcaseBusiness },
  { href: '/admin/pricing', label: 'تعرفه‌ها', icon: CircleDollarSign },
  { href: '/admin/wizard', label: 'فرم‌ساز ویزارد', icon: Sparkles },
  { href: '/admin/content', label: 'محتوا', icon: BookOpen },
  { href: '/admin/roles', label: 'نقش‌ها و دسترسی‌ها', icon: ShieldCheck },
  { href: '/admin/settings', label: 'تنظیمات', icon: Settings },
]

const statusOptions: { value: DemoOrderStatus; label: string }[] = [
  { value: 'submitted', label: 'ثبت‌شده' },
  { value: 'reviewing', label: 'در حال بررسی' },
  { value: 'in_progress', label: 'در حال اجرا' },
  { value: 'completed', label: 'تحویل‌شده' },
]

const statusClass = (status: DemoOrderStatus) => `status-${status}`
const serviceLabel = (order: DemoOrder) => order.services.join('، ') || 'خدمت مشخص نشده'

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="portal-page-heading admin-page-heading"><div><span className="eyebrow"><i className="eyebrow-dot" />{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>{action}</div>
}

function EmptyPanel({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="admin-empty"><span><ClipboardList size={23} /></span><strong>{title}</strong><p>{description}</p>{action}</div>
}

function saveOrderStatus(order: DemoOrder, status: DemoOrderStatus): DemoOrder {
  const progress = status === 'submitted' ? 10 : status === 'reviewing' ? 25 : status === 'in_progress' ? 65 : 100
  const activeIndex = status === 'submitted' ? 1 : status === 'reviewing' ? 2 : status === 'in_progress' ? 3 : 5
  const stages = order.milestones.map((stage, index) => ({
    ...stage,
    status: status === 'completed' || index < activeIndex ? 'done' as const : index === activeIndex ? 'active' as const : 'upcoming' as const,
  }))
  const nextAction = status === 'submitted'
    ? 'درخواست ثبت شده و در صف بررسی تیم استودیو قرار دارد.'
    : status === 'reviewing'
      ? 'نیازمندی‌ها در حال بررسی هستند؛ در صورت نیاز اطلاعات تکمیلی درخواست می‌شود.'
      : status === 'in_progress'
        ? 'پروژه وارد مرحله اجرا شده است؛ گزارش پیشرفت در همین پنل ثبت می‌شود.'
        : 'پروژه در وضعیت تحویل قرار گرفته است؛ مستندات و آموزش نهایی بررسی شوند.'
  const now = new Date().toISOString()
  const updated = { ...order, status, progress, milestones: stages, nextAction, updatedAt: now }
  persistDemoOrder(updated)
  return updated
}

function Dashboard({ orders, onSeed }: { orders: DemoOrder[]; onSeed: () => void }) {
  const totalPaid = orders.reduce((sum, order) => sum + getPaidTotal(order), 0)
  const pipeline = orders.reduce((sum, order) => sum + order.total, 0)
  const active = orders.filter((order) => order.status === 'in_progress').length
  const pending = orders.filter((order) => order.status === 'submitted' || order.status === 'reviewing').length
  const metrics = [
    { label: 'کل درخواست‌ها', value: orders.length.toLocaleString('fa-IR'), note: 'سفارش‌های ثبت‌شده در این مرورگر', icon: ClipboardList, tone: 'blue' },
    { label: 'پروژه‌های فعال', value: active.toLocaleString('fa-IR'), note: 'در مرحله اجرا', icon: BriefcaseBusiness, tone: 'violet' },
    { label: 'در انتظار بررسی', value: pending.toLocaleString('fa-IR'), note: 'ثبت‌شده یا در حال بررسی', icon: Activity, tone: 'amber' },
    { label: 'پرداخت ثبت‌شده', value: formatMoney(totalPaid), note: `از ${formatMoney(pipeline)} ارزش سفارش‌ها`, icon: Wallet, tone: 'green' },
  ]
  const stages = statusOptions.map((item) => ({ ...item, count: orders.filter((order) => order.status === item.value).length }))
  return <>
    <PageHeading eyebrow="OVERVIEW / CONTROL CENTER" title="داشبورد مدیریت" description="نمای کلی از سفارش‌ها، پروژه‌ها و وضعیت مالی نسخه نمایشی." action={<button className="button button-primary" onClick={onSeed}><Plus size={16} /> ایجاد سفارش آزمایشی</button>} />
    <div className="portal-stats-grid admin-metrics">{metrics.map((metric) => { const Icon = metric.icon; return <article className="portal-stat admin-stat" key={metric.label}><span className={`portal-stat-icon ${metric.tone}`}><Icon size={18} /></span><small>{metric.label}</small><strong>{metric.value}</strong><span>{metric.note}</span></article> })}</div>
    <div className="admin-dashboard-grid">
      <section className="portal-card admin-card"><div className="portal-card-heading"><div><h3>وضعیت سفارش‌ها</h3><p>توزیع سفارش‌های فعلی بر اساس مرحله همکاری</p></div><BarChart3 size={19} /></div>
        <div className="admin-stage-list">{stages.map((stage) => <div className="admin-stage-row" key={stage.value}><div><span className={`admin-stage-dot ${stage.value}`} /><strong>{stage.label}</strong></div><div className="admin-stage-track"><span style={{ width: `${orders.length ? (stage.count / orders.length) * 100 : 0}%` }} /></div><b>{stage.count.toLocaleString('fa-IR')}</b></div>)}</div>
        <div className="admin-chart-foot"><span>کل سفارش‌ها</span><strong>{orders.length.toLocaleString('fa-IR')}</strong></div>
      </section>
      <section className="portal-card admin-card"><div className="portal-card-heading"><div><h3>خلاصه عملکرد</h3><p>اعداد از داده‌های ذخیره‌شده همین مرورگر محاسبه می‌شوند.</p></div><Gauge size={19} /></div>
        <div className="admin-mini-kpi"><span>میانگین ارزش سفارش</span><strong>{formatMoney(orders.length ? Math.round(pipeline / orders.length) : 0)}</strong></div>
        <div className="admin-mini-kpi"><span>نرخ وصول نسبت به ارزش سفارش‌ها</span><strong>{pipeline ? `${Math.round((totalPaid / pipeline) * 100).toLocaleString('fa-IR')}٪` : '۰٪'}</strong></div>
        <div className="admin-mini-kpi"><span>سفارش‌های تحویل‌شده</span><strong>{orders.filter((order) => order.status === 'completed').length.toLocaleString('fa-IR')}</strong></div>
        <div className="admin-note"><ShieldCheck size={17} /><span>این داشبورد فقط داده‌های نسخه نمایشی مرورگر را نشان می‌دهد و شاخص عملکرد کسب‌وکار واقعی نیست.</span></div>
      </section>
    </div>
    <section className="portal-card admin-card"><div className="portal-card-heading"><div><h3>آخرین سفارش‌ها</h3><p>آخرین درخواست‌های ثبت‌شده توسط ویزارد مشتری</p></div><a className="portal-inline-link" href="/admin/orders">همه سفارش‌ها <ArrowUpLeft size={14} /></a></div>
      {orders.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>شناسه</th><th>پروژه / مشتری</th><th>تاریخ</th><th>مبلغ</th><th>وضعیت</th><th /></tr></thead><tbody>{orders.slice(0, 5).map((order) => <tr key={order.id}><td><code>{order.id}</code></td><td><strong>{order.title}</strong><small>{order.business.name || 'بدون نام'}</small></td><td>{formatDate(order.createdAt)}</td><td>{formatMoney(order.total)}</td><td><span className={`portal-status ${statusClass(order.status)}`}>{getOrderStatusLabel(order.status)}</span></td><td><a className="portal-inline-link" href={`/admin/orders?selected=${order.id}`}>بررسی <ArrowUpLeft size={13} /></a></td></tr>)}</tbody></table></div> : <EmptyPanel title="هنوز سفارشی ثبت نشده است" description="از صفحه برآورد سایت یک درخواست ثبت کنید یا برای تست پنل، داده آزمایشی بسازید." action={<a className="button button-outline" href="/estimate">رفتن به ویزارد <ArrowUpLeft size={15} /></a>} />}
    </section>
  </>
}

function CustomersPage({ orders }: { orders: DemoOrder[] }) {
  const [query, setQuery] = useState('')
  const customers = useMemo(() => {
    const grouped = new Map<string, DemoOrder[]>()
    orders.forEach((order) => {
      const key = order.business.name.trim() || 'مشتری بدون نام'
      grouped.set(key, [...(grouped.get(key) || []), order])
    })
    return [...grouped.entries()].map(([name, list]) => ({ name, orders: list, amount: list.reduce((sum, order) => sum + order.total, 0), last: list.reduce((latest, order) => order.createdAt > latest ? order.createdAt : latest, list[0].createdAt) }))
  }, [orders])
  const filtered = customers.filter((customer) => customer.name.toLowerCase().includes(query.toLowerCase()))
  return <>
    <PageHeading eyebrow="CUSTOMER RELATIONSHIP" title="مدیریت مشتریان" description="مشتریان از روی سفارش‌های ثبت‌شده در همین مرورگر شناسایی می‌شوند." />
    <section className="portal-card admin-card"><div className="portal-card-heading"><div><h3>فهرست مشتریان</h3><p>{customers.length.toLocaleString('fa-IR')} مشتری بر اساس نام کسب‌وکار</p></div><label className="admin-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="جست‌وجوی مشتری..." /></label></div>
      {filtered.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>مشتری / کسب‌وکار</th><th>حوزه فعالیت</th><th>تعداد سفارش</th><th>ارزش سفارش‌ها</th><th>آخرین درخواست</th></tr></thead><tbody>{filtered.map((customer) => <tr key={customer.name}><td><span className="admin-customer-cell"><i>{customer.name.slice(0, 1)}</i><strong>{customer.name}</strong></span></td><td>{customer.orders[0].business.industry || '—'}</td><td>{customer.orders.length.toLocaleString('fa-IR')}</td><td>{formatMoney(customer.amount)}</td><td>{formatDate(customer.last)}</td></tr>)}</tbody></table></div> : <EmptyPanel title="مشتری‌ای پیدا نشد" description={orders.length ? 'عبارت جست‌وجو را تغییر دهید.' : 'پس از ثبت اولین سفارش، اطلاعات مشتریان در این بخش ظاهر می‌شود.'} />}
    </section>
  </>
}

function OrdersPage({ orders, onChange }: { orders: DemoOrder[]; onChange: (id: string, status: DemoOrderStatus) => void }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [paymentFilter, setPaymentFilter] = useState('all')
  const [period, setPeriod] = useState('all')
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest')
  const filtered = orders
    .filter((order) => `${order.id} ${order.title} ${order.business.name} ${order.business.industry}`.toLocaleLowerCase('fa-IR').includes(query.trim().toLocaleLowerCase('fa-IR')))
    .filter((order) => filter === 'all' || order.status === filter)
    .filter((order) => paymentFilter === 'all' || (paymentFilter === 'paid' ? getPaidTotal(order) >= order.total : getPaidTotal(order) < order.total))
    .filter((order) => period === 'all' || Date.now() - new Date(order.createdAt).getTime() <= Number(period) * 24 * 60 * 60 * 1000)
    .sort((a, b) => sort === 'newest' ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt))
  const clearFilters = () => { setQuery(''); setFilter('all'); setPaymentFilter('all'); setPeriod('all'); setSort('newest') }
  return <>
    <PageHeading eyebrow="ORDER MANAGEMENT" title="مدیریت سفارش‌ها" description="درخواست‌ها را بررسی کنید و با فیلترهای وضعیت، پرداخت و بازه زمانی سریع‌تر به سفارش موردنظر برسید." />
    <section className="portal-card admin-card"><div className="portal-card-heading"><div><h3>همه سفارش‌ها</h3><p>{filtered.length.toLocaleString('fa-IR')} از {orders.length.toLocaleString('fa-IR')} سفارش مطابق فیلتر فعلی</p></div><div className="admin-toolbar phase-admin-filter-toolbar"><label className="admin-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="شناسه، نام یا حوزه فعالیت" aria-label="جست‌وجوی سفارش" /></label><label className="admin-select-wrap"><ListFilter size={15} /><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="فیلتر وضعیت"><option value="all">همه وضعیت‌ها</option>{statusOptions.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label><label className="admin-select-wrap"><select value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)} aria-label="فیلتر پرداخت"><option value="all">همه پرداخت‌ها</option><option value="paid">تسویه‌شده</option><option value="unpaid">دارای مانده</option></select></label><label className="admin-select-wrap"><select value={period} onChange={(event) => setPeriod(event.target.value)} aria-label="بازه زمانی"><option value="all">همه تاریخ‌ها</option><option value="7">۷ روز اخیر</option><option value="30">۳۰ روز اخیر</option><option value="90">۹۰ روز اخیر</option></select></label><label className="admin-select-wrap"><select value={sort} onChange={(event) => setSort(event.target.value as 'newest' | 'oldest')} aria-label="ترتیب سفارش‌ها"><option value="newest">جدیدترین</option><option value="oldest">قدیمی‌ترین</option></select></label><button type="button" className="button button-outline phase-filter-clear" onClick={clearFilters}>پاک‌کردن فیلترها</button></div></div>
      {filtered.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>سفارش</th><th>خدمات</th><th>مبلغ کل</th><th>پرداخت‌شده</th><th>وضعیت</th><th>جزئیات</th></tr></thead><tbody>{filtered.map((order) => <tr key={order.id}><td><strong>{order.title}</strong><small><code>{order.id}</code> · {formatDate(order.createdAt)}</small></td><td className="admin-services-cell">{serviceLabel(order)}</td><td>{formatMoney(order.total)}</td><td className="admin-positive">{formatMoney(getPaidTotal(order))}</td><td><select className="admin-status-select" value={order.status} onChange={(event) => onChange(order.id, event.target.value as DemoOrderStatus)}>{statusOptions.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></td><td><a className="portal-inline-link" href={`/account/orders/${order.id}`}>پنل مشتری <ArrowUpLeft size={13} /></a></td></tr>)}</tbody></table></div> : <EmptyPanel title="سفارشی با این فیلترها پیدا نشد" description="عبارت جست‌وجو یا فیلترهای وضعیت، پرداخت و تاریخ را تغییر دهید." action={<button type="button" className="button button-outline" onClick={clearFilters}>حذف فیلترها</button>} />}
    </section>
  </>
}

function ProjectsPage({ orders, onProgress }: { orders: DemoOrder[]; onProgress: (id: string, progress: number) => void }) {
  const projects = orders.filter((order) => order.status === 'in_progress' || order.status === 'completed')
  return <>
    <PageHeading eyebrow="PROJECT DELIVERY" title="مدیریت پروژه‌ها" description="درصد پیشرفت و اطلاعات اجرایی پروژه‌ها را کنترل کنید؛ تغییرات در پنل مشتری هم نمایش داده می‌شوند." />
    {projects.length ? <div className="admin-project-grid">{projects.map((order) => <article className="portal-card admin-project-card" key={order.id}><div className="admin-project-top"><span className="portal-order-icon"><BriefcaseBusiness size={19} /></span><span className={`portal-status ${statusClass(order.status)}`}>{getOrderStatusLabel(order.status)}</span></div><h3>{order.title}</h3><small>{order.id} · {order.business.name || 'مشتری بدون نام'}</small><div className="admin-progress-line"><span>پیشرفت پروژه</span><strong>{order.progress.toLocaleString('fa-IR')}٪</strong></div><input aria-label="درصد پیشرفت پروژه" type="range" min="0" max="100" step="5" value={order.progress} onChange={(event) => onProgress(order.id, Number(event.target.value))} /><div className="portal-progress-track"><span style={{ width: `${order.progress}%` }} /></div><p>{order.nextAction}</p><a className="portal-inline-link" href={`/account/orders/${order.id}`}>مشاهده جزئیات مشتری <ArrowUpLeft size={14} /></a></article>)}</div> : <section className="portal-card"><EmptyPanel title="پروژه فعالی وجود ندارد" description="وقتی سفارش به مرحله اجرا برسد، در این بخش نمایش داده می‌شود." /></section>}
    <div className="admin-note"><Activity size={17} /><span>تغییر درصد پیشرفت، مقدار پیشرفت سفارش در پنل مشتری را نیز به‌روزرسانی می‌کند.</span></div>
  </>
}

function ServicesPage({ services, setServices }: { services: AdminService[]; setServices: (value: AdminService[]) => void }) {
  const update = (id: string, patch: Partial<AdminService>) => { const next = services.map((item) => item.id === id ? { ...item, ...patch } : item); setServices(next); saveAdminServices(next) }
  return <>
    <PageHeading eyebrow="SERVICE CATALOG" title="مدیریت خدمات" description="عنوان، توضیح و وضعیت ارائه خدمات را کنترل کنید. غیرفعال‌کردن خدمت آن را از انتخاب‌های ویزارد حذف می‌کند." />
    <div className="admin-service-grid">{services.map((service) => <article className={`portal-card admin-service-card ${!service.active ? 'disabled' : ''}`} key={service.id}><div className="admin-service-top"><span className="portal-order-icon"><BriefcaseBusiness size={18} /></span><label className="admin-switch"><input type="checkbox" checked={service.active} onChange={(event) => update(service.id, { active: event.target.checked })} /><span /></label></div><span className="admin-service-category">{service.category}</span><input className="admin-edit-title" value={service.label} onChange={(event) => update(service.id, { label: event.target.value })} aria-label={`عنوان ${service.label}`} /><textarea value={service.description} onChange={(event) => update(service.id, { description: event.target.value })} aria-label={`توضیح ${service.label}`} rows={2} /><div className="admin-service-foot"><span>{service.billing === 'monthly' ? 'تعرفه پایه ماهانه' : 'تعرفه پایه پروژه'}</span><strong>{service.active ? 'فعال' : 'غیرفعال'}</strong></div></article>)}</div>
    <div className="admin-note"><ShieldCheck size={17} /><span>ویرایش اطلاعات این بخش در مرورگر ذخیره می‌شود. در نسخه فعلی، عنوان خدمات بازاریابی عمومی از کاتالوگ ثابت سایت خوانده می‌شود؛ وضعیت فعال‌بودن و تعرفه در ویزارد سفارش اعمال می‌شوند.</span></div>
  </>
}

function PricingPage({ services, setServices }: { services: AdminService[]; setServices: (value: AdminService[]) => void }) {
  const updatePrice = (id: string, amount: number) => { const next = services.map((item) => item.id === id ? { ...item, basePrice: Math.max(0, amount) } : item); setServices(next); saveAdminServices(next) }
  const total = services.filter((item) => item.active).length
  return <>
    <PageHeading eyebrow="PRICING ENGINE" title="مدیریت تعرفه‌ها" description="قیمت پایه خدمات را تغییر دهید؛ ارقام جدید در برآوردهای بعدی ویزارد استفاده می‌شوند." />
    <section className="portal-card admin-card"><div className="portal-card-heading"><div><h3>تعرفه پایه خدمات</h3><p>{total.toLocaleString('fa-IR')} خدمت فعال · واحد پولی تومان</p></div><CircleDollarSign size={19} /></div>
      <div className="admin-pricing-list">{services.map((service) => <div className="admin-pricing-row" key={service.id}><div><strong>{service.label}</strong><small>{service.billing === 'monthly' ? 'پرداخت دوره‌ای ماهانه' : 'هزینه یک‌باره پروژه'} · {service.active ? 'فعال' : 'غیرفعال'}</small></div><label><input type="number" min="0" step="100000" value={service.basePrice} onChange={(event) => updatePrice(service.id, Number(event.target.value))} /><span>تومان</span></label></div>)}</div>
    </section>
    <div className="admin-note"><LockKeyhole size={17} /><span>این تعرفه‌ها نمونه و قابل تغییرند. تغییر تعرفه، سفارش‌های قبلی و پیش‌فاکتورهایی را که قبلاً ثبت شده‌اند بازنویسی نمی‌کند.</span></div>
  </>
}

function WizardBuilderPage({ questions, setQuestions, services }: { questions: AdminQuestion[]; setQuestions: (value: AdminQuestion[]) => void; services: AdminService[] }) {
  const [label, setLabel] = useState('')
  const [serviceId, setServiceId] = useState(services[0]?.id || 'web-design')
  const [type, setType] = useState<AdminQuestion['type']>('text')
  const [optionsText, setOptionsText] = useState('')
  const addQuestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!label.trim()) return
    const item: AdminQuestion = { id: `custom-${Date.now()}`, serviceId, label: label.trim(), type, options: type === 'select' ? optionsText.split('،').map((item) => item.trim()).filter(Boolean) : [], required: false, active: true }
    const next = [...questions, item]
    setQuestions(next); saveAdminQuestions(next); setLabel(''); setOptionsText('')
  }
  const toggle = (id: string, active: boolean) => { const next = questions.map((item) => item.id === id ? { ...item, active } : item); setQuestions(next); saveAdminQuestions(next) }
  const grouped = services.map((service) => ({ service, items: questions.filter((question) => question.serviceId === service.id) })).filter((group) => group.items.length)
  return <>
    <PageHeading eyebrow="WIZARD BUILDER" title="فرم‌ساز ویزارد سفارش" description="پرسش‌های نیازسنجی را بر اساس خدمت دسته‌بندی و فعال یا غیرفعال کنید." />
    <section className="portal-card admin-card"><div className="portal-card-heading"><div><h3>افزودن پرسش جدید</h3><p>پرسش جدید به فرم نیازسنجی خدمت انتخاب‌شده اضافه می‌شود.</p></div><Plus size={18} /></div>
      <form className="admin-add-question" onSubmit={addQuestion}><label>متن پرسش<input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="مثلاً بازار هدف شما کدام است؟" required /></label><label>خدمت<select value={serviceId} onChange={(event) => setServiceId(event.target.value)}>{services.map((service) => <option key={service.id} value={service.id}>{service.label}</option>)}</select></label><label>نوع پاسخ<select value={type} onChange={(event) => setType(event.target.value as AdminQuestion['type'])}><option value="text">متن کوتاه</option><option value="number">عدد</option><option value="select">انتخابی</option></select></label>{type === 'select' && <label>گزینه‌ها با ویرگول فارسی<input value={optionsText} onChange={(event) => setOptionsText(event.target.value)} placeholder="بله، خیر، مطمئن نیستم" /></label>}<button className="button button-primary" type="submit"><Plus size={15} /> افزودن پرسش</button></form>
    </section>
    {grouped.map(({ service, items }) => <section className="portal-card admin-card" key={service.id}><div className="portal-card-heading"><div><h3>{service.label}</h3><p>{items.length.toLocaleString('fa-IR')} پرسش تعریف‌شده</p></div><Sparkles size={18} /></div><div className="admin-question-list">{items.map((question) => <div className="admin-question-row" key={question.id}><div><strong>{question.label}</strong><small>{question.type === 'select' ? 'پاسخ انتخابی' : question.type === 'number' ? 'پاسخ عددی' : 'پاسخ متنی'} {question.required ? ' · اجباری' : ' · اختیاری'}{question.id.startsWith('custom-') ? ' · سفارشی' : ''}</small></div><label className="admin-switch"><input type="checkbox" checked={question.active} onChange={(event) => toggle(question.id, event.target.checked)} /><span /></label></div>)}</div></section>)}
    <div className="admin-note"><Sparkles size={17} /><span>پرسش‌های پیش‌فرض فعال/غیرفعال‌شده مستقیماً در ویزارد سفارش اعمال می‌شوند. پرسش‌های سفارشی در تنظیمات ذخیره شده‌اند و در این نسخه به‌صورت تنظیمات فرم‌ساز نمایش داده می‌شوند؛ هنوز به منطق قیمت‌گذاری یا فیلدهای ثبت سفارش متصل نیستند.</span></div>
  </>
}

function ContentPage({ articles, setArticles }: { articles: AdminArticle[]; setArticles: (value: AdminArticle[]) => void }) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('راهنمای خرید')
  const addArticle = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!title.trim()) return
    const item: AdminArticle = { id: `draft-${Date.now()}`, title: title.trim(), category, status: 'draft', updatedAt: new Date().toISOString(), views: 0 }
    const next = [item, ...articles]
    setArticles(next); saveAdminArticles(next); setTitle('')
  }
  const changeStatus = (id: string, status: AdminArticle['status']) => { const next = articles.map((item) => item.id === id ? { ...item, status, updatedAt: new Date().toISOString() } : item); setArticles(next); saveAdminArticles(next) }
  return <>
    <PageHeading eyebrow="CONTENT STUDIO" title="مدیریت محتوا" description="فهرست مقاله‌ها و وضعیت محتوایی را برای برنامه‌ریزی انتشار نگهداری کنید." />
    <section className="portal-card admin-card"><div className="portal-card-heading"><div><h3>ثبت عنوان مقاله</h3><p>یک پیش‌نویس به فهرست محتوایی اضافه کنید.</p></div><Plus size={18} /></div><form className="admin-add-article" onSubmit={addArticle}><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="عنوان مقاله جدید..." required /><select value={category} onChange={(event) => setCategory(event.target.value)}><option>راهنمای خرید</option><option>طراحی و توسعه</option><option>سئو</option><option>بازاریابی دیجیتال</option><option>آموزش</option></select><button className="button button-primary" type="submit"><Plus size={15} /> ایجاد پیش‌نویس</button></form></section>
    <section className="portal-card admin-card"><div className="portal-card-heading"><div><h3>تقویم محتوایی</h3><p>{articles.length.toLocaleString('fa-IR')} عنوان در فهرست</p></div><FileText size={18} /></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>عنوان</th><th>دسته‌بندی</th><th>بازدید نمایشی</th><th>آخرین ویرایش</th><th>وضعیت انتشار</th></tr></thead><tbody>{articles.map((article) => <tr key={article.id}><td><strong>{article.title}</strong><small><code>{article.id}</code></small></td><td>{article.category}</td><td>{article.views.toLocaleString('fa-IR')}</td><td>{formatDate(article.updatedAt)}</td><td><select className="admin-status-select" value={article.status} onChange={(event) => changeStatus(article.id, event.target.value as AdminArticle['status'])}><option value="draft">پیش‌نویس</option><option value="review">در انتظار بررسی</option><option value="published">منتشرشده</option></select></td></tr>)}</tbody></table></div></section>
    <div className="admin-note"><BookOpen size={17} /><span>این بخش تقویم و وضعیت محتوا را مدیریت می‌کند؛ ویرایش متن کامل مقاله و انتشار خودکار روی وب‌سایت در نسخه فعلی پیاده‌سازی نشده است.</span></div>
  </>
}

function RolesPage({ roles, setRoles }: { roles: AdminRole[]; setRoles: (value: AdminRole[]) => void }) {
  const [expanded, setExpanded] = useState<string | null>('super-admin')
  const permissionKeys = Object.keys(adminPermissionLabels)
  const togglePermission = (role: AdminRole, permission: string) => {
    const permissions = role.permissions.includes(permission) ? role.permissions.filter((item) => item !== permission) : [...role.permissions, permission]
    const next = roles.map((item) => item.id === role.id ? { ...item, permissions } : item)
    setRoles(next); saveAdminRoles(next)
  }
  return <>
    <PageHeading eyebrow="ACCESS CONTROL" title="نقش‌ها و دسترسی‌ها" description="ماتریس دسترسی پیشنهادی برای تیم آژانس؛ تغییرات فقط برای نمایش در نسخه فعلی ذخیره می‌شوند." />
    <div className="admin-role-list">{roles.map((role) => <section className="portal-card admin-role-card" key={role.id}><button className="admin-role-heading" onClick={() => setExpanded(expanded === role.id ? null : role.id)}><span className="portal-order-icon"><ShieldCheck size={18} /></span><span><strong>{role.label}</strong><small>{role.description}</small></span><b>{role.permissions.length.toLocaleString('fa-IR')} دسترسی</b><ChevronDown className={expanded === role.id ? 'rotated' : ''} size={17} /></button>{expanded === role.id && <div className="admin-permission-grid">{permissionKeys.map((permission) => <label key={permission}><input type="checkbox" checked={role.permissions.includes(permission)} onChange={() => togglePermission(role, permission)} />{adminPermissionLabels[permission]}</label>)}</div>}</section>)}</div>
    <div className="admin-note"><LockKeyhole size={17} /><span>این ماتریس صرفاً برای نمایش قابلیت RBAC است. چون احراز هویت و بک‌اند واقعی نداریم، دسترسی‌ها از نظر امنیتی اعمال نمی‌شوند.</span></div>
  </>
}

function SettingsPage() {
  const [showNotice, setShowNotice] = useState(true)
  const clearDemo = () => {
    if (!window.confirm('تمام داده‌های نمایشی سفارش‌ها، تعرفه‌ها، پرسش‌ها، محتوا و نقش‌ها از این مرورگر پاک شوند؟')) return
    ;['agency-demo-orders', 'agency-demo-estimates', 'agency-admin-services', 'agency-admin-questions', 'agency-admin-articles', 'agency-admin-roles'].forEach((key) => localStorage.removeItem(key))
    window.location.href = '/admin/settings?cleared=1'
  }
  return <>
    <PageHeading eyebrow="WORKSPACE SETTINGS" title="تنظیمات سامانه" description="مدیریت وضعیت محیط نمایشی و اطلاعات ذخیره‌شده در این مرورگر." />
    {showNotice && <div className="admin-note"><ShieldCheck size={18} /><span>محیط فعلی یک نمونه تعاملی فرانت‌اند است؛ به سرور، دیتابیس، درگاه پرداخت یا احراز هویت متصل نیست.</span><button aria-label="بستن پیام" onClick={() => setShowNotice(false)}><X size={15} /></button></div>}
    <section className="portal-card admin-card"><div className="portal-card-heading"><div><h3>وضعیت محیط</h3><p>اطلاعات فنی نسخه حاضر</p></div><Settings size={19} /></div><div className="admin-settings-list"><div><span>نوع ذخیره‌سازی</span><strong>LocalStorage مرورگر</strong></div><div><span>وضعیت بک‌اند</span><strong className="admin-warning">متصل نیست</strong></div><div><span>احراز هویت</span><strong className="admin-warning">غیرفعال</strong></div><div><span>پرداخت بانکی</span><strong className="admin-warning">شبیه‌سازی‌شده</strong></div><div><span>داده‌های مدیریتی</span><strong>قابل پاک‌سازی</strong></div></div></section>
    <section className="portal-card admin-danger-card"><div><h3>پاک‌سازی داده‌های دمو</h3><p>تمام سفارش‌ها و تنظیمات ذخیره‌شده در این مرورگر حذف می‌شوند. این کار قابل بازگشت نیست.</p></div><button className="button admin-danger-button" onClick={clearDemo}>پاک‌سازی داده‌ها</button></section>
  </>
}

export default function AdminPortal({ pathname, isDark, onToggleTheme }: { pathname: string; isDark: boolean; onToggleTheme: () => void }) {
  const [orders, setOrders] = useState<DemoOrder[]>(() => getDemoOrders())
  const [services, setServices] = useState<AdminService[]>(() => getAdminServices())
  const [questions, setQuestions] = useState<AdminQuestion[]>(() => getAdminQuestions())
  const [articles, setArticles] = useState<AdminArticle[]>(() => getAdminArticles())
  const [roles, setRoles] = useState<AdminRole[]>(() => getAdminRoles())
  const activeItem = navigation.find((item) => item.href === pathname) || navigation[0]

  const refreshOrders = () => setOrders(getDemoOrders())
  const changeStatus = (id: string, status: DemoOrderStatus) => {
    const order = orders.find((item) => item.id === id)
    if (!order) return
    saveOrderStatus(order, status)
    refreshOrders()
  }
  const changeProgress = (id: string, progress: number) => {
    const order = orders.find((item) => item.id === id)
    if (!order) return
    const status: DemoOrderStatus = progress >= 100 ? 'completed' : progress >= 55 ? 'in_progress' : progress >= 15 ? 'reviewing' : 'submitted'
    const activeIndex = status === 'submitted' ? 1 : status === 'reviewing' ? 2 : status === 'in_progress' ? 3 : 5
    const milestones = order.milestones.map((stage, index) => ({ ...stage, status: status === 'completed' || index < activeIndex ? 'done' as const : index === activeIndex ? 'active' as const : 'upcoming' as const }))
    const next = { ...order, progress, status, milestones, updatedAt: new Date().toISOString() }
    persistDemoOrder(next); refreshOrders()
  }
  const createSampleOrder = () => {
    createDemoOrder({
      business: { name: 'فروشگاه نمونه آبی', industry: 'فروش آنلاین', audience: 'مخاطبان عمومی', goal: 'راه‌اندازی فروشگاه آزمایشی برای نمایش پنل', currentSite: 'ندارد', notes: 'این سفارش به‌صورت داده آزمایشی توسط مدیر ایجاد شده است.' },
      services: ['طراحی و توسعه سایت', 'طراحی UI/UX', 'سئو'],
      lineItems: [{ id: 'web-design', label: 'طراحی و توسعه سایت', amount: 18_000_000 }, { id: 'ui-ux', label: 'طراحی UI/UX', amount: 9_000_000 }, { id: 'seo', label: 'سئو', amount: 6_500_000 }],
      total: 33_500_000, monthly: 6_500_000, plan: 'حرفه‌ای', budget: 'flexible', urgency: 'normal',
    })
    refreshOrders()
  }

  const page = pathname === '/admin' ? <Dashboard orders={orders} onSeed={createSampleOrder} />
    : pathname === '/admin/customers' ? <CustomersPage orders={orders} />
      : pathname === '/admin/orders' ? <OrdersPage orders={orders} onChange={changeStatus} />
        : pathname === '/admin/projects' ? <ProjectsPage orders={orders} onProgress={changeProgress} />
          : pathname === '/admin/services' ? <ServicesPage services={services} setServices={setServices} />
            : pathname === '/admin/pricing' ? <PricingPage services={services} setServices={setServices} />
              : pathname === '/admin/wizard' ? <WizardBuilderPage questions={questions} setQuestions={setQuestions} services={services} />
                : pathname === '/admin/content' ? <ContentPage articles={articles} setArticles={setArticles} />
                  : pathname === '/admin/roles' ? <RolesPage roles={roles} setRoles={setRoles} />
                    : pathname === '/admin/settings' ? <SettingsPage />
                      : <Dashboard orders={orders} onSeed={createSampleOrder} />

  return <section className="portal-section admin-section"><div className="container admin-container">
    <div className="admin-topbar"><a className="admin-brand" href="/admin"><span className="brand-mark"><span /></span><span><strong>استودیو دیجیتال</strong><small>پنل مدیریت</small></span></a><div className="admin-top-actions"><PhaseSixQuickTools /><span className="admin-environment"><i /> محیط نمایشی</span><button className="icon-button" onClick={onToggleTheme} aria-label="تغییر تم">{isDark ? <Sun size={18} /> : <Moon size={18} />}</button><a className="admin-site-link" href="/"><ArrowLeft size={15} /> مشاهده وب‌سایت</a></div></div>
    <div className="portal-topline admin-welcome"><div><span className="eyebrow"><i className="eyebrow-dot" />ADMINISTRATION / WORKSPACE</span><h1>فضای مدیریت</h1><p>مدیریت مشتریان، سفارش‌ها و عملیات استودیو در یک محیط یکپارچه.</p></div><div className="admin-top-user"><span><Users size={18} /></span><div><strong>مدیر کل</strong><small>حساب نمایشی</small></div></div></div>
    <div className="portal-layout admin-layout"><aside className="portal-sidebar admin-sidebar"><div className="portal-user-card"><span className="portal-avatar"><ShieldCheck size={22} /></span><div><strong>مدیر کل</strong><small>Administrator</small></div><span className="admin-online-dot" /></div><nav className="portal-nav admin-nav" aria-label="منوی مدیریت">{navigation.map((item) => { const Icon = item.icon; const active = item.href === pathname; return <a href={item.href} className={active ? 'active' : ''} key={item.href}><Icon size={17} /><span>{item.label}</span>{active && <i />}</a> })}</nav><a className="portal-back-site" href="/"><ArrowUpLeft size={15} /> بازگشت به وب‌سایت</a></aside>
      <main id="main-content" className="portal-content admin-content" aria-label={activeItem.label}>{page}</main>
    </div>
    <footer className="admin-footer"><span>© استودیو دیجیتال · نسخه نمایشی مدیریت</span><span><LockKeyhole size={13} /> بدون احراز هویت واقعی</span></footer>
  </div></section>
}
