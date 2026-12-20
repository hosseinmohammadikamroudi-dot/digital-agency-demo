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
        'تمام داده‌های نمایشی سفارش‌ها، برآوردها، تعرفه‌ها، پرسش‌ها، محتوا، نقش‌ها و پروفایل از این مرورگر پاک شوند؟ (تنظیم تم حفظ می‌شود)',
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
        description="مدیریت وضعیت محیط نمایشی و اطلاعات ذخیره‌شده در این مرورگر."
      />
      {cleared && (
        <div className="admin-note">
          <Check size={18} />
          <span>داده‌های نمایشی این مرورگر پاک شدند و تنظیمات به مقادیر پیش‌فرض بازگشت. تنظیم تم حفظ شد.</span>
          <button aria-label="بستن پیام پاک‌سازی" onClick={() => setCleared(false)}>
            <X size={15} />
          </button>
        </div>
      )}
      {showNotice && (
        <div className="admin-note">
          <ShieldCheck size={18} />
          <span>محیط فعلی یک نمونه تعاملی فرانت‌اند است؛ به سرور، دیتابیس، درگاه پرداخت یا احراز هویت متصل نیست.</span>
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
            <span>نوع ذخیره‌سازی</span>
            <strong>LocalStorage مرورگر</strong>
          </div>
          <div>
            <span>وضعیت بک‌اند</span>
            <strong className="admin-warning">متصل نیست</strong>
          </div>
          <div>
            <span>احراز هویت</span>
            <strong className="admin-warning">غیرفعال</strong>
          </div>
          <div>
            <span>پرداخت بانکی</span>
            <strong className="admin-warning">شبیه‌سازی‌شده</strong>
          </div>
          <div>
            <span>داده‌های مدیریتی</span>
            <strong>قابل پاک‌سازی</strong>
          </div>
        </div>
      </section>
      <section className="portal-card admin-danger-card">
        <div>
          <h3>پاک‌سازی داده‌های دمو</h3>
          <p>
            تمام سفارش‌ها، برآوردها، تنظیمات تعرفه و پرسش‌ها، محتوای مدیریتی، نقش‌ها، اعلان‌های خوانده‌شده و پروفایل
            مشتری ذخیره‌شده در این مرورگر حذف می‌شوند. تنظیم تم حفظ می‌شود. این کار قابل بازگشت نیست.
          </p>
        </div>
        <button className="button admin-danger-button" onClick={clearDemo}>
          پاک‌سازی داده‌ها
        </button>
      </section>
    </>
  )
}
