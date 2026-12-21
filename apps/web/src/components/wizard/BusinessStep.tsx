import type { Business, BusinessField } from './types'

type BusinessStepProps = {
  business: Business
  onChange: (key: BusinessField, value: string) => void
}

export default function BusinessStep({ business, onChange }: BusinessStepProps) {
  return (
    <div className="wizard-panel">
      <span className="wizard-kicker">مرحله ۲ از ۵</span>
      <h3>کمی درباره کسب‌وکارتان بگویید.</h3>
      <p className="wizard-help">
        این اطلاعات برای فهم زمینه پروژه و ثبت در برآورد و سفارش استفاده می‌شود و به‌تنهایی قیمت را تغییر نمی‌دهد.
      </p>
      <div className="wizard-form-grid">
        <label>
          نام کسب‌وکار یا پروژه
          <input
            value={business.name}
            onChange={(event) => onChange('name', event.target.value)}
            placeholder="مثلاً فروشگاه آفتاب"
          />
        </label>
        <label>
          حوزه فعالیت
          <input
            value={business.industry}
            onChange={(event) => onChange('industry', event.target.value)}
            placeholder="مثلاً پوشاک، آموزش، خدمات"
          />
        </label>
        <label>
          مخاطبان اصلی
          <input
            value={business.audience}
            onChange={(event) => onChange('audience', event.target.value)}
            placeholder="مشتریان یا کاربران شما چه کسانی‌اند؟"
          />
        </label>
        <label>
          وب‌سایت فعلی
          <input
            value={business.currentSite}
            onChange={(event) => onChange('currentSite', event.target.value)}
            placeholder="نشانی سایت یا «هنوز ندارم»"
          />
        </label>
        <label className="wide">
          هدف اصلی پروژه
          <textarea
            value={business.goal}
            onChange={(event) => onChange('goal', event.target.value)}
            placeholder="می‌خواهید چه مسئله‌ای حل شود یا به چه نتیجه‌ای برسید؟"
            rows={3}
          />
        </label>
        <label className="wide">
          توضیحات تکمیلی
          <textarea
            value={business.notes}
            onChange={(event) => onChange('notes', event.target.value)}
            placeholder="رقبا، نمونه‌های مورد علاقه یا محدودیت‌ها..."
            rows={3}
          />
        </label>
      </div>
    </div>
  )
}
