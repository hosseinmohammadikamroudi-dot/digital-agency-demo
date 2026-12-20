import { FileCheck2, ShieldCheck } from 'lucide-react'
import { formatDate, type DemoOrder } from '../../data/demoStore'
import { EmptyState } from './PortalUi'

export default function ContractsPage({ orders }: { orders: DemoOrder[] }) {
  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            اسناد همکاری
          </span>
          <h2>قراردادها</h2>
          <p>وضعیت اسناد مرتبط با سفارش‌ها را مشاهده کنید.</p>
        </div>
      </div>
      <section className="portal-card">
        {orders.length ? (
          <div className="portal-order-list">
            {orders.map((order) => (
              <div className="portal-order-row" key={order.id}>
                <span className="portal-order-icon">
                  <FileCheck2 size={19} />
                </span>
                <span className="portal-order-main">
                  <strong>پیش‌نویس توافق همکاری · {order.title}</strong>
                  <small>
                    {order.id} · ایجادشده {formatDate(order.createdAt)}
                  </small>
                </span>
                <span className="portal-status status-review">پیش‌نویس نمایشی</span>
                <span className="portal-document-note">فاقد اعتبار حقوقی</span>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="سندی برای نمایش وجود ندارد"
            description="پس از ثبت سفارش، یک ردیف پیش‌نویس نمایشی در این بخش ایجاد می‌شود."
          />
        )}
      </section>
      <div className="portal-warning-note">
        <ShieldCheck size={18} />
        <p>
          این نسخه قرارداد رسمی تولید یا امضا نمی‌کند. متن حقوقی، امضای طرفین و تأیید نهایی در سامانه واقعی باید جداگانه
          پیاده‌سازی شود.
        </p>
      </div>
    </>
  )
}
