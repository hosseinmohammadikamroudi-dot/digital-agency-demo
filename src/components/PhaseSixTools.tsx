import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowUpLeft, Bell, Bot, Check, CheckCheck, FileText,
  MessageCircle, Search, Send, Sparkles, X,
} from 'lucide-react'
import { formatDate, getDemoOrders, getOrderStatusLabel, type DemoOrder } from '../data/demoStore'

type SearchEntry = {
  title: string
  description: string
  href: string
  keywords: string
}

const searchEntries: SearchEntry[] = [
  { title: 'صفحه اصلی', description: 'معرفی استودیو و خدمات اصلی', href: '/', keywords: 'خانه شروع معرفی' },
  { title: 'خدمات دیجیتال', description: 'مرور همه خدمات قابل سفارش', href: '/services', keywords: 'خدمات سرویس ها فهرست' },
  { title: 'طراحی و توسعه وب‌سایت', description: 'طراحی اختصاصی، فروشگاهی و سامانه‌ها', href: '/services/web-design', keywords: 'طراحی سایت وب فروشگاه' },
  { title: 'طراحی UI/UX', description: 'تجربه کاربری و طراحی رابط', href: '/services/ui-ux', keywords: 'رابط تجربه کاربری ui ux' },
  { title: 'خدمات سئو', description: 'سئوی فنی، داخلی و استراتژی محتوا', href: '/services/seo', keywords: 'seo گوگل بهینه سازی' },
  { title: 'تولید محتوا', description: 'محتوای صفحات، محصولات و مقاله‌ها', href: '/services/content', keywords: 'مقاله محتوا نوشتن' },
  { title: 'بازاریابی دیجیتال', description: 'کمپین، کانال‌های بازاریابی و بهینه‌سازی تبدیل', href: '/services/marketing', keywords: 'دیجیتال مارکتینگ تبلیغات کمپین' },
  { title: 'آموزش و انتقال دانش', description: 'آموزش مدیریت و نگهداری وب‌سایت', href: '/services/training', keywords: 'آموزش مدیریت پنل' },
  { title: 'نمونه‌کارها', description: 'مشاهده پروژه‌های مفهومی', href: '/portfolio', keywords: 'نمونه کار پروژه پورتفولیو' },
  { title: 'تعرفه‌ها و پلن‌ها', description: 'مقایسه بسته‌های پیشنهادی', href: '/pricing', keywords: 'قیمت تعرفه هزینه پلن' },
  { title: 'برآورد هزینه و ثبت درخواست', description: 'انتخاب چند خدمت و محاسبه برآورد', href: '/estimate', keywords: 'برآورد سفارش ماشین حساب هزینه' },
  { title: 'فرایند همکاری', description: 'مراحل اجرای پروژه از نیازسنجی تا تحویل', href: '/process', keywords: 'مراحل زمان بندی فرایند' },
  { title: 'وبلاگ و راهنما', description: 'مقاله‌ها و راهنمای انتخاب خدمات', href: '/blog', keywords: 'وبلاگ آموزش مقاله' },
  { title: 'پرسش‌های متداول', description: 'پاسخ پرسش‌های پرتکرار', href: '/faq', keywords: 'سؤالات سوالات پاسخ faq' },
  { title: 'درباره مجموعه', description: 'رویکرد، ارزش‌ها و شیوه همکاری', href: '/about', keywords: 'درباره ما استودیو' },
  { title: 'تماس با ما', description: 'راه‌های ارتباط و ثبت پیام', href: '/contact', keywords: 'تماس ارتباط مشاوره' },
  { title: 'پنل مشتری', description: 'پیگیری سفارش‌ها و پروژه‌ها', href: '/account', keywords: 'مشتری حساب کاربری پیگیری' },
  { title: 'سفارش‌های من', description: 'وضعیت و جزئیات سفارش‌های ثبت‌شده', href: '/account/orders', keywords: 'سفارش وضعیت شناسه' },
  { title: 'پنل مدیریت', description: 'داشبورد و مدیریت عملیات نمایشی', href: '/admin', keywords: 'مدیریت ادمین مدیر dashboard' },
]

function QuickSearch() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const results = useMemo(() => {
    const value = query.trim().toLocaleLowerCase('fa-IR')
    if (!value) return searchEntries.slice(0, 7)
    return searchEntries.filter((entry) => `${entry.title} ${entry.description} ${entry.keywords}`.toLocaleLowerCase('fa-IR').includes(value)).slice(0, 9)
  }, [query])

  useEffect(() => {
    const onGlobalKey = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(true)
      }
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onGlobalKey)
    return () => window.removeEventListener('keydown', onGlobalKey)
  }, [])

  useEffect(() => {
    if (open) {
      setActiveIndex(0)
      window.setTimeout(() => inputRef.current?.focus(), 20)
    } else {
      setQuery('')
    }
  }, [open])

  const goTo = (href: string) => {
    setOpen(false)
    window.location.href = href
  }

  const handleInputKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => Math.min(index + 1, Math.max(0, results.length - 1)))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(0, index - 1))
    } else if (event.key === 'Enter' && results[activeIndex]) {
      event.preventDefault()
      goTo(results[activeIndex].href)
    }
  }

  return <>
    <button className="phase-tool-trigger" type="button" aria-label="جست‌وجوی سریع" title="جست‌وجو (Ctrl + K)" aria-expanded={open} onClick={() => setOpen(true)}>
      <Search size={17} /><span className="phase-tool-label">جست‌وجو</span>
      <kbd>Ctrl K</kbd>
    </button>
    {open && createPortal(<div className="phase-search-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false) }}>
      <section className="phase-search-dialog" role="dialog" aria-modal="true" aria-label="جست‌وجوی صفحات سایت">
        <div className="phase-search-input-row"><Search size={19} /><input ref={inputRef} value={query} onChange={(event) => { setQuery(event.target.value); setActiveIndex(0) }} onKeyDown={handleInputKey} placeholder="نام صفحه، خدمت یا موضوع را بنویسید..." aria-label="عبارت جست‌وجو" /><button type="button" className="phase-search-escape" onClick={() => setOpen(false)}>Esc</button></div>
        <div className="phase-search-meta"><span>{query ? 'نتایج جست‌وجو' : 'دسترسی سریع'}</span><small>{results.length.toLocaleString('fa-IR')} نتیجه</small></div>
        <div className="phase-search-results">
          {results.map((entry, index) => <button type="button" key={entry.href} className={`phase-search-result ${activeIndex === index ? 'active' : ''}`} onMouseEnter={() => setActiveIndex(index)} onClick={() => goTo(entry.href)}>
            <span className="phase-search-result-icon"><FileText size={17} /></span><span><strong>{entry.title}</strong><small>{entry.description}</small></span><ArrowUpLeft size={15} />
          </button>)}
          {!results.length && <div className="phase-tool-empty"><Search size={23} /><strong>نتیجه‌ای پیدا نشد</strong><span>عبارت دیگری را امتحان کنید.</span></div>}
        </div>
        <div className="phase-search-foot"><span><kbd>↑</kbd><kbd>↓</kbd> حرکت</span><span><kbd>Enter</kbd> بازکردن</span><span><kbd>Esc</kbd> بستن</span></div>
      </section>
    </div>, document.body)}
  </>
}

type DemoNotification = {
  id: string
  title: string
  body: string
  createdAt: string
  href: string
  type: 'order' | 'status' | 'message' | 'payment'
}

const readKey = 'agency-demo-notifications-read'

function getReadIds(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(readKey) || '[]')
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

function makeNotifications(orders: DemoOrder[]): DemoNotification[] {
  const notifications: DemoNotification[] = []
  for (const order of orders) {
    notifications.push({
      id: `order:${order.id}`,
      title: 'درخواست جدید ثبت شد',
      body: `${order.title} · شناسه ${order.id}`,
      createdAt: order.createdAt,
      href: `/account/orders/${order.id}`,
      type: 'order',
    })
    if (order.status !== 'submitted') {
      notifications.push({
        id: `status:${order.id}:${order.status}`,
        title: 'وضعیت سفارش به‌روزرسانی شد',
        body: `${order.title} اکنون «${getOrderStatusLabel(order.status)}» است.`,
        createdAt: order.updatedAt,
        href: `/account/orders/${order.id}`,
        type: 'status',
      })
    }
    const latestAgencyMessage = [...order.messages].reverse().find((message) => message.sender === 'agency')
    if (latestAgencyMessage) {
      notifications.push({
        id: `message:${latestAgencyMessage.id}`,
        title: 'پیام جدید از استودیو',
        body: latestAgencyMessage.body,
        createdAt: latestAgencyMessage.createdAt,
        href: '/account/messages',
        type: 'message',
      })
    }
    for (const payment of order.payments) {
      notifications.push({
        id: `payment:${payment.id}`,
        title: 'پرداخت آزمایشی ثبت شد',
        body: `${order.title} · ${payment.amount.toLocaleString('fa-IR')} تومان`,
        createdAt: payment.createdAt,
        href: '/account/payments',
        type: 'payment',
      })
    }
  }
  return notifications.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30)
}

function NotificationCenter() {
  const [open, setOpen] = useState(false)
  const [orders, setOrders] = useState<DemoOrder[]>(() => getDemoOrders())
  const [readIds, setReadIds] = useState<string[]>(() => getReadIds())
  const rootRef = useRef<HTMLDivElement>(null)
  const notifications = useMemo(() => makeNotifications(orders), [orders])
  const unreadCount = notifications.filter((item) => !readIds.includes(item.id)).length

  useEffect(() => {
    const refresh = () => setOrders(getDemoOrders())
    const onStorage = (event: StorageEvent) => { if (!event.key || event.key === 'agency-demo-orders') refresh() }
    window.addEventListener('agency-demo-data-changed', refresh)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('agency-demo-data-changed', refresh)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    const onEscape = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onOutsidePointer)
    window.addEventListener('keydown', onEscape)
    return () => {
      document.removeEventListener('pointerdown', onOutsidePointer)
      window.removeEventListener('keydown', onEscape)
    }
  }, [open])

  const markRead = (id: string) => {
    const next = [...new Set([...readIds, id])]
    setReadIds(next)
    try { window.localStorage.setItem(readKey, JSON.stringify(next)) } catch { /* local storage is optional */ }
  }
  const markAllRead = () => {
    const next = [...new Set([...readIds, ...notifications.map((item) => item.id)])]
    setReadIds(next)
    try { window.localStorage.setItem(readKey, JSON.stringify(next)) } catch { /* local storage is optional */ }
  }

  return <div ref={rootRef} className="phase-tool-wrap">
    <button type="button" className="phase-tool-trigger phase-notification-trigger" aria-label={`اعلان‌ها، ${unreadCount} خوانده‌نشده`} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      <Bell size={17} /><span className="phase-tool-label">اعلان‌ها</span>{unreadCount > 0 && <i>{Math.min(unreadCount, 9).toLocaleString('fa-IR')}{unreadCount > 9 ? '+' : ''}</i>}
    </button>
    {open && <section className="phase-notification-panel" aria-label="مرکز اعلان‌ها">
        <div className="phase-panel-heading"><div><strong>مرکز اعلان‌ها</strong><small>{unreadCount.toLocaleString('fa-IR')} اعلان خوانده‌نشده</small></div><button type="button" onClick={markAllRead} disabled={!unreadCount} title="خواندن همه اعلان‌ها"><CheckCheck size={17} /></button></div>
        <div className="phase-notification-list">
          {notifications.map((item) => <a key={item.id} href={item.href} className={`phase-notification-item ${readIds.includes(item.id) ? 'is-read' : ''}`} onClick={() => markRead(item.id)}>
            <span className={`phase-notification-icon ${item.type}`}>{item.type === 'message' ? <MessageCircle size={16} /> : item.type === 'payment' ? <Check size={16} /> : item.type === 'status' ? <Sparkles size={16} /> : <Bell size={16} />}</span>
            <span className="phase-notification-copy"><strong>{item.title}</strong><small>{item.body}</small><time>{formatDate(item.createdAt)}</time></span>
            {!readIds.includes(item.id) && <i className="phase-unread-dot" />}
          </a>)}
          {!notifications.length && <div className="phase-tool-empty"><Bell size={23} /><strong>اعلان تازه‌ای وجود ندارد</strong><span>با ثبت سفارش یا به‌روزرسانی وضعیت، اعلان‌ها اینجا نمایش داده می‌شوند.</span></div>}
        </div>
        <div className="phase-panel-foot">اعلان‌ها از داده‌های نمایشی همین مرورگر ساخته می‌شوند.</div>
      </section>}
  </div>
}

export function PhaseSixQuickTools() {
  return <div className="phase-six-quick-tools"><QuickSearch /><NotificationCenter /></div>
}

type ChatMessage = {
  id: string
  role: 'assistant' | 'user'
  text: string
  href?: string
  linkLabel?: string
}

function getAssistantReply(question: string): Omit<ChatMessage, 'id' | 'role'> {
  const value = question.toLocaleLowerCase('fa-IR')
  if (/قیمت|هزینه|تعرفه|بودجه|برآورد/.test(value)) {
    return { text: 'هزینه بر اساس نوع خدمات، امکانات، حجم کار و سطح پیچیدگی محاسبه می‌شود. در ویزارد می‌توانید چند خدمت را هم‌زمان انتخاب کنید و یک برآورد نمونه ببینید. مبلغ‌ها در این نسخه نمایشی هستند.', href: '/estimate', linkLabel: 'شروع برآورد هزینه' }
  }
  if (/سئو|گوگل|رتبه|کلمه کلیدی/.test(value)) {
    return { text: 'خدمات سئو شامل بررسی فنی، بهینه‌سازی داخلی، ساختار محتوا و برنامه پایش است. رتبه مشخصی در گوگل تضمین نمی‌شود؛ نتیجه به رقابت و شرایط سایت بستگی دارد.', href: '/services/seo', linkLabel: 'مشاهده خدمات سئو' }
  }
  if (/نمونه.?کار|پروژه.?های قبلی|پورتفولیو/.test(value)) {
    return { text: 'در بخش نمونه‌کارها چند پروژه مفهومی برای نمایش سبک و قابلیت‌ها قرار دارد. این موارد سوابق واقعی مشتریان نیستند و با برچسب Concept مشخص شده‌اند.', href: '/portfolio', linkLabel: 'دیدن نمونه‌کارها' }
  }
  if (/سفارش|پیگیری|وضعیت پروژه|پنل مشتری/.test(value)) {
    return { text: 'برای پیگیری سفارش‌های ثبت‌شده در همین مرورگر، پنل مشتری را باز کنید. سفارش‌های نسخه دمو به سرور ارسال نمی‌شوند.', href: '/account/orders', linkLabel: 'رفتن به سفارش‌های من' }
  }
  if (/پشتیبانی|نگهداری|آپدیت|بروزرسانی/.test(value)) {
    return { text: 'پشتیبانی می‌تواند شامل به‌روزرسانی، پشتیبان‌گیری، پایش و رفع خطا باشد. سطح و زمان پاسخ‌گویی باید در پیشنهاد و قرارداد نهایی مشخص شود.', href: '/services/support', linkLabel: 'مشاهده خدمات پشتیبانی' }
  }
  if (/طراحی|فروشگاه|وب.?سایت|سایت/.test(value)) {
    return { text: 'برای طراحی سایت می‌توان نوع پروژه، ساختار صفحات، نقش‌های کاربری، پرداخت، اتصال API و امکانات تکمیلی را در برآورد مشخص کرد.', href: '/services/web-design', linkLabel: 'جزئیات طراحی سایت' }
  }
  if (/قسط|اقساط|پرداخت/.test(value)) {
    return { text: 'در نسخه نمایشی، امکان مشاهده سناریوی اقساط و ثبت پرداخت آزمایشی وجود دارد. شرایط پرداخت واقعی باید متناسب با قرارداد نهایی تعیین شود.', href: '/pricing', linkLabel: 'مشاهده پلن‌ها' }
  }
  if (/خدمات|چه کار|چه کاری|کمک/.test(value)) {
    return { text: 'خدمات مجموعه شامل طراحی و توسعه سایت، UI/UX، سئو، تولید محتوا، بازاریابی دیجیتال، پشتیبانی و آموزش است.', href: '/services', linkLabel: 'مرور همه خدمات' }
  }
  return { text: 'می‌توانم درباره خدمات، قیمت‌گذاری نمایشی، فرایند همکاری و پیگیری سفارش راهنمایی کنم. برای نیازهای خاص‌تر، از راه ارتباطی زیر استفاده کنید.', href: '/contact', linkLabel: 'ارتباط با مجموعه' }
}

const quickQuestions = ['هزینه طراحی سایت چطور محاسبه می‌شود؟', 'چه خدماتی ارائه می‌کنید؟', 'نمونه‌کارها را ببینم', 'چطور سفارشم را پیگیری کنم؟']

export function AssistantWidget() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: 'welcome', role: 'assistant', text: 'سلام! من راهنمای نمایشی استودیو هستم. درباره خدمات، برآورد هزینه یا فرایند همکاری سؤال دارید؟' }])
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
      inputRef.current?.focus()
    }
  }, [open, messages])

  const send = (value: string) => {
    const question = value.trim()
    if (!question) return
    const answer = getAssistantReply(question)
    setMessages((items) => [...items, { id: `user-${Date.now()}`, role: 'user', text: question }, { id: `answer-${Date.now()}`, role: 'assistant', ...answer }])
    setDraft('')
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    send(draft)
  }

  return createPortal(<div className="phase-assistant-root">
    {open && <section className="phase-assistant-panel" aria-label="گفت‌وگو با راهنمای استودیو">
      <header className="phase-assistant-header"><span className="phase-assistant-avatar"><Bot size={20} /></span><span><strong>راهنمای استودیو</strong><small><i /> پاسخ‌گوی نمایشی</small></span><button type="button" aria-label="بستن گفت‌وگو" onClick={() => setOpen(false)}><X size={18} /></button></header>
      <div className="phase-assistant-messages" ref={listRef} aria-live="polite">
        {messages.map((message) => <article key={message.id} className={`phase-chat-bubble ${message.role}`}><p>{message.text}</p>{message.href && <a href={message.href}>{message.linkLabel || 'مشاهده جزئیات'} <ArrowUpLeft size={13} /></a>}</article>)}
        {messages.length === 1 && <div className="phase-quick-questions">{quickQuestions.map((question) => <button key={question} type="button" onClick={() => send(question)}>{question}</button>)}</div>}
      </div>
      <form className="phase-assistant-form" onSubmit={onSubmit}><input ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="سؤال خود را بنویسید..." aria-label="متن پیام" /><button type="submit" disabled={!draft.trim()} aria-label="ارسال پیام"><Send size={17} /></button></form>
      <div className="phase-assistant-disclaimer"><Sparkles size={12} /> پاسخ‌ها از قواعد نمایشی ساخته می‌شوند؛ هوش مصنوعی واقعی متصل نیست.</div>
    </section>}
    <button className={`phase-assistant-launcher ${open ? 'is-open' : ''}`} type="button" aria-label={open ? 'بستن راهنمای هوشمند' : 'گفت‌وگو با راهنمای هوشمند'} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      {open ? <X size={22} /> : <><MessageCircle size={21} /><span>راهنمای آنلاین</span></>}
    </button>
  </div>, document.body)
}
