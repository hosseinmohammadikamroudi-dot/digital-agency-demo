import { useState, type FormEvent } from 'react'
import { Check, LockKeyhole } from 'lucide-react'
import { STORAGE_KEYS } from '../../data/storageKeys'

type Profile = { name: string; email: string; phone: string }

const defaultProfile: Profile = { name: 'مشتری دمو', email: '', phone: '' }

function readProfile(): Profile {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.customerProfile)
    if (!raw) return { ...defaultProfile }
    const value = JSON.parse(raw) as Partial<Profile> | null
    return {
      name: typeof value?.name === 'string' ? value.name : defaultProfile.name,
      email: typeof value?.email === 'string' ? value.email : '',
      phone: typeof value?.phone === 'string' ? value.phone : '',
    }
  } catch {
    return { ...defaultProfile }
  }
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile>(readProfile)
  const [saved, setSaved] = useState(false)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try {
      window.localStorage.setItem(STORAGE_KEYS.customerProfile, JSON.stringify(profile))
      setSaved(true)
    } catch {
      setSaved(false)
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
          <p>اطلاعات نمایشی خود را در این مرورگر مدیریت کنید.</p>
        </div>
      </div>
      <section className="portal-card">
        <form className="portal-profile-form" onSubmit={submit}>
          <label>
            نام نمایشی
            <input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} />
          </label>
          <label>
            ایمیل (اختیاری)
            <input
              type="email"
              value={profile.email}
              onChange={(event) => setProfile({ ...profile, email: event.target.value })}
              placeholder="در صورت تمایل وارد کنید"
            />
          </label>
          <label>
            شماره تماس
            <input
              value={profile.phone}
              onChange={(event) => setProfile({ ...profile, phone: event.target.value })}
              placeholder="مثلاً ۰۹۱۲..."
            />
          </label>
          <div className="portal-profile-note">
            <LockKeyhole size={17} />
            <span>
              این فرم حساب کاربری یا احراز هویت واقعی ایجاد نمی‌کند و اطلاعات فقط در همین مرورگر ذخیره می‌شود.
            </span>
          </div>
          <button className="button button-primary" type="submit">
            ذخیره تغییرات <Check size={16} />
          </button>
          {saved && <span className="portal-saved-note">تغییرات در این مرورگر ذخیره شد.</span>}
        </form>
      </section>
    </>
  )
}
