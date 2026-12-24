import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpLeft, FileText, Search } from 'lucide-react'
import { DEFAULT_SERVICES } from '@agency/shared'
import { toMarketingServices } from '../../data/siteContent'
import { useCatalog } from '../../hooks/useCatalog'
import { useFocusTrap } from '../../hooks/useFocusTrap'

type SearchEntry = {
  title: string
  description: string
  href: string
  keywords: string
}

const baseSearchEntries: SearchEntry[] = [
  { title: 'صفحه اصلی', description: 'معرفی استودیو و خدمات اصلی', href: '/', keywords: 'خانه شروع معرفی' },
  {
    title: 'خدمات دیجیتال',
    description: 'مرور همه خدمات قابل سفارش',
    href: '/services',
    keywords: 'خدمات سرویس ها فهرست',
  },
  {
    title: 'نمونه‌کارها',
    description: 'مشاهده پروژه‌های مفهومی',
    href: '/portfolio',
    keywords: 'نمونه کار پروژه پورتفولیو',
  },
  {
    title: 'تعرفه‌ها و پلن‌ها',
    description: 'مقایسه بسته‌های پیشنهادی',
    href: '/pricing',
    keywords: 'قیمت تعرفه هزینه پلن',
  },
  {
    title: 'برآورد هزینه و ثبت درخواست',
    description: 'انتخاب چند خدمت و محاسبه برآورد',
    href: '/estimate',
    keywords: 'برآورد سفارش ماشین حساب هزینه',
  },
  {
    title: 'فرایند همکاری',
    description: 'مراحل اجرای پروژه از نیازسنجی تا تحویل',
    href: '/process',
    keywords: 'مراحل زمان بندی فرایند',
  },
  {
    title: 'وبلاگ و راهنما',
    description: 'مقاله‌ها و راهنمای انتخاب خدمات',
    href: '/blog',
    keywords: 'وبلاگ آموزش مقاله',
  },
  { title: 'پرسش‌های متداول', description: 'پاسخ پرسش‌های پرتکرار', href: '/faq', keywords: 'سؤالات سوالات پاسخ faq' },
  {
    title: 'درباره مجموعه',
    description: 'رویکرد، ارزش‌ها و شیوه همکاری',
    href: '/about',
    keywords: 'درباره ما استودیو',
  },
  { title: 'تماس با ما', description: 'راه‌های ارتباط و ثبت پیام', href: '/contact', keywords: 'تماس ارتباط مشاوره' },
  {
    title: 'پنل مشتری',
    description: 'پیگیری سفارش‌ها و پروژه‌ها',
    href: '/account',
    keywords: 'مشتری حساب کاربری پیگیری',
  },
  {
    title: 'سفارش‌های من',
    description: 'وضعیت و جزئیات سفارش‌های ثبت‌شده',
    href: '/account/orders',
    keywords: 'سفارش وضعیت شناسه',
  },
  {
    title: 'پنل مدیریت',
    description: 'داشبورد و مدیریت سفارش‌ها و مشتریان',
    href: '/admin',
    keywords: 'مدیریت ادمین مدیر dashboard',
  },
]

export default function QuickSearch() {
  const catalogQuery = useCatalog()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const dialogId = useId()
  const dialogRef = useFocusTrap<HTMLElement>(open, () => setOpen(false), { initialFocusRef: inputRef })

  const searchEntries = useMemo<SearchEntry[]>(() => {
    const catalogServices = toMarketingServices(catalogQuery.data ? catalogQuery.data.services : DEFAULT_SERVICES)
    const serviceEntries: SearchEntry[] = catalogServices.map((service) => ({
      title: service.title,
      description: service.summary,
      href: `/services/${service.id}`,
      keywords: `${service.shortTitle} ${service.tag} ${service.cardTag} ${service.id}`,
    }))
    return [...baseSearchEntries.slice(0, 2), ...serviceEntries, ...baseSearchEntries.slice(2)]
  }, [catalogQuery.data])

  const results = useMemo(() => {
    const value = query.trim().toLocaleLowerCase('fa-IR')
    if (!value) return searchEntries.slice(0, 7)
    return searchEntries
      .filter((entry) =>
        `${entry.title} ${entry.description} ${entry.keywords}`.toLocaleLowerCase('fa-IR').includes(value),
      )
      .slice(0, 9)
  }, [query, searchEntries])

  const openSearch = () => {
    setQuery('')
    setActiveIndex(0)
    setOpen(true)
  }
  const closeSearch = () => setOpen(false)

  useEffect(() => {
    const onGlobalKey = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setQuery('')
        setActiveIndex(0)
        setOpen(true)
      }
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onGlobalKey)
    return () => window.removeEventListener('keydown', onGlobalKey)
  }, [])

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

  return (
    <>
      <button
        className="phase-tool-trigger"
        type="button"
        aria-label="جست‌وجوی سریع"
        title="جست‌وجو (Ctrl + K)"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        onClick={openSearch}
      >
        <Search size={17} />
        <span className="phase-tool-label">جست‌وجو</span>
        <kbd>Ctrl K</kbd>
      </button>
      {open &&
        createPortal(
          <div
            className="phase-search-overlay"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeSearch()
            }}
          >
            <section
              ref={dialogRef}
              id={dialogId}
              className="phase-search-dialog"
              role="dialog"
              aria-modal="true"
              aria-label="جست‌وجوی صفحات سایت"
            >
              <div className="phase-search-input-row">
                <Search size={19} />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value)
                    setActiveIndex(0)
                  }}
                  onKeyDown={handleInputKey}
                  placeholder="نام صفحه، خدمت یا موضوع را بنویسید..."
                  aria-label="عبارت جست‌وجو"
                  role="combobox"
                  aria-expanded={results.length > 0}
                  aria-controls={`${dialogId}-results`}
                  aria-autocomplete="list"
                />
                <button type="button" className="phase-search-escape" onClick={closeSearch}>
                  Esc
                </button>
              </div>
              <div className="phase-search-meta">
                <span>{query ? 'نتایج جست‌وجو' : 'دسترسی سریع'}</span>
                <small>{results.length.toLocaleString('fa-IR')} نتیجه</small>
              </div>
              <div
                className="phase-search-results"
                id={`${dialogId}-results`}
                role="listbox"
                aria-label="نتایج جست‌وجو"
              >
                {results.map((entry, index) => (
                  <button
                    type="button"
                    key={entry.href}
                    role="option"
                    aria-selected={activeIndex === index}
                    className={`phase-search-result ${activeIndex === index ? 'active' : ''}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => goTo(entry.href)}
                  >
                    <span className="phase-search-result-icon">
                      <FileText size={17} />
                    </span>
                    <span>
                      <strong>{entry.title}</strong>
                      <small>{entry.description}</small>
                    </span>
                    <ArrowUpLeft size={15} />
                  </button>
                ))}
                {!results.length && (
                  <div className="phase-tool-empty">
                    <Search size={23} />
                    <strong>نتیجه‌ای پیدا نشد</strong>
                    <span>عبارت دیگری را امتحان کنید.</span>
                  </div>
                )}
              </div>
              <div className="phase-search-foot">
                <span>
                  <kbd>↑</kbd>
                  <kbd>↓</kbd> حرکت
                </span>
                <span>
                  <kbd>Enter</kbd> بازکردن
                </span>
                <span>
                  <kbd>Esc</kbd> بستن
                </span>
              </div>
            </section>
          </div>,
          document.body,
        )}
    </>
  )
}
