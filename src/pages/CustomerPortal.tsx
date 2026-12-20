import { useMemo, useState, type FormEvent, type ChangeEvent } from 'react'
import {
  ArrowUpLeft, BadgeCheck, Bell, BriefcaseBusiness, Check, ChevronLeft, Search,
  CircleHelp, ClipboardList, CreditCard, FileCheck2, FileText, FolderOpen,
  LayoutDashboard, LifeBuoy, LockKeyhole, MessageCircle, Paperclip, Plus, Receipt,
  Send, ShieldCheck, Sparkles, Upload, UserRound, Wallet,
} from 'lucide-react'
import {
  addDemoFile, addDemoMessage, addDemoPayment, formatDate, formatFileSize, formatMoney,
  getDemoOrders, getOrderStatusLabel, getPaidTotal, type DemoOrder,
} from '../data/demoStore'

const navigation = [
  { href: '/account', label: 'نمای کلی', icon: LayoutDashboard },
  { href: '/account/estimates', label: 'برآوردهای من', icon: FileText },
  { href: '/account/orders', label: 'سفارش‌های من', icon: ClipboardList },
  { href: '/account/projects', label: 'پروژه‌ها', icon: BriefcaseBusiness },
  { href: '/account/contracts', label: 'قراردادها', icon: FileCheck2 },
  { href: '/account/invoices', label: 'فاکتورها', icon: Receipt },
  { href: '/account/payments', label: 'پرداخت‌ها', icon: Wallet },
  { href: '/account/files', label: 'فایل‌ها', icon: FolderOpen },
  { href: '/account/messages', label: 'پیام‌ها', icon: MessageCircle },
  { href: '/account/profile', label: 'پروفایل', icon: UserRound },
]

const profileKey = 'agency-demo-customer-profile'

type SavedEstimate = {
  id: string
  createdAt: string
  business?: { name?: string; industry?: string }
  quote?: { total?: number; items?: { id: string; label: string; amount: number }[] }
  status?: string
  plan?: string
}

function getSavedEstimates(): SavedEstimate[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('agency-demo-estimates') || '[]')
    return Array.isArray(value) ? value as SavedEstimate[] : []
  } catch {
    return []
  }
}
const statusClass = (status: DemoOrder['status']) => `status-${status}`
const statusText = (status: DemoOrder['status']) => getOrderStatusLabel(status)

function EmptyState({ title, description, actionHref = '/estimate', actionLabel = 'شروع برآورد پروژه' }: { title: string; description: string; actionHref?: string; actionLabel?: string }) {
  return <div className="portal-empty"><span><FolderOpen size={27} /></span><h3>{title}</h3><p>{description}</p><a className="button button-primary" href={actionHref}>{actionLabel}<ArrowUpLeft size={16} /></a></div>
}

function OrderRow({ order }: { order: DemoOrder }) {
  return <a className="portal-order-row" href={`/account/orders/${order.id}`}>
    <span className="portal-order-icon"><BriefcaseBusiness size={19} /></span>
    <span className="portal-order-main"><strong>{order.title}</strong><small>{order.id} · {formatDate(order.createdAt)}</small></span>
    <span className={`portal-status ${statusClass(order.status)}`}>{statusText(order.status)}</span>
    <strong className="portal-order-amount">{formatMoney(order.total)}</strong>
    <ChevronLeft size={17} className="portal-row-arrow" />
  </a>
}

function Dashboard({ orders }: { orders: DemoOrder[] }) {
  const totalPaid = orders.reduce((sum, order) => sum + getPaidTotal(order), 0)
  const outstanding = orders.reduce((sum, order) => sum + Math.max(0, order.total - getPaidTotal(order)), 0)
  const active = orders.filter((order) => order.status !== 'completed').length
  return <>
    <div className="portal-page-heading"><div><span className="eyebrow"><i className="eyebrow-dot" />خوش آمدید</span><h2>نمای کلی حساب شما</h2><p>وضعیت سفارش‌ها، پروژه‌ها و امور مالی را از یکجا پیگیری کنید.</p></div><a className="button button-primary" href="/estimate">ثبت درخواست جدید <Plus size={16} /></a></div>
    <div className="portal-stats-grid">
      <article className="portal-stat"><span className="portal-stat-icon"><ClipboardList size={19} /></span><small>کل سفارش‌ها</small><strong>{orders.length.toLocaleString('fa-IR')}</strong><span>درخواست‌های ثبت‌شده</span></article>
      <article className="portal-stat"><span className="portal-stat-icon"><BriefcaseBusiness size={19} /></span><small>پروژه‌های فعال</small><strong>{active.toLocaleString('fa-IR')}</strong><span>در حال پیگیری</span></article>
      <article className="portal-stat"><span className="portal-stat-icon"><CreditCard size={19} /></span><small>پرداخت‌شده</small><strong>{formatMoney(totalPaid)}</strong><span>ثبت‌شده در نسخه دمو</span></article>
      <article className="portal-stat"><span className="portal-stat-icon"><Wallet size={19} /></span><small>مانده برآوردها</small><strong>{formatMoney(outstanding)}</strong><span>مبلغ پرداخت‌نشده</span></article>
    </div>
    <section className="portal-card"><div className="portal-card-heading"><div><h3>آخرین سفارش‌ها</h3><p>آخرین درخواست‌هایی که ثبت کرده‌اید.</p></div><a href="/account/orders" className="portal-inline-link">همه سفارش‌ها <ArrowUpLeft size={15} /></a></div>
      {orders.length ? <div className="portal-order-list">{orders.slice(0, 4).map((order) => <OrderRow order={order} key={order.id} />)}</div> : <EmptyState title="هنوز سفارشی ثبت نکرده‌اید" description="پس از تکمیل برآورد و ثبت درخواست، وضعیت سفارش شما در همین بخش نمایش داده می‌شود." />}
    </section>
    <div className="portal-shortcuts-grid"><a href="/account/invoices"><Receipt size={19} /><strong>فاکتورها و پرداخت‌ها</strong><span>مشاهده مبالغ و رسیدهای آزمایشی</span></a><a href="/account/messages"><MessageCircle size={19} /><strong>مرکز پیام‌ها</strong><span>پیگیری گفت‌وگوهای مرتبط با سفارش</span></a><a href="/account/files"><FolderOpen size={19} /><strong>فایل‌های پروژه</strong><span>فهرست فایل‌های پیوست‌شده</span></a></div>
  </>
}


function EstimatesPage() {
  const estimates = getSavedEstimates()
  return <>
    <div className="portal-page-heading"><div><span className="eyebrow"><i className="eyebrow-dot" />پیشنهادهای ذخیره‌شده</span><h2>برآوردهای من</h2><p>برآوردهایی که از ویزارد در همین مرورگر ذخیره کرده‌اید.</p></div><a className="button button-primary" href="/estimate">برآورد جدید <Plus size={16} /></a></div>
    <section className="portal-card">{estimates.length ? <div className="portal-order-list">{estimates.map((estimate) => <div className="portal-order-row" key={estimate.id}><span className="portal-order-icon"><FileText size={19} /></span><span className="portal-order-main"><strong>{estimate.business?.name || 'پروژه بدون نام'}</strong><small>{estimate.id} · {formatDate(estimate.createdAt)} · {estimate.status || 'ذخیره‌شده'}</small></span><strong className="portal-order-amount">{formatMoney(Number(estimate.quote?.total || 0))}</strong><a className="portal-inline-link" href="/estimate">ساخت سفارش <ArrowUpLeft size={14} /></a></div>)}</div> : <EmptyState title="برآورد ذخیره‌شده‌ای ندارید" description="در پایان ویزارد می‌توانید برآورد را ذخیره کنید یا مستقیماً از آن سفارش نمایشی بسازید." />}</section>
  </>
}

function OrdersPage({ orders }: { orders: DemoOrder[] }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const visibleOrders = useMemo(() => orders
    .filter((order) => `${order.id} ${order.title} ${order.business.name} ${order.business.industry}`.toLocaleLowerCase('fa-IR').includes(query.trim().toLocaleLowerCase('fa-IR')))
    .filter((order) => status === 'all' || order.status === status)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [orders, query, status])
  return <>
    <div className="portal-page-heading"><div><span className="eyebrow"><i className="eyebrow-dot" />پیگیری درخواست‌ها</span><h2>سفارش‌های من</h2><p>درخواست‌ها، وضعیت بررسی و مبلغ هر سفارش را مشاهده کنید.</p></div><a className="button button-primary" href="/estimate">سفارش جدید <Plus size={16} /></a></div>
    <section className="portal-card"><div className="portal-card-heading phase-orders-heading"><div><h3>فهرست سفارش‌ها</h3><p>{visibleOrders.length.toLocaleString('fa-IR')} مورد از {orders.length.toLocaleString('fa-IR')} سفارش</p></div>{orders.length > 0 && <div className="phase-customer-filters"><label className="phase-customer-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="جست‌وجو در سفارش‌ها..." aria-label="جست‌وجوی سفارش‌ها" /></label><select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="فیلتر وضعیت سفارش"><option value="all">همه وضعیت‌ها</option><option value="submitted">ثبت‌شده</option><option value="reviewing">در حال بررسی</option><option value="in_progress">در حال اجرا</option><option value="completed">تحویل‌شده</option></select></div>}</div>{orders.length ? visibleOrders.length ? <div className="portal-order-list">{visibleOrders.map((order) => <OrderRow order={order} key={order.id} />)}</div> : <EmptyState title="سفارشی با این مشخصات پیدا نشد" description="عبارت جست‌وجو یا وضعیت انتخاب‌شده را تغییر دهید." actionHref="/account/orders" actionLabel="بازگشت به سفارش‌ها" /> : <EmptyState title="فهرست سفارش‌ها خالی است" description="برای ایجاد اولین سفارش، ابتدا نیازمندی‌های پروژه را در ویزارد مشخص کنید." />}</section>
  </>
}

function OrderDetail({ order, onRefresh }: { order: DemoOrder; onRefresh: () => void }) {
  const [message, setMessage] = useState('')
  const paid = getPaidTotal(order)
  const due = Math.max(0, order.total - paid)
  const nextInstallment = order.payments.length + 1
  const paymentDone = () => { addDemoPayment(order.id); onRefresh() }
  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = message.trim()
    if (!value) return
    addDemoMessage(order.id, value)
    setMessage('')
    onRefresh()
  }
  const uploadFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) addDemoFile(order.id, file)
    event.target.value = ''
    onRefresh()
  }
  return <>
    {new URLSearchParams(window.location.search).get('created') === '1' && <div className="portal-success-banner"><Check size={18} /><div><strong>سفارش نمایشی شما ثبت شد.</strong><span>شناسه پیگیری {order.id} است. این اطلاعات فقط در مرورگر فعلی ذخیره شده‌اند.</span></div></div>}
    <div className="portal-breadcrumb"><a href="/account/orders">سفارش‌ها</a><ChevronLeft size={14} /><span>{order.id}</span></div>
    <div className="portal-page-heading"><div><span className="eyebrow"><i className="eyebrow-dot" />جزئیات سفارش</span><h2>{order.title}</h2><p>{order.id} · ثبت‌شده در {formatDate(order.createdAt)}</p></div><span className={`portal-status ${statusClass(order.status)}`}>{statusText(order.status)}</span></div>
    <div className="portal-detail-grid">
      <div className="portal-detail-main">
        <section className="portal-card"><div className="portal-card-heading"><div><h3>پیشرفت و مراحل پروژه</h3><p>وضعیت فعلی درخواست در مسیر همکاری</p></div><strong className="portal-progress-value">{order.progress.toLocaleString('fa-IR')}٪</strong></div><div className="portal-progress-track"><span style={{ width: `${order.progress}%` }} /></div><p className="portal-next-action"><Bell size={16} />{order.nextAction}</p><div className="portal-timeline">{order.milestones.map((stage) => <div className={`portal-timeline-item ${stage.status}`} key={stage.id}><span className="portal-timeline-marker">{stage.status === 'done' ? <Check size={14} /> : null}</span><div><strong>{stage.title}</strong><p>{stage.detail}</p><small>{stage.dateLabel}</small></div></div>)}</div></section>
        <section className="portal-card"><div className="portal-card-heading"><div><h3>اقلام و خدمات سفارش</h3><p>خلاصه مالی ثبت‌شده هنگام ارسال درخواست.</p></div><FileText size={18} /></div><div className="portal-line-items">{order.lineItems.map((item) => <div className="portal-finance-line" key={item.id}><span>{item.label}</span><strong>{item.amount < 0 ? `− ${formatMoney(Math.abs(item.amount))}` : formatMoney(item.amount)}</strong></div>)}<div className="portal-finance-line portal-line-total"><span>جمع برآورد اولیه</span><strong>{formatMoney(order.total)}</strong></div>{order.monthly > 0 && <p className="portal-recurring-note">سهم دوره‌ای تقریبی خدمات: {formatMoney(order.monthly)} در ماه؛ مبلغ نهایی به دامنه قرارداد وابسته است.</p>}</div></section>
        <section className="portal-card"><div className="portal-card-heading"><div><h3>گفت‌وگو درباره سفارش</h3><p>پیام‌ها در فضای نمایشی همین مرورگر ذخیره می‌شوند.</p></div><MessageCircle size={19} /></div><div className="portal-chat-list">{order.messages.map((item) => <article className={`portal-chat-message ${item.sender}`} key={item.id}><span>{item.sender === 'customer' ? 'شما' : 'استودیو دیجیتال'}</span><p>{item.body}</p><small>{new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.createdAt))}</small></article>)}</div><form className="portal-message-form" onSubmit={sendMessage}><input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="پیام خود را بنویسید..." aria-label="متن پیام" /><button className="button button-primary" type="submit" disabled={!message.trim()}><Send size={16} /> ارسال پیام</button></form></section>
        <section className="portal-card"><div className="portal-card-heading"><div><h3>فایل‌های سفارش</h3><p>فقط مشخصات فایل در LocalStorage ثبت می‌شود؛ محتوای فایل آپلود یا ذخیره دائمی نمی‌شود.</p></div><label className="button button-outline portal-upload-button"><Upload size={15} /> افزودن فایل<input type="file" onChange={uploadFile} /></label></div>{order.files.length ? <div className="portal-file-list">{order.files.map((file) => <div className="portal-file-row" key={file.id}><span><FileText size={18} /></span><div><strong>{file.name}</strong><small>{formatFileSize(file.size)} · {formatDate(file.createdAt)}</small></div><BadgeCheck size={17} /></div>)}</div> : <div className="portal-inline-empty"><Paperclip size={18} /><span>هنوز فایلی برای این سفارش ثبت نشده است.</span></div>}</section>
      </div>
      <aside className="portal-detail-aside">
        <section className="portal-card portal-finance-card"><span className="portal-card-eyebrow">خلاصه مالی · نمایشی</span><h3>وضعیت پرداخت</h3><div className="portal-finance-line"><span>مبلغ برآورد</span><strong>{formatMoney(order.total)}</strong></div><div className="portal-finance-line"><span>پرداخت‌شده</span><strong className="positive-value">{formatMoney(paid)}</strong></div><div className="portal-finance-line"><span>مانده</span><strong>{formatMoney(due)}</strong></div><div className="portal-progress-track"><span style={{ width: `${order.total ? Math.min(100, (paid / order.total) * 100) : 0}%` }} /></div>{due > 0 ? <button className="button button-primary portal-pay-button" onClick={paymentDone}><CreditCard size={16} /> ثبت قسط آزمایشی {nextInstallment}</button> : <div className="portal-paid-note"><Check size={16} /> تمام مبلغ نمونه پرداخت شده است.</div>}<small className="portal-disclaimer">این عملیات به بانک یا درگاه پرداخت متصل نیست و صرفاً یک تراکنش نمایشی در مرورگر ایجاد می‌کند.</small></section>
        <section className="portal-card"><h3>مشخصات پروژه</h3><dl className="portal-info-list"><div><dt>نام کسب‌وکار</dt><dd>{order.business.name || '—'}</dd></div><div><dt>حوزه فعالیت</dt><dd>{order.business.industry || '—'}</dd></div><div><dt>پلن انتخابی</dt><dd>{order.plan}</dd></div><div><dt>بودجه اعلامی</dt><dd>{({ flexible: 'انعطاف‌پذیر', 'under-30': 'کمتر از ۳۰ میلیون', '30-80': '۳۰ تا ۸۰ میلیون', '80-150': '۸۰ تا ۱۵۰ میلیون', 'over-150': 'بیش از ۱۵۰ میلیون' } as Record<string, string>)[order.budget] || order.budget}</dd></div><div><dt>اولویت زمانی</dt><dd>{order.urgency === 'urgent' ? 'بررسی سریع‌تر' : order.urgency === 'flexible' ? 'منعطف' : 'استاندارد'}</dd></div></dl><div className="portal-tags">{order.services.map((service) => <span key={service}>{service}</span>)}</div></section>
      </aside>
    </div>
  </>
}

function ProjectsPage({ orders }: { orders: DemoOrder[] }) {
  return <>
    <div className="portal-page-heading"><div><span className="eyebrow"><i className="eyebrow-dot" />فضای اجرا</span><h2>پروژه‌های من</h2><p>مراحل و اطلاعات اجرایی سفارش‌های ثبت‌شده را دنبال کنید.</p></div></div>
    {orders.length ? <div className="portal-project-grid">{orders.map((order) => <a className="portal-project-card" href={`/account/orders/${order.id}`} key={order.id}><div className="portal-project-top"><span><BriefcaseBusiness size={19} /></span><span className={`portal-status ${statusClass(order.status)}`}>{statusText(order.status)}</span></div><h3>{order.title}</h3><small>{order.id}</small><div className="portal-progress-track"><span style={{ width: `${order.progress}%` }} /></div><div className="portal-project-foot"><span>پیشرفت پروژه</span><strong>{order.progress.toLocaleString('fa-IR')}٪</strong></div></a>)}</div> : <div className="portal-card"><EmptyState title="هنوز پروژه‌ای ندارید" description="با ثبت یک سفارش نمایشی، پروژه و مراحل آن در این بخش ظاهر می‌شود." /></div>}
  </>
}

function ContractsPage({ orders }: { orders: DemoOrder[] }) {
  return <>
    <div className="portal-page-heading"><div><span className="eyebrow"><i className="eyebrow-dot" />اسناد همکاری</span><h2>قراردادها</h2><p>وضعیت اسناد مرتبط با سفارش‌ها را مشاهده کنید.</p></div></div>
    <section className="portal-card">{orders.length ? <div className="portal-order-list">{orders.map((order) => <div className="portal-order-row" key={order.id}><span className="portal-order-icon"><FileCheck2 size={19} /></span><span className="portal-order-main"><strong>پیش‌نویس توافق همکاری · {order.title}</strong><small>{order.id} · ایجادشده {formatDate(order.createdAt)}</small></span><span className="portal-status status-review">پیش‌نویس نمایشی</span><span className="portal-document-note">فاقد اعتبار حقوقی</span></div>)}</div> : <EmptyState title="سندی برای نمایش وجود ندارد" description="پس از ثبت سفارش، یک ردیف پیش‌نویس نمایشی در این بخش ایجاد می‌شود." />}</section>
    <div className="portal-warning-note"><ShieldCheck size={18} /><p>این نسخه قرارداد رسمی تولید یا امضا نمی‌کند. متن حقوقی، امضای طرفین و تأیید نهایی در سامانه واقعی باید جداگانه پیاده‌سازی شود.</p></div>
  </>
}

function InvoicesPage({ orders, onRefresh }: { orders: DemoOrder[]; onRefresh: () => void }) {
  return <>
    <div className="portal-page-heading"><div><span className="eyebrow"><i className="eyebrow-dot" />مدارک مالی</span><h2>فاکتورها</h2><p>پیش‌نمایش فاکتور و مانده پرداخت هر سفارش.</p></div></div>
    {orders.length ? <div className="portal-invoice-grid">{orders.map((order) => { const paid = getPaidTotal(order); const due = Math.max(0, order.total - paid); return <article className="portal-invoice-card" key={order.id}><div className="portal-invoice-head"><span><Receipt size={19} /></span><small>INV-{order.id.slice(-8)}</small></div><h3>{order.title}</h3><p>{order.id} · {formatDate(order.createdAt)}</p><div className="portal-invoice-total"><small>مبلغ کل</small><strong>{formatMoney(order.total)}</strong></div><div className="portal-invoice-foot"><span>مانده: {formatMoney(due)}</span><button className="button button-outline" onClick={() => { addDemoPayment(order.id); onRefresh() }} disabled={due <= 0}>{due > 0 ? 'پرداخت آزمایشی' : 'تسویه‌شده'}</button></div><small className="portal-disclaimer">پیش‌نمایش غیررسمی؛ فاقد شناسه مالیاتی و اعتبار حسابداری.</small></article> })}</div> : <div className="portal-card"><EmptyState title="فاکتوری ثبت نشده است" description="با ثبت سفارش، پیش‌نمایش فاکتور در این بخش ایجاد می‌شود." /></div>}
  </>
}

function PaymentsPage({ orders }: { orders: DemoOrder[] }) {
  const payments = orders.flatMap((order) => order.payments.map((payment) => ({ ...payment, orderTitle: order.title, orderId: order.id }))).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return <>
    <div className="portal-page-heading"><div><span className="eyebrow"><i className="eyebrow-dot" />تراکنش‌ها</span><h2>پرداخت‌ها</h2><p>رسیدهای ایجادشده در محیط نمایشی.</p></div></div>
    <section className="portal-card">{payments.length ? <div className="portal-table-wrap"><table className="portal-table"><thead><tr><th>رسید</th><th>سفارش</th><th>تاریخ</th><th>روش</th><th>مبلغ</th><th>وضعیت</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.id}><td>{payment.receipt}</td><td><a href={`/account/orders/${payment.orderId}`}>{payment.orderTitle}</a></td><td>{formatDate(payment.createdAt)}</td><td>{payment.method}</td><td>{formatMoney(payment.amount)}</td><td><span className="portal-status status-completed">موفق · دمو</span></td></tr>)}</tbody></table></div> : <EmptyState title="تراکنشی وجود ندارد" description="در جزئیات سفارش یا بخش فاکتورها می‌توانید پرداخت آزمایشی ثبت کنید." actionHref="/account/orders" actionLabel="مشاهده سفارش‌ها" />}</section>
  </>
}

function FilesPage({ orders }: { orders: DemoOrder[] }) {
  const files = orders.flatMap((order) => order.files.map((file) => ({ ...file, orderTitle: order.title, orderId: order.id })))
  return <>
    <div className="portal-page-heading"><div><span className="eyebrow"><i className="eyebrow-dot" />مدیریت پیوست‌ها</span><h2>فایل‌های من</h2><p>فهرست فایل‌هایی که در جزئیات سفارش انتخاب کرده‌اید.</p></div></div>
    <section className="portal-card">{files.length ? <div className="portal-file-list">{files.map((file) => <a href={`/account/orders/${file.orderId}`} className="portal-file-row" key={file.id}><span><FileText size={18} /></span><div><strong>{file.name}</strong><small>{file.orderTitle} · {formatFileSize(file.size)} · {formatDate(file.createdAt)}</small></div><ArrowUpLeft size={17} /></a>)}</div> : <EmptyState title="فایلی ثبت نشده است" description="به جزئیات یکی از سفارش‌ها بروید و مشخصات فایل موردنظر را اضافه کنید." actionHref="/account/orders" actionLabel="رفتن به سفارش‌ها" />}</section>
  </>
}

function MessagesPage({ orders, onRefresh }: { orders: DemoOrder[]; onRefresh: () => void }) {
  const [selectedId, setSelectedId] = useState(orders[0]?.id || '')
  const [message, setMessage] = useState('')
  const selectedOrder = orders.find((order) => order.id === selectedId)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedId || !message.trim()) return
    addDemoMessage(selectedId, message.trim())
    setMessage('')
    onRefresh()
  }
  return <>
    <div className="portal-page-heading"><div><span className="eyebrow"><i className="eyebrow-dot" />ارتباط با تیم</span><h2>پیام‌ها</h2><p>گفت‌وگوها را به سفارش مرتبط کنید تا زمینه مکاتبه روشن بماند.</p></div></div>
    {orders.length ? <section className="portal-card"><div className="portal-message-select"><label htmlFor="message-order">سفارش مرتبط</label><select id="message-order" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>{orders.map((order) => <option value={order.id} key={order.id}>{order.title}</option>)}</select></div>{selectedOrder && <><div className="portal-chat-list">{selectedOrder.messages.map((item) => <article className={`portal-chat-message ${item.sender}`} key={item.id}><span>{item.sender === 'customer' ? 'شما' : 'استودیو دیجیتال'}</span><p>{item.body}</p><small>{formatDate(item.createdAt)}</small></article>)}</div><form className="portal-message-form" onSubmit={submit}><input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="پیام خود را بنویسید..." aria-label="متن پیام" /><button className="button button-primary" type="submit" disabled={!message.trim()}><Send size={16} /> ارسال</button></form></>}</section> : <div className="portal-card"><EmptyState title="گفت‌وگویی وجود ندارد" description="پس از ثبت سفارش، امکان ارسال پیام مرتبط با آن فراهم می‌شود." /></div>}
    <div className="portal-warning-note"><CircleHelp size={18} /><p>پاسخ خودکار یا ارسال پیام به اپراتور واقعی در این نسخه فعال نیست؛ پیام‌ها فقط در مرورگر ذخیره می‌شوند.</p></div>
  </>
}

function ProfilePage() {
  const initial = (() => { try { return JSON.parse(localStorage.getItem(profileKey) || '{"name":"مشتری دمو","email":"customer@example.com","phone":""}') as { name: string; email: string; phone: string } } catch { return { name: 'مشتری دمو', email: 'customer@example.com', phone: '' } } })()
  const [profile, setProfile] = useState(initial)
  const [saved, setSaved] = useState(false)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try { localStorage.setItem(profileKey, JSON.stringify(profile)); setSaved(true) } catch { setSaved(false) }
  }
  return <>
    <div className="portal-page-heading"><div><span className="eyebrow"><i className="eyebrow-dot" />اطلاعات حساب</span><h2>پروفایل مشتری</h2><p>اطلاعات نمایشی خود را در این مرورگر مدیریت کنید.</p></div></div>
    <section className="portal-card"><form className="portal-profile-form" onSubmit={submit}><label>نام نمایشی<input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label><label>ایمیل<input type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label><label>شماره تماس<input value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} placeholder="مثلاً ۰۹۱۲..." /></label><div className="portal-profile-note"><LockKeyhole size={17} /><span>این فرم حساب کاربری یا احراز هویت واقعی ایجاد نمی‌کند.</span></div><button className="button button-primary" type="submit">ذخیره تغییرات <Check size={16} /></button>{saved && <span className="portal-saved-note">تغییرات در این مرورگر ذخیره شد.</span>}</form></section>
  </>
}

export default function CustomerPortal({ pathname }: { pathname: string }) {
  const [orders, setOrders] = useState<DemoOrder[]>(() => getDemoOrders())
  const segments = pathname.split('/').filter(Boolean)
  const detailOrderId = segments[1] === 'orders' && segments[2] ? segments[2] : null
  const detailOrder = detailOrderId ? orders.find((order) => order.id === detailOrderId) : undefined
  const currentPath = detailOrderId ? '/account/orders' : pathname
  const activeItem = navigation.find((item) => item.href === currentPath) || navigation[0]
  const refresh = () => setOrders(getDemoOrders())
  const pageTitle = useMemo(() => activeItem.label, [activeItem.label])

  return <section className="portal-section"><div className="container">
    <div className="portal-topline"><div><span className="eyebrow"><i className="eyebrow-dot" />CUSTOMER WORKSPACE</span><h1>پنل مشتریان</h1><p>پیگیری سفارش، پروژه و ارتباط با استودیو در یک فضای یکپارچه.</p><small className="portal-storage-note">این پنل به احراز هویت یا سرور متصل نیست؛ اطلاعات نمایشی در LocalStorage همین مرورگر ذخیره می‌شوند.</small></div><span className="portal-demo-label"><Sparkles size={14} /> محیط نمایشی</span></div>
    <div className="portal-layout">
      <aside className="portal-sidebar"><div className="portal-user-card"><span className="portal-avatar"><UserRound size={23} /></span><div><strong>مشتری دمو</strong><small>حساب نمایشی</small></div><BadgeCheck size={17} /></div><nav className="portal-nav" aria-label="منوی پنل مشتری">{navigation.map((item) => { const Icon = item.icon; const active = item.href === currentPath; return <a href={item.href} className={active ? 'active' : ''} key={item.href}><Icon size={17} /><span>{item.label}</span>{active && <i />}</a> })}</nav><div className="portal-sidebar-help"><LifeBuoy size={18} /><strong>نیاز به راهنمایی دارید؟</strong><p>پرسش خود را از بخش پیام‌ها برای سفارش ثبت‌شده ارسال کنید.</p><a href="/account/messages">رفتن به پیام‌ها <ArrowUpLeft size={14} /></a></div><a className="portal-back-site" href="/"><ArrowUpLeft size={15} /> بازگشت به وب‌سایت</a></aside>
      <main className="portal-content" aria-label={pageTitle}>
        {pathname === '/account' && <Dashboard orders={orders} />}
        {pathname === '/account/estimates' && <EstimatesPage />}
        {pathname === '/account/orders' && <OrdersPage orders={orders} />}
        {detailOrderId && detailOrder && <OrderDetail order={detailOrder} onRefresh={refresh} />}
        {detailOrderId && !detailOrder && <div className="portal-card"><EmptyState title="سفارش پیدا نشد" description="ممکن است سفارش در این مرورگر ثبت نشده یا شناسه آن نادرست باشد." actionHref="/account/orders" actionLabel="بازگشت به سفارش‌ها" /></div>}
        {pathname === '/account/projects' && <ProjectsPage orders={orders} />}
        {pathname === '/account/contracts' && <ContractsPage orders={orders} />}
        {pathname === '/account/invoices' && <InvoicesPage orders={orders} onRefresh={refresh} />}
        {pathname === '/account/payments' && <PaymentsPage orders={orders} />}
        {pathname === '/account/files' && <FilesPage orders={orders} />}
        {pathname === '/account/messages' && <MessagesPage orders={orders} onRefresh={refresh} />}
        {pathname === '/account/profile' && <ProfilePage />}
      </main>
    </div>
  </div></section>
}
