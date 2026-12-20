import { BriefcaseBusiness, ShieldCheck } from 'lucide-react'
import { saveAdminServices, type AdminService } from '../../data/adminStore'
import { PageHeading } from './AdminUi'

export default function ServicesPage({
  services,
  setServices,
}: {
  services: AdminService[]
  setServices: (value: AdminService[]) => void
}) {
  const update = (id: string, patch: Partial<AdminService>) => {
    const next = services.map((item) => (item.id === id ? { ...item, ...patch } : item))
    setServices(next)
    saveAdminServices(next)
  }
  return (
    <>
      <PageHeading
        eyebrow="SERVICE CATALOG"
        title="مدیریت خدمات"
        description="عنوان، توضیح و وضعیت ارائه خدمات را کنترل کنید. غیرفعال‌کردن خدمت آن را از انتخاب‌های ویزارد حذف می‌کند."
      />
      <div className="admin-service-grid">
        {services.map((service) => (
          <article className={`portal-card admin-service-card ${!service.active ? 'disabled' : ''}`} key={service.id}>
            <div className="admin-service-top">
              <span className="portal-order-icon">
                <BriefcaseBusiness size={18} />
              </span>
              <label className="admin-switch">
                <input
                  type="checkbox"
                  checked={service.active}
                  onChange={(event) => update(service.id, { active: event.target.checked })}
                />
                <span />
              </label>
            </div>
            <span className="admin-service-category">{service.category}</span>
            <input
              className="admin-edit-title"
              value={service.label}
              onChange={(event) => update(service.id, { label: event.target.value })}
              aria-label={`عنوان ${service.label}`}
            />
            <textarea
              value={service.description}
              onChange={(event) => update(service.id, { description: event.target.value })}
              aria-label={`توضیح ${service.label}`}
              rows={2}
            />
            <div className="admin-service-foot">
              <span>{service.billing === 'monthly' ? 'تعرفه پایه ماهانه' : 'تعرفه پایه پروژه'}</span>
              <strong>{service.active ? 'فعال' : 'غیرفعال'}</strong>
            </div>
          </article>
        ))}
      </div>
      <div className="admin-note">
        <ShieldCheck size={17} />
        <span>
          ویرایش اطلاعات این بخش در مرورگر ذخیره می‌شود. عنوان، وضعیت فعال‌بودن و تعرفه خدمات در ویزارد برآورد و ثبت
          سفارش اعمال می‌شوند؛ متن بازاریابی صفحات عمومی از کاتالوگ ثابت سایت خوانده می‌شود.
        </span>
      </div>
    </>
  )
}
