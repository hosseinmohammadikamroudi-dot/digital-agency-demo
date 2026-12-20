import { Check, ClipboardCheck, FileText, Printer, RotateCcw } from 'lucide-react'
import { formatMoney } from '../../data/demoStore'
import { EXTRAS, type Quote } from '../../data/pricing'
import type { Business } from './types'

type ProposalStepProps = {
  quote: Quote
  business: Business
  budget: string
  urgency: string
  saved: boolean
  onOrder: () => void
  onSave: () => void
  onReset: () => void
}

const budgetLabels: Record<string, string> = {
  flexible: 'انعطاف‌پذیر',
  'under-30': 'کمتر از ۳۰ میلیون',
  '30-80': '۳۰ تا ۸۰ میلیون',
  '80-150': '۸۰ تا ۱۵۰ میلیون',
  'over-150': 'بیش از ۱۵۰ میلیون',
}

function urgencyLabel(value: string): string {
  if (value === 'urgent') return 'بررسی اجرای سریع‌تر'
  if (value === 'flexible') return 'منعطف'
  return 'استاندارد'
}

export default function ProposalStep({
  quote,
  business,
  budget,
  urgency,
  saved,
  onOrder,
  onSave,
  onReset,
}: ProposalStepProps) {
  const manualExtras = EXTRAS.filter((extra) => extra.manualQuote && quote.selectedExtras.includes(extra.id))
  const adjustmentPercent = Math.round(Math.abs(quote.planMultiplier - 1) * 100).toLocaleString('fa-IR')
  const adjustmentSign = quote.planAdjustment >= 0 ? '+' : '−'
  return (
    <div className="wizard-panel wizard-proposal">
      <span className="wizard-kicker">مرحله ۵ از ۵</span>
      <div className="proposal-title-row">
        <div>
          <h3>خلاصه پیشنهاد اولیه</h3>
          <p className="wizard-help">این سند، پیش‌فاکتور رسمی یا تعهد اجرایی نیست.</p>
        </div>
        <span className="proposal-ref">پیش‌نمایش برآورد</span>
      </div>
      <div className="proposal-business">
        <strong>{business.name || 'پروژه بدون نام'}</strong>
        <span>{business.industry || 'حوزه فعالیت مشخص نشده'}</span>
        <small>پلن انتخابی: {quote.planLabel}</small>
      </div>
      <div className="proposal-table">
        <div className="proposal-table-head">
          <span>شرح خدمت</span>
          <span>برآورد نمونه</span>
        </div>
        {quote.items.map((item) => (
          <div className="proposal-table-row" key={item.id}>
            <span>{item.label}</span>
            <strong>{formatMoney(item.amount)}</strong>
          </div>
        ))}
        {quote.extras.map((item) => (
          <div className="proposal-table-row" key={item.id}>
            <span>{item.label}</span>
            <strong>{formatMoney(item.amount)}</strong>
          </div>
        ))}
        {manualExtras.map((extra) => (
          <div className="proposal-table-row" key={extra.id}>
            <span>{extra.label}</span>
            <strong>پس از بررسی ظرفیت</strong>
          </div>
        ))}
        {quote.planAdjustment !== 0 && (
          <div className="proposal-table-row">
            <span>
              تعدیل تعرفه پلن {quote.planLabel} ({quote.planAdjustment > 0 ? '+' : '−'}
              {adjustmentPercent}٪)
            </span>
            <strong>
              {adjustmentSign} {formatMoney(Math.abs(quote.planAdjustment))}
            </strong>
          </div>
        )}
        <div className="proposal-table-row">
          <span>{quote.planAdjustment !== 0 ? 'جمع خدمات، امکانات و تعدیل پلن' : 'جمع خدمات و امکانات'}</span>
          <strong>{formatMoney(quote.subtotal)}</strong>
        </div>
        {quote.discount > 0 && (
          <div className="proposal-table-row discount">
            <span>تخفیف بسته چندخدمتی نمایشی</span>
            <strong>− {formatMoney(quote.discount)}</strong>
          </div>
        )}
        <div className="proposal-table-total">
          <span>جمع برآورد اولیه</span>
          <strong>{formatMoney(quote.total)}</strong>
        </div>
      </div>
      {quote.monthly > 0 && (
        <div className="proposal-recurring">
          <span>بخشی از خدمات دارای ماهیت دوره‌ای است.</span>
          <strong>سهم دوره‌ای تقریبی: {formatMoney(quote.monthly)} / ماه</strong>
          <small>
            مبلغ فوق برای نمایش تفکیک شده (با اعمال ضریب پلن) و مدت و دامنه نهایی باید در پیشنهاد رسمی مشخص شود.
          </small>
        </div>
      )}
      <div className="proposal-meta-grid">
        <div>
          <small>بودجه اعلامی</small>
          <strong>{budgetLabels[budget] || budget}</strong>
        </div>
        <div>
          <small>اولویت زمانی</small>
          <strong>{urgencyLabel(urgency)}</strong>
        </div>
        <div>
          <small>خدمات انتخابی</small>
          <strong>{quote.items.length.toLocaleString('fa-IR')} خدمت</strong>
        </div>
        <div>
          <small>پلن انتخابی</small>
          <strong>{quote.planLabel}</strong>
        </div>
      </div>
      <div className="proposal-disclaimer">
        تعرفه‌ها و اعداد این نسخه صرفاً داده نمایشی‌اند و قیمت واقعی بازار یا پیشنهاد قطعی این مجموعه محسوب نمی‌شوند.
        مبلغ نهایی پس از بررسی نیازمندی‌ها و توافق مکتوب تعیین می‌شود.
      </div>
      <div className="proposal-actions">
        <button className="button button-primary" onClick={onOrder}>
          <ClipboardCheck size={16} /> ثبت سفارش نمایشی
        </button>
        <button className="button button-outline" onClick={onSave}>
          <FileText size={16} /> ذخیره برآورد
        </button>
        <button className="button button-outline" onClick={() => window.print()}>
          <Printer size={16} /> چاپ / ذخیره PDF
        </button>
        <button className="button button-ghost" onClick={onReset}>
          <RotateCcw size={15} /> ویرایش برآورد
        </button>
      </div>
      {saved && (
        <p className="wizard-saved">
          <Check size={16} /> برآورد در همین مرورگر ذخیره شد؛ برای ایجاد سفارش، «ثبت سفارش نمایشی» را انتخاب کنید.
        </p>
      )}
    </div>
  )
}
