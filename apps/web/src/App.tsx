import { useEffect, useState } from 'react'
import SiteHeader from './components/SiteHeader'
import SiteFooter from './components/SiteFooter'
import { AssistantWidget } from './components/PhaseSixTools'
import { RequireAdmin, RequireAuth } from './auth/guards'
import HomePage from './pages/HomePage'
import MarketingPages from './pages/MarketingPages'
import LoginPage from './pages/LoginPage'
import CustomerPortal from './pages/CustomerPortal'
import AdminPortal from './pages/AdminPortal'

function App() {
  const [isDark, setIsDark] = useState(() => {
    try {
      return window.localStorage.getItem('agency-theme') === 'dark'
    } catch {
      return false
    }
  })
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/'

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (themeColor) themeColor.content = isDark ? '#0c1728' : '#17365f'
    try {
      window.localStorage.setItem('agency-theme', isDark ? 'dark' : 'light')
    } catch {
      /* storage is optional */
    }
  }, [isDark])

  useEffect(() => {
    const pageNames: Record<string, string> = {
      '/': 'استودیو دیجیتال | از ایده تا رشد آنلاین',
      '/services': 'خدمات دیجیتال | استودیو دیجیتال',
      '/portfolio': 'نمونه‌کارهای مفهومی | استودیو دیجیتال',
      '/pricing': 'تعرفه خدمات | استودیو دیجیتال',
      '/estimate': 'شروع برآورد پروژه | استودیو دیجیتال',
      '/process': 'فرایند همکاری | استودیو دیجیتال',
      '/about': 'درباره ما | استودیو دیجیتال',
      '/blog': 'وبلاگ و راهنما | استودیو دیجیتال',
      '/faq': 'پرسش‌های متداول | استودیو دیجیتال',
      '/contact': 'تماس با ما | استودیو دیجیتال',
      '/login': 'ورود به حساب | استودیو دیجیتال',
      '/account': 'پنل مشتریان | استودیو دیجیتال',
      '/account/estimates': 'برآوردهای من | استودیو دیجیتال',
      '/account/orders': 'سفارش‌های من | استودیو دیجیتال',
      '/account/projects': 'پروژه‌های من | استودیو دیجیتال',
      '/account/contracts': 'قراردادها | استودیو دیجیتال',
      '/account/invoices': 'فاکتورهای من | استودیو دیجیتال',
      '/account/payments': 'پرداخت‌های من | استودیو دیجیتال',
      '/account/files': 'فایل‌های من | استودیو دیجیتال',
      '/account/messages': 'پیام‌های من | استودیو دیجیتال',
      '/account/profile': 'پروفایل مشتری | استودیو دیجیتال',
      '/admin': 'داشبورد مدیریت | استودیو دیجیتال',
      '/admin/customers': 'مدیریت مشتریان | استودیو دیجیتال',
      '/admin/orders': 'مدیریت سفارش‌ها | استودیو دیجیتال',
      '/admin/projects': 'مدیریت پروژه‌ها | استودیو دیجیتال',
      '/admin/contracts': 'مدیریت قراردادها | استودیو دیجیتال',
      '/admin/invoices': 'مدیریت فاکتورها | استودیو دیجیتال',
      '/admin/services': 'مدیریت خدمات | استودیو دیجیتال',
      '/admin/pricing': 'مدیریت تعرفه‌ها | استودیو دیجیتال',
      '/admin/wizard': 'فرم‌ساز ویزارد | استودیو دیجیتال',
      '/admin/content': 'مدیریت محتوا | استودیو دیجیتال',
      '/admin/roles': 'نقش‌ها و دسترسی‌ها | استودیو دیجیتال',
      '/admin/users': 'مدیریت کاربران | استودیو دیجیتال',
      '/admin/settings': 'تنظیمات مدیریت | استودیو دیجیتال',
    }
    document.title =
      pageNames[pathname] ||
      (pathname.startsWith('/account/orders/')
        ? 'جزئیات سفارش | استودیو دیجیتال'
        : pathname.startsWith('/services/')
          ? 'جزئیات خدمات | استودیو دیجیتال'
          : pathname.startsWith('/portfolio/')
            ? 'جزئیات نمونه‌کار | استودیو دیجیتال'
            : pathname.startsWith('/blog/')
              ? 'مقاله آموزشی | استودیو دیجیتال'
              : pathname.startsWith('/contracts/verify/')
                ? 'اعتبارسنجی قرارداد | استودیو دیجیتال'
                : pathname.startsWith('/admin')
                  ? 'پنل مدیریت | استودیو دیجیتال'
                  : 'صفحه پیدا نشد | استودیو دیجیتال')
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (description)
      description.content =
        pathname === '/'
          ? 'از طراحی اختصاصی وب‌سایت تا سئو و بازاریابی دیجیتال؛ مسیر رشد آنلاین کسب‌وکار شما از اینجا شروع می‌شود.'
          : 'خدمات طراحی وب‌سایت، UI/UX، سئو، تولید محتوا و بازاریابی دیجیتال با فرایند روشن و پیشنهاد متناسب با نیاز پروژه.'
  }, [pathname])

  useEffect(() => {
    if (window.location.hash) {
      const target = document.querySelector(window.location.hash)
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [pathname])

  return (
    <div className="app-shell" id="home">
      <a className="skip-to-content" href="#main-content">
        رفتن به محتوای اصلی
      </a>
      {pathname.startsWith('/admin') ? (
        <RequireAdmin>
          <AdminPortal pathname={pathname} isDark={isDark} onToggleTheme={() => setIsDark((value) => !value)} />
        </RequireAdmin>
      ) : (
        <>
          <SiteHeader isDark={isDark} onToggleTheme={() => setIsDark((value) => !value)} />
          <main id="main-content">
            {pathname === '/' ? (
              <HomePage />
            ) : pathname === '/login' ? (
              <LoginPage />
            ) : pathname.startsWith('/account') ? (
              <RequireAuth>
                <CustomerPortal pathname={pathname} />
              </RequireAuth>
            ) : (
              <MarketingPages pathname={pathname} />
            )}
          </main>
          <SiteFooter />
        </>
      )}
      <AssistantWidget />
    </div>
  )
}

export default App
