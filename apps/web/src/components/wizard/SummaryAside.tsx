import { Check, ShieldCheck } from 'lucide-react'
import { formatMoney } from '../../data/portalOrder'
import type { Quote } from '../../data/pricing'

type SummaryAsideProps = {
  quote: Quote
}

export default function SummaryAside({ quote }: SummaryAsideProps) {
  return (
    <aside className="wizard-summary">
      <span className="wizard-summary-label">خلاصه زنده برآورد</span>
      <h3>{quote.items.length.toLocaleString('fa-IR')} خدمت انتخاب‌شده</h3>
      <ul>
        {quote.items.map((item) => (
          <li key={item.id}>
            <Check size={14} />
            {item.label}
          </li>
        ))}
      </ul>
      <div className="wizard-summary-divider" />
      <small>برآورد فعلی</small>
      <strong className="wizard-summary-price">{formatMoney(quote.total)}</strong>
      <small>تعرفه نمونه · پلن {quote.planLabel} · قابل تغییر با پاسخ‌ها</small>
      <div className="wizard-summary-foot">
        <ShieldCheck size={16} />
        <span>کاتالوگ و تعرفه از سرور استودیو خوانده می‌شود</span>
      </div>
    </aside>
  )
}
