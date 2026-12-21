import { useState } from 'react'
import { Activity, ArrowUpLeft, BriefcaseBusiness, Check } from 'lucide-react'
import { getOrderStatusLabel, type PortalOrder } from '../../data/portalOrder'
import { EmptyPanel, PageHeading } from './AdminUi'
import { statusClass } from './adminUiHelpers'

function ProjectCard({
  order,
  busy,
  onProgress,
}: {
  order: PortalOrder
  busy: boolean
  onProgress: (id: string, progress: number) => void
}) {
  const [value, setValue] = useState(order.progress)
  const editable = order.status !== 'completed' && order.status !== 'cancelled'
  const dirty = value !== order.progress

  return (
    <article className="portal-card admin-project-card">
      <div className="admin-project-top">
        <span className="portal-order-icon">
          <BriefcaseBusiness size={19} />
        </span>
        <span className={`portal-status ${statusClass(order.status)}`}>{getOrderStatusLabel(order.status)}</span>
      </div>
      <h3>{order.title}</h3>
      <small>
        {order.code} · {order.customer.fullName || order.customer.phone || order.business.name || 'مشتری بدون نام'}
      </small>
      <div className="admin-progress-line">
        <span>پیشرفت پروژه</span>
        <strong>{value.toLocaleString('fa-IR')}٪</strong>
      </div>
      <input
        aria-label="درصد پیشرفت پروژه"
        type="range"
        min="0"
        max="100"
        step="5"
        value={value}
        disabled={!editable || busy}
        onChange={(event) => setValue(Number(event.target.value))}
      />
      <div className="portal-progress-track">
        <span style={{ width: `${value}%` }} />
      </div>
      <p>{order.nextAction}</p>
      {editable ? (
        <button
          type="button"
          className="button button-outline"
          disabled={!dirty || busy}
          onClick={() => onProgress(order.id, value)}
        >
          <Check size={15} /> {busy ? 'در حال ثبت...' : dirty ? 'ثبت پیشرفت' : 'پیشرفت ثبت شده'}
        </button>
      ) : (
        <small className="admin-inline-note">پروژه تحویل‌شده است و درصد پیشرفت آن قابل ویرایش نیست.</small>
      )}
      <a className="portal-inline-link" href={`/account/orders/${order.id}`}>
        مشاهده جزئیات مشتری <ArrowUpLeft size={14} />
      </a>
    </article>
  )
}

export default function ProjectsPage({
  orders,
  onProgress,
  busyOrderId,
}: {
  orders: PortalOrder[]
  onProgress: (id: string, progress: number) => void
  busyOrderId: string | null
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
            <ProjectCard
              key={`${order.id}:${order.progress}`}
              order={order}
              busy={busyOrderId === order.id}
              onProgress={onProgress}
            />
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
        <span>
          ثبت درصد پیشرفت، وضعیت و پیشرفت سفارش را در سرور به‌روزرسانی می‌کند و در پنل مشتری نیز نمایش داده می‌شود.
        </span>
      </div>
    </>
  )
}
