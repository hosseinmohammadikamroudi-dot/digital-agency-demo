import { lazy, Suspense, useEffect, useState } from 'react'
import SiteHeader from './components/SiteHeader'
import SiteFooter from './components/SiteFooter'
import { AssistantWidget } from './components/PhaseSixTools'
import ErrorBoundary from './components/ErrorBoundary'
import { RequireAdmin, RequireAuth } from './auth/guards'
import { getStaticSeo } from './data/seo'
import { useSeo } from './hooks/useSeo'

const HomePage = lazy(() => import('./pages/HomePage'))
const MarketingPages = lazy(() => import('./pages/MarketingPages'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const CustomerPortal = lazy(() => import('./pages/CustomerPortal'))
const AdminPortal = lazy(() => import('./pages/AdminPortal'))

function RouteLoading({ label = 'در حال بارگذاری صفحه...' }: { label?: string }) {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      <span className="auth-gate-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

function App() {
  const [isDark, setIsDark] = useState(() => {
    try {
      return window.localStorage.getItem('agency-theme') === 'dark'
    } catch {
      return false
    }
  })
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/'
  const baseUrl = ((import.meta.env.VITE_WEB_URL as string | undefined)?.trim() || window.location.origin).replace(
    /\/+$/,
    '',
  )

  useSeo(getStaticSeo(pathname, baseUrl))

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
          <ErrorBoundary key={pathname} variant="section">
            <Suspense fallback={<RouteLoading label="در حال بارگذاری پنل مدیریت..." />}>
              <AdminPortal pathname={pathname} isDark={isDark} onToggleTheme={() => setIsDark((value) => !value)} />
            </Suspense>
          </ErrorBoundary>
        </RequireAdmin>
      ) : (
        <>
          <SiteHeader isDark={isDark} onToggleTheme={() => setIsDark((value) => !value)} />
          <main id="main-content">
            <ErrorBoundary key={pathname} variant="section">
              <Suspense fallback={<RouteLoading />}>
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
              </Suspense>
            </ErrorBoundary>
          </main>
          <SiteFooter />
        </>
      )}
      <AssistantWidget />
    </div>
  )
}

export default App
