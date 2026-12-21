import { FileCheck2, ShieldCheck } from 'lucide-react'
import { formatDate, getOrderStatusLabel, type PortalOrder } from '../../data/portalOrder'
import { EmptyState } from './PortalUi'

const CONTRACT_STATUS_LABELS: Record<string, string> = {
  draft: 'پیش‌نویس',
  sent: 'ارسال‌شده برای امضا',
  signed: 'امضاشده',
  cancelled: 'لغوشده',
}

type ContractRow = {
  contract: PortalOrder['contracts'][number] | null
  order: PortalOrder
}

export default function ContractsPage({ orders }: { orders: PortalOrder[] }) {
  const rows: ContractRow[] = orders.flatMap((order): ContractRow[] =>
    order.contracts.length ? order.contracts.map((contract) => ({ contract, order })) : [{ contract: null, order }],
  )

  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            اسناد همکاری
          </span>
          <h2>قراردادها</h2>
          <p>وضعیت اسناد و قراردادهای مرتبط با سفارش‌ها را مشاهده کنید.</p>
        </div>
      </div>
      <section className="portal-card">
        {rows.length ? (
          <div className="portal-order-list">
            {rows.map(({ contract, order }) => (
              <div className="portal-order-row" key={contract ? contract.id : order.id}>
                <span className="portal-order-icon">
                  <FileCheck2 size={19} />
                </span>
                <span className="portal-order-main">
                  <strong>{contract ? contract.title : `قرارداد همکاری · ${order.title}`}</strong>
                  <small>
                    {order.code} · ایجاد سفارش {formatDate(order.createdAt)}
                    {contract?.signedAt ? ` · امضا ${formatDate(contract.signedAt)}` : ''}
                  </small>
                </span>
                <span
                  className={`portal-status ${contract?.status === 'signed' ? 'status-completed' : 'status-reviewing'}`}
                >
                  {contract
                    ? (CONTRACT_STATUS_LABELS[contract.status] ?? contract.status)
                    : `در انتظار تنظیم قرارداد · ${getOrderStatusLabel(order.status)}`}
                </span>
                <span className="portal-document-note">{contract ? 'نسخه الکترونیکی' : 'بدون سند رسمی'}</span>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="سندی برای نمایش وجود ندارد"
            description="پس از ثبت سفارش و تنظیم قرارداد توسط استودیو، اسناد در این بخش نمایش داده می‌شوند."
          />
        )}
      </section>
      <div className="portal-warning-note">
        <ShieldCheck size={18} />
        <p>
          امضای الکترونیکی و تولید نسخه حقوقی رسمی قرارداد در فاز بعدی پیاده‌سازی می‌شود؛ اسناد فعلی صرفاً وضعیت همکاری
          را نشان می‌دهند.
        </p>
      </div>
    </>
  )
}
