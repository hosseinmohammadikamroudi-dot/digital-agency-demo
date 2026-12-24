import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, Home, RotateCcw } from 'lucide-react'

type ErrorBoundaryProps = { children: ReactNode; variant?: 'page' | 'section' }
type ErrorBoundaryState = { hasError: boolean; message: string }

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'خطای نامشخص',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled application error:', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    const section = this.props.variant === 'section'
    const Card = (
      <div className="error-boundary-card">
        <span className="error-boundary-icon">
          <AlertTriangle size={28} />
        </span>
        <span className="eyebrow">
          <i className="eyebrow-dot" />
          خطای غیرمنتظره
        </span>
        <h1>مشکلی در نمایش این صفحه پیش آمد.</h1>
        <p>
          می‌توانید صفحه را دوباره بارگذاری کنید یا به صفحه اصلی برگردید. اطلاعات حساب و سفارش‌های شما روی سرور محفوظ
          می‌مانند.
        </p>
        {this.state.message && (
          <code className="error-boundary-detail" dir="ltr">
            {this.state.message}
          </code>
        )}
        <div className="error-boundary-actions">
          <button type="button" className="button button-primary" onClick={() => window.location.reload()}>
            <RotateCcw size={16} /> بارگذاری دوباره
          </button>
          <a className="button button-outline" href="/">
            <Home size={16} /> صفحه اصلی
          </a>
        </div>
      </div>
    )
    if (section) {
      return (
        <section className="error-boundary error-boundary-section" role="alert">
          {Card}
        </section>
      )
    }
    return (
      <main className="error-boundary" role="alert">
        {Card}
      </main>
    )
  }
}
