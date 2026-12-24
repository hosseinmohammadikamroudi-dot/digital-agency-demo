import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight, ClipboardList } from 'lucide-react'

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="portal-page-heading admin-page-heading">
      <div>
        <span className="eyebrow">
          <i className="eyebrow-dot" />
          {eyebrow}
        </span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action}
    </div>
  )
}

export function EmptyPanel({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="admin-empty">
      <span>
        <ClipboardList size={23} />
      </span>
      <strong>{title}</strong>
      <p>{description}</p>
      {action}
    </div>
  )
}

export function TablePager({
  page,
  pageSize,
  total,
  onPage,
  busy = false,
}: {
  page: number
  pageSize: number
  total: number
  onPage: (page: number) => void
  busy?: boolean
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages <= 1) return null
  return (
    <div className="admin-table-pager" aria-label="صفحه‌بندی">
      <span>
        صفحه {page.toLocaleString('fa-IR')} از {pages.toLocaleString('fa-IR')} · {total.toLocaleString('fa-IR')} مورد
      </span>
      <div>
        <button
          type="button"
          className="button button-outline admin-table-action"
          onClick={() => onPage(page - 1)}
          disabled={page <= 1 || busy}
        >
          <ChevronRight size={14} /> قبلی
        </button>
        <button
          type="button"
          className="button button-outline admin-table-action"
          onClick={() => onPage(page + 1)}
          disabled={page >= pages || busy}
        >
          بعدی <ChevronLeft size={14} />
        </button>
      </div>
    </div>
  )
}
