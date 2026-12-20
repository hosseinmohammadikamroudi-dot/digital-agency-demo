import { CircleDollarSign, LockKeyhole } from 'lucide-react'
import { saveAdminServices, type AdminService } from '../../data/adminStore'
import { PageHeading } from './AdminUi'

export default function PricingPage({
  services,
  setServices,
}: {
  services: AdminService[]
  setServices: (value: AdminService[]) => void
}) {
  const updatePrice = (id: string, amount: number) => {
    const next = services.map((item) => (item.id === id ? { ...item, basePrice: Math.max(0, amount) } : item))
    setServices(next)
    saveAdminServices(next)
  }
  const activeCount = services.filter((item) => item.active).length
  return (
    <>
      <PageHeading
        eyebrow="PRICING ENGINE"
        title="مدیریت تعرفه‌ها"
        description="قیمت پایه خدمات را تغییر دهید؛ ارقام جدید در برآوردهای بعدی ویزارد استفاده می‌شوند."
      />
      <section className="portal-card admin-card">
        <div className="portal-card-heading">
          <div>
            <h3>تعرفه پایه خدمات</h3>
            <p>{activeCount.toLocaleString('fa-IR')} خدمت فعال · واحد پولی تومان</p>
          </div>
          <CircleDollarSign size={19} />
        </div>
        <div className="admin-pricing-list">
          {services.map((service) => (
            <div className="admin-pricing-row" key={service.id}>
              <div>
                <strong>{service.label}</strong>
                <small>
                  {service.billing === 'monthly' ? 'پرداخت دوره‌ای ماهانه' : 'هزینه یک‌باره پروژه'} ·{' '}
                  {service.active ? 'فعال' : 'غیرفعال'}
                </small>
              </div>
              <label>
                <input
                  type="number"
                  min="0"
                  step="100000"
                  value={service.basePrice}
                  onChange={(event) => updatePrice(service.id, Number(event.target.value))}
                />
                <span>تومان</span>
              </label>
            </div>
          ))}
        </div>
      </section>
      <div className="admin-note">
        <LockKeyhole size={17} />
        <span>
          این تعرفه‌ها نمونه و قابل تغییرند. تغییر تعرفه، سفارش‌های قبلی و پیش‌فاکتورهایی را که قبلاً ثبت شده‌اند
          بازنویسی نمی‌کند.
        </span>
      </div>
    </>
  )
}
