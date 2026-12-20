import { Activity, ArrowUpLeft, BriefcaseBusiness } from 'lucide-react'
import { getOrderStatusLabel, type DemoOrder } from '../../data/demoStore'
import { EmptyPanel, PageHeading } from './AdminUi'
import { statusClass } from './adminUiHelpers'

export default function ProjectsPage({
  orders,
  onProgress,
}: {
  orders: DemoOrder[]
  onProgress: (id: string, progress: number) => void
}) {
  const projects = orders.filter((order) => order.status === 'in_progress' || order.status === 'completed')
  return (
    <>
      <PageHeading
        eyebrow="PROJECT DELIVERY"
        title="مدیریت پروژه‌ها"
        description="درصد پیشرفت و اطلاعات اجرایی پروژه‌ها را کنترل کنید؛ تغییرات در پنل مشتری هم نمایش داده می‌شوند."
      />
      {projects.length ? (
        <div className="admin-project-grid">
          {projects.map((order) => (
            <article className="portal-card admin-project-card" key={order.id}>
              <div className="admin-project-top">
                <span className="portal-order-icon">
                  <BriefcaseBusiness size={19} />
                </span>
                <span className={`portal-status ${statusClass(order.status)}`}>
                  {getOrderStatusLabel(order.status)}
                </span>
              </div>
              <h3>{order.title}</h3>
              <small>
                {order.id} · {order.business.name || 'مشتری بدون نام'}
              </small>
              <div className="admin-progress-line">
                <span>پیشرفت پروژه</span>
                <strong>{order.progress.toLocaleString('fa-IR')}٪</strong>
              </div>
              <input
                aria-label="درصد پیشرفت پروژه"
                type="range"
                min="0"
                max="100"
                step="5"
                value={order.progress}
                onChange={(event) => onProgress(order.id, Number(event.target.value))}
              />
              <div className="portal-progress-track">
                <span style={{ width: `${order.progress}%` }} />
              </div>
              <p>{order.nextAction}</p>
              <a className="portal-inline-link" href={`/account/orders/${order.id}`}>
                مشاهده جزئیات مشتری <ArrowUpLeft size={14} />
              </a>
            </article>
          ))}
        </div>
      ) : (
        <section className="portal-card">
          <EmptyPanel
            title="پروژه فعالی وجود ندارد"
            description="وقتی سفارش به مرحله اجرا برسد، در این بخش نمایش داده می‌شود."
          />
        </section>
      )}
      <div className="admin-note">
        <Activity size={17} />
        <span>تغییر درصد پیشرفت، مقدار پیشرفت سفارش در پنل مشتری را نیز به‌روزرسانی می‌کند.</span>
      </div>
    </>
  )
}
