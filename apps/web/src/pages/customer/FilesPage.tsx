import { ArrowUpLeft, FileText } from 'lucide-react'
import { formatDate, formatFileSize, type PortalOrder } from '../../data/portalOrder'
import { EmptyState } from './PortalUi'

export default function FilesPage({ orders }: { orders: PortalOrder[] }) {
  const files = orders.flatMap((order) =>
    order.files.map((file) => ({ ...file, orderTitle: order.title, orderId: order.id })),
  )
  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            مدیریت پیوست‌ها
          </span>
          <h2>فایل‌های من</h2>
          <p>فهرست فایل‌هایی که در جزئیات سفارش انتخاب کرده‌اید.</p>
        </div>
      </div>
      <section className="portal-card">
        {files.length ? (
          <div className="portal-file-list">
            {files.map((file) => (
              <a href={`/account/orders/${file.orderId}`} className="portal-file-row" key={file.id}>
                <span>
                  <FileText size={18} />
                </span>
                <div>
                  <strong>{file.name}</strong>
                  <small>
                    {file.orderTitle} · {formatFileSize(file.size)} · {formatDate(file.createdAt)}
                  </small>
                </div>
                <ArrowUpLeft size={17} />
              </a>
            ))}
          </div>
        ) : (
          <EmptyState
            title="فایلی ثبت نشده است"
            description="به جزئیات یکی از سفارش‌ها بروید و فایل موردنظر را بارگذاری کنید."
            actionHref="/account/orders"
            actionLabel="رفتن به سفارش‌ها"
          />
        )}
      </section>
    </>
  )
}
