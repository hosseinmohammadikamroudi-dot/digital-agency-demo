import { useState, type FormEvent } from 'react'
import { AlertCircle, Check, LockKeyhole } from 'lucide-react'
import { useAuth } from '../../auth/useAuth'
import { toApiError } from '../../lib/api/client'

export default function ProfilePage() {
  const { user, updateProfile } = useAuth()
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [pending, setPending] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPending(true)
    setSaved(false)
    setError(null)
    try {
      await updateProfile({ fullName: fullName.trim() || null, email: email.trim() || null })
      setSaved(true)
    } catch (requestError) {
      setError(toApiError(requestError).message)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            اطلاعات حساب
          </span>
          <h2>پروفایل مشتری</h2>
          <p>نام و ایمیل حساب خود را ویرایش کنید؛ شماره موبایل شناسه ورود شماست.</p>
        </div>
      </div>
      {error && (
        <div className="portal-error-banner" role="alert">
          <AlertCircle size={18} />
          <div>
            <strong>ذخیره تغییرات انجام نشد</strong>
            <span>{error}</span>
          </div>
        </div>
      )}
      <section className="portal-card">
        <form className="portal-profile-form" onSubmit={submit}>
          <label>
            نام و نام خانوادگی
            <input
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="نام نمایشی شما در پنل"
              maxLength={120}
            />
          </label>
          <label>
            ایمیل (اختیاری)
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="در صورت تمایل وارد کنید"
              maxLength={200}
            />
          </label>
          <label>
            شماره موبایل (شناسه ورود)
            <input value={user?.phone ?? ''} dir="ltr" readOnly disabled />
          </label>
          <label>
            نقش حساب
            <input value={user?.roleId === 'super-admin' ? 'مدیر سیستم' : 'مشتری'} readOnly disabled />
          </label>
          <div className="portal-profile-note">
            <LockKeyhole size={17} />
            <span>اطلاعات پروفایل روی سرور ذخیره می‌شود و فقط برای حساب شما قابل مشاهده و ویرایش است.</span>
          </div>
          <button className="button button-primary" type="submit" disabled={pending}>
            {pending ? 'در حال ذخیره...' : 'ذخیره تغییرات'} <Check size={16} />
          </button>
          {saved && <span className="portal-saved-note">اطلاعات پروفایل با موفقیت ذخیره شد.</span>}
        </form>
      </section>
    </>
  )
}
