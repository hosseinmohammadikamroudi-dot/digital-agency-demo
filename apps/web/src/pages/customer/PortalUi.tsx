import { ArrowUpLeft, BriefcaseBusiness, ChevronLeft, FolderOpen } from 'lucide-react'
import { formatDate, formatMoney, type PortalOrder } from '../../data/portalOrder'
import { statusClass, statusText } from './portalUiHelpers'

export function EmptyState({
  title,
  description,
  actionHref = '/estimate',
  actionLabel = 'شروع برآورد پروژه',
}: {
  title: string
  description: string
  actionHref?: string
  actionLabel?: string
}) {
  return (
    <div className="portal-empty">
      <span>
        <FolderOpen size={27} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      <a className="button button-primary" href={actionHref}>
        {actionLabel}
        <ArrowUpLeft size={16} />
      </a>
    </div>
  )
}

export default function OrderRow({ order }: { order: PortalOrder }) {
  return (
    <a className="portal-order-row" href={`/account/orders/${order.id}`}>
      <span className="portal-order-icon">
        <BriefcaseBusiness size={19} />
      </span>
      <span className="portal-order-main">
        <strong>{order.title}</strong>
        <small>
          {order.code} · {formatDate(order.createdAt)}
        </small>
      </span>
      <span className={`portal-status ${statusClass(order.status)}`}>{statusText(order.status)}</span>
      <strong className="portal-order-amount">{formatMoney(order.total)}</strong>
      <ChevronLeft size={17} className="portal-row-arrow" />
    </a>
  )
}
