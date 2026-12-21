import { BriefcaseBusiness } from 'lucide-react'
import type { PortalOrder } from '../../data/portalOrder'
import { EmptyState } from './PortalUi'
import { statusClass, statusText } from './portalUiHelpers'

export default function ProjectsPage({ orders }: { orders: PortalOrder[] }) {
  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            فضای اجرا
          </span>
          <h2>پروژه‌های من</h2>
          <p>مراحل و اطلاعات اجرایی سفارش‌های ثبت‌شده را دنبال کنید.</p>
        </div>
      </div>
      {orders.length ? (
        <div className="portal-project-grid">
          {orders.map((order) => (
            <a className="portal-project-card" href={`/account/orders/${order.id}`} key={order.id}>
              <div className="portal-project-top">
                <span>
                  <BriefcaseBusiness size={19} />
                </span>
                <span className={`portal-status ${statusClass(order.status)}`}>{statusText(order.status)}</span>
              </div>
              <h3>{order.title}</h3>
              <small>{order.code}</small>
              <div className="portal-progress-track">
                <span style={{ width: `${order.progress}%` }} />
              </div>
              <div className="portal-project-foot">
                <span>پیشرفت پروژه</span>
                <strong>{order.progress.toLocaleString('fa-IR')}٪</strong>
              </div>
            </a>
          ))}
        </div>
      ) : (
        <div className="portal-card">
          <EmptyState
            title="هنوز پروژه‌ای ندارید"
            description="با ثبت اولین سفارش، پروژه و مراحل آن در این بخش ظاهر می‌شود."
          />
        </div>
      )}
    </>
  )
}
