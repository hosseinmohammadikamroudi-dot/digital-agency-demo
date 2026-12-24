import { useState } from 'react'
import { Check, Settings, ShieldCheck, X } from 'lucide-react'
import { clearLocalBrowserData } from '../../data/storageKeys'
import { PageHeading } from './AdminUi'

export default function SettingsPage() {
  const [cleared, setCleared] = useState(() => new URLSearchParams(window.location.search).get('cleared') === '1')

  const clearBrowserData = () => {
    if (
      !window.confirm(
        'کلیدهای قدیمی داده نمایشی و وضعیت اعلان محلی نسخه‌های قبل پاک شوند؟ اطلاعات حساب، سفارش‌ها، اعلان‌ها و تنظیمات سرور باقی می‌مانند و تنظیم تم حفظ می‌شود.',
      )
    )
      return
    clearLocalBrowserData()
    window.location.href = '/admin/settings?cleared=1'
  }

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE SETTINGS"
        title="تنظیمات سامانه"
        description="وضعیت اتصال سرویس‌ها و پاک‌سازی داده‌های محلی مرورگر."
      />
      {cleared && (
        <div className="admin-note">
          <Check size={18} />
          <span>
            داده‌های محلی این مرورگر پاک شدند؛ اطلاعات حساب و سفارش‌ها روی سرور حفظ شده‌اند و تنظیم تم تغییری نکرد.
          </span>
          <button type="button" aria-label="بستن پیام پاک‌سازی" onClick={() => setCleared(false)}>
            <X size={15} />
          </button>
        </div>
      )}
      <div className="admin-note">
        <ShieldCheck size={18} />
        <span>
          کاتالوگ خدمات، تعرفه‌ها، پرسش‌های ویزارد، مقاله‌ها، نقش‌ها و کاربران روی سرور ذخیره می‌شوند و از همین پنل
          مدیریت قابل ویرایش هستند. مرورگر فقط نشست ورود، تنظیم تم و وضعیت خوانده‌شدن اعلان‌ها را نگه می‌دارد.
        </span>
      </div>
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
            <span>کاتالوگ، تعرفه، ویزارد، محتوا و نقش‌ها</span>
            <strong>PostgreSQL روی API</strong>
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
            <span>کنترل دسترسی</span>
            <strong>RBAC سمت سرور فعال</strong>
          </div>
          <div>
            <span>پرداخت بانکی</span>
            <strong className="admin-warning">نیازمند پیکربندی درگاه؛ پرداخت دستی فعال</strong>
          </div>
          <div>
            <span>ذخیره‌سازی فایل</span>
            <strong>نیازمند پیکربندی S3 / MinIO در محیط</strong>
          </div>
          <div>
            <span>اعلان‌ها و رویدادهای زنده</span>
            <strong>روی سرور (SSE با پشتیبان به‌روزرسانی دوره‌ای)</strong>
          </div>
        </div>
      </section>
      <section className="portal-card admin-danger-card">
        <div>
          <h3>پاک‌سازی داده‌های محلی مرورگر</h3>
          <p>
            کلیدهای قدیمی داده نمایشی مرورگر و اعلان‌های خوانده‌شده حذف می‌شوند. اطلاعات حساب، سفارش‌ها، کاتالوگ و
            تنظیمات ذخیره‌شده روی سرور باقی می‌مانند. تنظیم تم حفظ می‌شود و این کار قابل بازگشت نیست.
          </p>
        </div>
        <button type="button" className="button admin-danger-button" onClick={clearBrowserData}>
          پاک‌سازی داده‌های مرورگر
        </button>
      </section>
    </>
  )
}
