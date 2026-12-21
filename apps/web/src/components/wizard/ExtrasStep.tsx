import { Check, ShieldCheck } from 'lucide-react'
import { formatMoney } from '../../data/portalOrder'
import { EXTRAS } from '../../data/pricing'

type ExtrasStepProps = {
  selectedExtras: string[]
  budget: string
  urgency: string
  onToggleExtra: (id: string) => void
  onBudgetChange: (value: string) => void
  onUrgencyChange: (value: string) => void
}

export default function ExtrasStep({
  selectedExtras,
  budget,
  urgency,
  onToggleExtra,
  onBudgetChange,
  onUrgencyChange,
}: ExtrasStepProps) {
  return (
    <div className="wizard-panel">
      <span className="wizard-kicker">مرحله ۴ از ۵</span>
      <h3>امکانات تکمیلی و اولویت‌ها</h3>
      <p className="wizard-help">
        امکانات انتخابی به برآورد اضافه می‌شوند. برخی خدمات، مانند سئو و پشتیبانی، ماهیت دوره‌ای دارند.
      </p>
      <div className="wizard-extra-list">
        {EXTRAS.map((item) => (
          <label className="wizard-extra-option" key={item.id}>
            <input type="checkbox" checked={selectedExtras.includes(item.id)} onChange={() => onToggleExtra(item.id)} />
            <span>
              <strong>{item.label}</strong>
              <small>{item.price ? `+ ${formatMoney(item.price)}` : 'پس از بررسی ظرفیت و زمان‌بندی مشخص می‌شود'}</small>
            </span>
            <Check size={17} />
          </label>
        ))}
      </div>
      <div className="wizard-form-grid wizard-priority-grid">
        <label>
          بودجه مدنظر
          <select value={budget} onChange={(event) => onBudgetChange(event.target.value)}>
            <option value="flexible">انعطاف‌پذیر؛ ابتدا محدوده کار مشخص شود</option>
            <option value="under-30">کمتر از ۳۰ میلیون تومان</option>
            <option value="30-80">۳۰ تا ۸۰ میلیون تومان</option>
            <option value="80-150">۸۰ تا ۱۵۰ میلیون تومان</option>
            <option value="over-150">بیش از ۱۵۰ میلیون تومان</option>
          </select>
        </label>
        <label>
          اولویت زمانی
          <select value={urgency} onChange={(event) => onUrgencyChange(event.target.value)}>
            <option value="normal">زمان‌بندی استاندارد</option>
            <option value="flexible">زمان‌بندی منعطف</option>
            <option value="urgent">درخواست بررسی اجرای سریع‌تر</option>
          </select>
        </label>
      </div>
      <div className="wizard-note">
        <ShieldCheck size={18} />
        <p>
          بودجه برای پیشنهاد فازبندی استفاده می‌شود و قیمت محاسبه‌شده را به‌صورت مصنوعی تغییر نمی‌دهد. فوریت نیز تا
          بررسی ظرفیت، هزینه قطعی ندارد.
        </p>
      </div>
    </div>
  )
}
