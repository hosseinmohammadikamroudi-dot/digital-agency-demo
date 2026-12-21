import { useEffect, type ReactNode } from 'react'
import { ShieldAlert, UserRound } from 'lucide-react'
import { useAuth } from './useAuth'

function currentLocation(): string {
  return window.location.pathname + window.location.search
}

export function AuthLoading({ label = 'در حال بررسی نشست شما...' }: { label?: string }) {
  return (
    <div className="auth-gate">
      <div className="auth-gate-card">
        <span className="auth-gate-spinner" aria-hidden="true" />
        <strong>{label}</strong>
      </div>
    </div>
  )
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth()

  useEffect(() => {
    if (status === 'anonymous') {
      window.location.replace(`/login?redirect=${encodeURIComponent(currentLocation())}`)
    }
  }, [status])

  if (status === 'loading') return <AuthLoading />
  if (status === 'anonymous') return null
  return <>{children}</>
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { status, isAdmin } = useAuth()

  useEffect(() => {
    if (status === 'anonymous') {
      window.location.replace(`/login?redirect=${encodeURIComponent(currentLocation())}`)
    }
  }, [status])

  if (status === 'loading') return <AuthLoading label="در حال بررسی دسترسی مدیریت..." />
  if (status === 'anonymous') return null

  if (!isAdmin) {
    return (
      <section className="portal-section">
        <div className="container">
          <div className="auth-denied">
            <span>
              <ShieldAlert size={28} />
            </span>
            <h1>دسترسی مدیریت ندارید</h1>
            <p>
              حساب شما مجوز دسترسی به بخش مدیریت را ندارد. برای ورود به پنل مدیریت با حساب دارای دسترسی مناسب وارد شوید
              یا به پنل مشتری برگردید.
            </p>
            <div className="auth-denied-actions">
              <a className="button button-primary" href="/account">
                <UserRound size={16} /> رفتن به پنل مشتری
              </a>
              <a className="button button-outline" href="/login?redirect=%2Fadmin">
                ورود با حساب مدیر
              </a>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return <>{children}</>
}
