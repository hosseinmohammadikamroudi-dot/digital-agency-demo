import { useState } from 'react'
import { Check, Settings, ShieldCheck, X } from 'lucide-react'
import { clearDemoData } from '../../data/storageKeys'
import { PageHeading } from './AdminUi'

export default function SettingsPage() {
  const [showNotice, setShowNotice] = useState(true)
  const [cleared, setCleared] = useState(() => new URLSearchParams(window.location.search).get('cleared') === '1')

  const clearDemo = () => {
    if (
      !window.confirm(
        'داده‌های نمایشی پرسش‌ها، تعرفه‌ها، محتوا، نقش‌ها، اعلان‌های خوانده‌شده و کلیدهای قدیمی مرورگر پاک شوند؟ سفارش‌ها و برآوردهای واقعی روی سرور باقی می‌مانند و تنظیم تم حفظ می‌شود.',
      )
    )
      return
    clearDemoData()
    window.location.href = '/admin/settings?cleared=1'
  }

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE SETTINGS"
        title="تنظیمات سامانه"
        description="وضعیت اتصال سرویس‌ها و مدیریت داده‌های نمایشی ذخیره‌شده در این مرورگر."
      />
      {cleared && (
        <div className="admin-note">
          <Check size={18} />
          <span>داده‌های نمایشی این مرورگر پاک شدند و تنظیمات نمایشی به مقادیر پیش‌فرض بازگشت. تنظیم تم حفظ شد.</span>
          <button aria-label="بستن پیام پاک‌سازی" onClick={() => setCleared(false)}>
            <X size={15} />
          </button>
        </div>
      )}
      {showNotice && (
        <div className="admin-note">
          <ShieldCheck size={18} />
          <span>
            سفارش‌ها، برآوردها، مشتریان، پیام‌ها، فایل‌ها و پرداخت‌ها به API متصل هستند. صفحات خدمات، تعرفه، فرم‌ساز،
            محتوا و نقش‌ها در این نسخه همچنان داده نمایشی مرورگر را نمایش می‌دهند و مدیریت آن‌ها در فاز بعدی به API متصل
            می‌شود.
          </span>
          <button aria-label="بستن پیام" onClick={() => setShowNotice(false)}>
            <X size={15} />
          </button>
        </div>
      )}
      <section className="portal-card admin-card">
        <div className="portal-card-heading">
          <div>
            <h3>وضعیت محیط</h3>
            <p>اطلاعات فنی نسخه حاضر</p>
          </div>
          <Settings size={19} />
        </div>
        <div className="admin-settings-list">
          <div>
            <span>داده‌های سفارش و حساب</span>
            <strong>PostgreSQL / Redis روی API</strong>
          </div>
          <div>
            <span>وضعیت بک‌اند</span>
            <strong>متصل</strong>
          </div>
          <div>
            <span>احراز هویت</span>
            <strong>فعال (کد یک‌بارمصرف پیامکی)</strong>
          </div>
          <div>
            <span>پرداخت بانکی</span>
            <strong className="admin-warning">نیازمند پیکربندی درگاه؛ پرداخت دستی فعال</strong>
          </div>
          <div>
            <span>داده‌های نمایشی مدیریتی</span>
            <strong>خدمات، تعرفه، فرم‌ساز، محتوا و نقش‌ها در مرورگر</strong>
          </div>
        </div>
      </section>
      <section className="portal-card admin-danger-card">
        <div>
          <h3>پاک‌سازی داده‌های دمو</h3>
          <p>
            داده‌های نمایشی خدمات، پرسش‌ها، محتوا، نقش‌ها، اعلان‌های خوانده‌شده و کلیدهای قدیمی مرورگر حذف می‌شوند.
            سفارش‌ها، برآوردها و حساب‌های واقعی روی سرور باقی می‌مانند. تنظیم تم حفظ می‌شود و این کار قابل بازگشت نیست.
          </p>
        </div>
        <button className="button admin-danger-button" onClick={clearDemo}>
          پاک‌سازی داده‌ها
        </button>
      </section>
    </>
  )
}
