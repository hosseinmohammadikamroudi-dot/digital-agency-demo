import { useState } from 'react'
import { History, RefreshCw, RotateCcw } from 'lucide-react'
import { formatDateTime } from '../../data/portalOrder'
import { useAuditLogs } from '../../hooks/useAdminReports'
import { toApiError } from '../../lib/api/client'
import { EmptyPanel, PageHeading, TablePager } from './AdminUi'

const PAGE_SIZE = 20

const QUICK_ACTIONS = [
  { value: '', label: 'همه عملیات' },
  { value: 'refund.approved', label: 'تأیید بازپرداخت' },
  { value: 'refund.rejected', label: 'رد بازپرداخت' },
  { value: 'contract.signed', label: 'امضای قرارداد' },
  { value: 'payment.confirmed', label: 'تأیید پرداخت' },
]

export default function AdminAuditLogsPage() {
  const [action, setAction] = useState('')
  const [entityType, setEntityType] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)

  const params = {
    page,
    pageSize: PAGE_SIZE,
    ...(action.trim() ? { action: action.trim() } : {}),
    ...(entityType.trim() ? { entityType: entityType.trim() } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  }
  const logsQuery = useAuditLogs(params)
  const logs = logsQuery.data?.items ?? []

  const clearFilters = () => {
    setAction('')
    setEntityType('')
    setFrom('')
    setTo('')
    setPage(1)
  }

  return (
    <>
      <PageHeading
        eyebrow="SECURITY & AUDIT TRAIL"
        title="گزارش ممیزی"
        description="ثبت تغییرات مدیریتی حساس شامل تأیید یا رد بازپرداخت‌ها، تغییر وضعیت سفارش‌ها، صدور و ابطال فاکتورها، قراردادها، کاربران و تنظیمات. دسترسی به این گزارش با مجوز settings کنترل می‌شود."
        action={
          <button
            type="button"
            className="button button-outline"
            onClick={() => void logsQuery.refetch()}
            disabled={logsQuery.isFetching}
          >
            <RefreshCw size={15} /> به‌روزرسانی
          </button>
        }
      />
      <section className="portal-card admin-card">
        <div className="admin-billing-toolbar">
          <label>
            <span>عملیات</span>
            <input
              value={action}
              onChange={(event) => {
                setAction(event.target.value)
                setPage(1)
              }}
              list="audit-action-options"
              dir="ltr"
              placeholder="مثلاً refund.approved"
            />
            <datalist id="audit-action-options">
              {QUICK_ACTIONS.filter((item) => item.value).map((item) => (
                <option key={item.value} value={item.value} />
              ))}
            </datalist>
          </label>
          <label>
            <span>نوع موجودیت</span>
            <input
              value={entityType}
              onChange={(event) => {
                setEntityType(event.target.value)
                setPage(1)
              }}
              dir="ltr"
              placeholder="refund، order، invoice، ..."
            />
          </label>
          <label>
            <span>از تاریخ</span>
            <input
              type="date"
              value={from}
              dir="ltr"
              onChange={(event) => {
                setFrom(event.target.value)
                setPage(1)
              }}
            />
          </label>
          <label>
            <span>تا تاریخ</span>
            <input
              type="date"
              value={to}
              dir="ltr"
              onChange={(event) => {
                setTo(event.target.value)
                setPage(1)
              }}
            />
          </label>
          {(action || entityType || from || to) && (
            <button type="button" className="button button-outline admin-table-action" onClick={clearFilters}>
              <RotateCcw size={13} /> پاک‌کردن فیلترها
            </button>
          )}
        </div>
        {logsQuery.isLoading ? (
          <div className="portal-loading-row">
            <span className="auth-gate-spinner" aria-hidden="true" />
            در حال دریافت گزارش ممیزی...
          </div>
        ) : logsQuery.isError ? (
          <EmptyPanel
            title="دریافت گزارش ممیزی ناموفق بود"
            description={toApiError(logsQuery.error).message}
            action={
              <button type="button" className="button button-primary" onClick={() => void logsQuery.refetch()}>
                تلاش دوباره <RefreshCw size={15} />
              </button>
            }
          />
        ) : logs.length === 0 ? (
          <EmptyPanel
            title="رکوردی در گزارش ممیزی یافت نشد"
            description="عملیات مدیریتی موفق پس از این در گزارش ثبت می‌شوند؛ فیلترها را نیز می‌توانید تغییر دهید."
          />
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table audit-table">
                <thead>
                  <tr>
                    <th>زمان</th>
                    <th>کاربر</th>
                    <th>عملیات</th>
                    <th>موجودیت</th>
                    <th>IP</th>
                    <th>جزئیات</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td>{formatDateTime(log.createdAt)}</td>
                      <td>
                        <strong>{log.actorName || 'سیستم'}</strong>
                        {log.actorPhone && <small dir="ltr">{log.actorPhone}</small>}
                      </td>
                      <td>
                        <code className="audit-action-code">{log.action}</code>
                      </td>
                      <td>
                        <strong>{log.entityType}</strong>
                        {log.entityId && <small dir="ltr">{log.entityId}</small>}
                      </td>
                      <td dir="ltr">{log.ip || '—'}</td>
                      <td>
                        <details className="audit-details">
                          <summary>
                            <History size={13} /> مشاهده
                          </summary>
                          <pre dir="ltr">{JSON.stringify(log.metadata, null, 2)}</pre>
                          {log.userAgent && <small dir="ltr">{log.userAgent}</small>}
                        </details>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TablePager
              page={page}
              pageSize={PAGE_SIZE}
              total={logsQuery.data?.total ?? 0}
              onPage={setPage}
              busy={logsQuery.isFetching}
            />
          </>
        )}
      </section>
    </>
  )
}
