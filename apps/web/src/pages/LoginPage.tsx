import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, KeyRound, RotateCcw, ShieldCheck, Smartphone } from 'lucide-react'
import { normalizeIranianMobile, toLatinDigits } from '@agency/shared'
import { useAuth } from '../auth/useAuth'
import { toApiError } from '../lib/api/client'
import { authApi } from '../lib/api/endpoints'

type Step = 'phone' | 'code'

function readRedirect(): string {
  const value = new URLSearchParams(window.location.search).get('redirect')
  if (value && value.startsWith('/') && !value.startsWith('//')) return value
  return ''
}

function homeForRole(user: { roleId: string; permissions: string[] }): string {
  return user.roleId === 'super-admin' || user.permissions.includes('orders') ? '/admin' : '/account'
}

export default function LoginPage() {
  const { status, user, isAdmin, login } = useAuth()
  const [redirect] = useState(readRedirect)
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('')
  const [normalizedPhone, setNormalizedPhone] = useState('')
  const [code, setCode] = useState('')
  const [devCode, setDevCode] = useState<string | null>(null)
  const [resendIn, setResendIn] = useState(0)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  useEffect(() => {
    if (status === 'authenticated' && user) {
      window.location.replace(redirect || homeForRole(user))
    }
  }, [status, user, redirect])

  useEffect(() => {
    if (resendIn <= 0) return
    const timer = window.setTimeout(() => setResendIn((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [resendIn])

  const requestCode = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault()
    const normalized = normalizeIranianMobile(phone)
    if (!normalized) {
      setError('شماره موبایل معتبر نیست. شماره را به شکل ۰۹۱۲۱۲۳۴۵۶۷ وارد کنید.')
      return
    }
    setPending(true)
    setError(null)
    try {
      const result = await authApi.requestOtp(normalized)
      setNormalizedPhone(normalized)
      setStep('code')
      setCode('')
      setDevCode(result.devCode ?? null)
      setResendIn(result.resendAfterSeconds)
      setInfo('کد تأیید شش‌رقمی به شماره شما ارسال شد.')
    } catch (requestError) {
      setError(toApiError(requestError).message)
    } finally {
      setPending(false)
    }
  }

  const verifyCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!/^\d{6}$/.test(code)) {
      setError('کد تأیید باید شش رقم باشد.')
      return
    }
    setPending(true)
    setError(null)
    try {
      const result = await authApi.verifyOtp(normalizedPhone, code)
      login(result)
      const admin = result.user.roleId === 'super-admin' || result.user.permissions.includes('orders')
      window.location.assign(redirect || (admin ? '/admin' : '/account'))
    } catch (verifyError) {
      setError(toApiError(verifyError).message)
      setPending(false)
    }
  }

  const changePhone = () => {
    setStep('phone')
    setCode('')
    setDevCode(null)
    setError(null)
    setInfo(null)
    setResendIn(0)
  }

  if (status === 'loading' || status === 'authenticated') {
    return (
      <section className="auth-page">
        <div className="container">
          <div className="auth-gate-card">
            <span className="auth-gate-spinner" aria-hidden="true" />
            <strong>در حال بررسی نشست شما...</strong>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="auth-page">
      <div className="container auth-layout">
        <div className="auth-copy">
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            ACCOUNT ACCESS
          </span>
          <h1>ورود امن با شماره موبایل</h1>
          <p>
            با ورود به پنل، سفارش‌ها، برآوردها، پیام‌ها و وضعیت پرداخت پروژه‌های خود را در یک فضای یکپارچه دنبال کنید.
            ورود با کد یک‌بارمصرف پیامکی انجام می‌شود و نیازی به رمز عبور نیست.
          </p>
          <ul className="auth-benefits">
            <li>
              <Smartphone size={17} />
              <span>کد تأیید شش‌رقمی با اعتبار محدود و محدودیت تعداد تلاش</span>
            </li>
            <li>
              <ShieldCheck size={17} />
              <span>دسترسی هر مشتری فقط به سفارش‌ها و برآوردهای خودش</span>
            </li>
            <li>
              <KeyRound size={17} />
              <span>نشست قابل خروج از همه دستگاه‌های متصل از طریق پنل</span>
            </li>
          </ul>
          {isAdmin && (
            <p className="auth-admin-hint">
              با حساب مدیر می‌توانید مستقیم وارد <a href="/admin">پنل مدیریت</a> شوید.
            </p>
          )}
        </div>

        <div className="auth-card">
          <span className="auth-card-icon">{step === 'phone' ? <Smartphone size={22} /> : <KeyRound size={22} />}</span>
          <h2>{step === 'phone' ? 'ورود یا ثبت‌نام' : 'کد تأیید را وارد کنید'}</h2>
          {step === 'phone' ? (
            <>
              <p className="auth-card-help">
                شماره موبایل خود را وارد کنید؛ اگر حساب ندارید، به‌صورت خودکار ساخته می‌شود.
              </p>
              <form className="auth-form" onSubmit={requestCode} noValidate>
                <label>
                  شماره موبایل
                  <input
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    inputMode="tel"
                    autoComplete="tel"
                    dir="ltr"
                    placeholder="09121234567"
                    autoFocus
                  />
                </label>
                {error && (
                  <p className="auth-error" role="alert">
                    {error}
                  </p>
                )}
                <button className="button button-primary auth-submit" type="submit" disabled={pending}>
                  {pending ? 'در حال ارسال کد...' : 'دریافت کد تأیید'}
                  <ArrowLeft size={16} />
                </button>
              </form>
            </>
          ) : (
            <>
              <p className="auth-card-help">
                کد تأیید به شماره <strong dir="ltr">{normalizedPhone}</strong> ارسال شد. کد تا دو دقیقه معتبر است.
              </p>
              {devCode && (
                <div className="auth-dev-code">
                  <span>
                    کد آزمایشی محیط توسعه: <strong dir="ltr">{devCode}</strong>
                  </span>
                  <button type="button" onClick={() => setCode(devCode)}>
                    درج خودکار
                  </button>
                </div>
              )}
              <form className="auth-form" onSubmit={verifyCode} noValidate>
                <label>
                  کد تأیید شش‌رقمی
                  <input
                    value={code}
                    onChange={(event) => setCode(toLatinDigits(event.target.value).replace(/\D/g, '').slice(0, 6))}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    dir="ltr"
                    placeholder="123456"
                    className="auth-code-input"
                    autoFocus
                  />
                </label>
                {info && !error && <p className="auth-info">{info}</p>}
                {error && (
                  <p className="auth-error" role="alert">
                    {error}
                  </p>
                )}
                <button
                  className="button button-primary auth-submit"
                  type="submit"
                  disabled={pending || code.length !== 6}
                >
                  {pending ? 'در حال بررسی کد...' : 'ورود به حساب'}
                  <ArrowLeft size={16} />
                </button>
              </form>
              <div className="auth-code-actions">
                <button type="button" onClick={() => void requestCode()} disabled={pending || resendIn > 0}>
                  <RotateCcw size={14} />
                  {resendIn > 0 ? `ارسال مجدد کد تا ${resendIn.toLocaleString('fa-IR')} ثانیه دیگر` : 'ارسال مجدد کد'}
                </button>
                <button type="button" onClick={changePhone}>
                  تغییر شماره موبایل
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
