import { useState } from 'react'
import {
  AlertCircle,
  BarChart3,
  Check,
  Download,
  FileCheck2,
  FileText,
  RefreshCw,
  RotateCcw,
  Wallet,
} from 'lucide-react'
import {
  PDF_STATUS_LABELS,
  type ContractStatus,
  type InvoiceStatus,
  type PaymentProvider,
  type PaymentStatus,
} from '@agency/shared'
import {
  contractStatusClass,
  contractStatusLabel,
  invoiceStatusClass,
  invoiceStatusLabel,
  saveDownloadedBlob,
} from '../../data/billing'
import {
  PAYMENT_PROVIDER_LABELS,
  PAYMENT_STATUS_LABELS,
  formatDate,
  formatDateTime,
  formatMoney,
  paymentStatusClass,
} from '../../data/portalOrder'
import { useContractReport, useInvoiceReport, usePaymentReport, useReportOverview } from '../../hooks/useAdminReports'
import { adminApi, type ReportExportKind } from '../../lib/api/endpoints'
import { toApiError } from '../../lib/api/client'
import { EmptyPanel, PageHeading, TablePager } from './AdminUi'

type ReportTab = 'overview' | 'invoices' | 'payments' | 'contracts'

const PAGE_SIZE = 20

const TABS: Array<{ value: ReportTab; label: string; icon: typeof BarChart3 }> = [
  { value: 'overview', label: 'نمای کلی', icon: BarChart3 },
  { value: 'invoices', label: 'فاکتورها', icon: FileText },
  { value: 'payments', label: 'پرداخت‌ها', icon: Wallet },
  { value: 'contracts', label: 'قراردادها', icon: FileCheck2 },
]

function SummaryItem({ label, value, tone }: { label: string; value: string; tone?: 'positive' | 'negative' }) {
  return (
    <div className="report-summary-item">
      <span>{label}</span>
      <strong className={tone === 'positive' ? 'admin-positive' : tone === 'negative' ? 'report-negative' : undefined}>
        {value}
      </strong>
    </div>
  )
}

export default function AdminReportsPage() {
  const [tab, setTab] = useState<ReportTab>('overview')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [providerFilter, setProviderFilter] = useState('')
  const [queryFilter, setQueryFilter] = useState('')
  const [exporting, setExporting] = useState<ReportExportKind | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const range = { ...(from ? { from } : {}), ...(to ? { to } : {}) }

  const overviewQuery = useReportOverview(range, { enabled: tab === 'overview' })
  const invoiceParams = {
    page,
    pageSize: PAGE_SIZE,
    ...range,
    ...(statusFilter ? { status: statusFilter as InvoiceStatus } : {}),
    ...(queryFilter.trim() ? { query: queryFilter.trim() } : {}),
  }
  const paymentParams = {
    page,
    pageSize: PAGE_SIZE,
    ...range,
    ...(statusFilter ? { status: statusFilter as PaymentStatus } : {}),
    ...(providerFilter ? { provider: providerFilter as PaymentProvider } : {}),
    ...(queryFilter.trim() ? { query: queryFilter.trim() } : {}),
  }
  const contractParams = {
    page,
    pageSize: PAGE_SIZE,
    ...range,
    ...(statusFilter ? { status: statusFilter as ContractStatus } : {}),
  }
  const invoicesQuery = useInvoiceReport(invoiceParams, { enabled: tab === 'invoices' })
  const paymentsQuery = usePaymentReport(paymentParams, { enabled: tab === 'payments' })
  const contractsQuery = useContractReport(contractParams, { enabled: tab === 'contracts' })

  const changeTab = (next: ReportTab) => {
    setTab(next)
    setPage(1)
    setStatusFilter('')
    setProviderFilter('')
    setQueryFilter('')
    setError(null)
    setNotice(null)
  }

  const exportCsv = async (kind: ReportExportKind) => {
    setExporting(kind)
    setError(null)
    setNotice(null)
    try {
      const params: Record<string, string | number | undefined> = { ...range }
      if (tab === 'invoices' || tab === 'contracts') {
        if (statusFilter) params.status = statusFilter
        if (tab === 'invoices' && queryFilter.trim()) params.query = queryFilter.trim()
      }
      if (tab === 'payments') {
        if (statusFilter) params.status = statusFilter
        if (providerFilter) params.provider = providerFilter
        if (queryFilter.trim()) params.query = queryFilter.trim()
      }
      const file = await adminApi.exportReportCsv(kind, params)
      saveDownloadedBlob(file.blob, file.filename)
      setNotice(`خروجی CSV ${file.filename ? `«${file.filename}» ` : ''}آماده و دانلود شد.`)
    } catch (exportError) {
      setError(toApiError(exportError).message)
    } finally {
      setExporting(null)
    }
  }

  const refreshActive = () => {
    if (tab === 'overview') void overviewQuery.refetch()
    else if (tab === 'invoices') void invoicesQuery.refetch()
    else if (tab === 'payments') void paymentsQuery.refetch()
    else void contractsQuery.refetch()
  }

  const activeFetching =
    tab === 'overview'
      ? overviewQuery.isFetching
      : tab === 'invoices'
        ? invoicesQuery.isFetching
        : tab === 'payments'
          ? paymentsQuery.isFetching
          : contractsQuery.isFetching

  return (
    <>
      <PageHeading
        eyebrow="ANALYTICS & REPORTS"
        title="گزارش‌ها و خروجی‌ها"
        description="درآمد خالص در هر بازه برابر پرداخت‌های موفق در بازه منهای بازپرداخت‌های تأییدشده در همان بازه است. خروجی‌های CSV با UTF-8 BOM، محافظت از تزریق فرمول و سازگار با Excel تولید می‌شوند."
        action={
          <button type="button" className="button button-outline" onClick={refreshActive} disabled={activeFetching}>
            <RefreshCw size={15} /> به‌روزرسانی
          </button>
        }
      />
      {error && (
        <div className="portal-error-banner" role="alert">
          <AlertCircle size={18} />
          <div>
            <strong>عملیات انجام نشد</strong>
            <span>{error}</span>
          </div>
        </div>
      )}
      {notice && (
        <div className="portal-success-banner" role="status">
          <Check size={18} />
          <div>
            <strong>{notice}</strong>
          </div>
        </div>
      )}

      <section className="portal-card admin-card">
        <div className="admin-report-topbar">
          <div className="portal-filter-tabs admin-report-tabs" role="tablist" aria-label="بخش‌های گزارش">
            {TABS.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.value}
                  className={tab === item.value ? 'active' : ''}
                  onClick={() => changeTab(item.value)}
                >
                  <Icon size={14} /> {item.label}
                </button>
              )
            })}
          </div>
          <div className="admin-report-range">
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
            {(from || to) && (
              <button
                type="button"
                className="button button-outline admin-table-action"
                onClick={() => {
                  setFrom('')
                  setTo('')
                  setPage(1)
                }}
              >
                <RotateCcw size={13} /> حذف بازه
              </button>
            )}
          </div>
        </div>

        {tab === 'overview' ? (
          overviewQuery.isLoading ? (
            <div className="portal-loading-row">
              <span className="auth-gate-spinner" aria-hidden="true" />
              در حال محاسبه گزارش...
            </div>
          ) : overviewQuery.isError ? (
            <EmptyPanel
              title="دریافت گزارش ناموفق بود"
              description={toApiError(overviewQuery.error).message}
              action={
                <button type="button" className="button button-primary" onClick={() => void overviewQuery.refetch()}>
                  تلاش دوباره <RefreshCw size={15} />
                </button>
              }
            />
          ) : overviewQuery.data ? (
            (() => {
              const data = overviewQuery.data
              return (
                <div className="admin-report-content">
                  <p className="admin-report-range-note">
                    بازه گزارش:{' '}
                    {data.range.from || data.range.to
                      ? `${data.range.from ? formatDate(data.range.from) : 'ابتدا'} تا ${
                          data.range.to ? formatDate(data.range.to) : 'اکنون'
                        }`
                      : 'همه زمان‌ها'}
                  </p>
                  <div className="portal-stats-grid admin-metrics">
                    <article className="portal-stat admin-stat">
                      <span className="portal-stat-icon blue">
                        <Wallet size={18} />
                      </span>
                      <small>درآمد ناخالص پرداخت‌شده</small>
                      <strong>{formatMoney(data.revenue.grossPaid)}</strong>
                      <span>{data.revenue.paymentsCount.toLocaleString('fa-IR')} پرداخت در بازه</span>
                    </article>
                    <article className="portal-stat admin-stat">
                      <span className="portal-stat-icon amber">
                        <RotateCcw size={18} />
                      </span>
                      <small>بازپرداخت‌های تأییدشده</small>
                      <strong>{formatMoney(data.revenue.refunds)}</strong>
                      <span>ثبت‌شده در بازه گزارش</span>
                    </article>
                    <article className="portal-stat admin-stat">
                      <span className="portal-stat-icon green">
                        <BarChart3 size={18} />
                      </span>
                      <small>درآمد خالص</small>
                      <strong>{formatMoney(data.revenue.net)}</strong>
                      <span>ناخالص منهای بازپرداخت‌های تأییدشده</span>
                    </article>
                    <article className="portal-stat admin-stat">
                      <span className="portal-stat-icon violet">
                        <FileText size={18} />
                      </span>
                      <small>مطالبات معوق</small>
                      <strong>{formatMoney(data.receivables.unpaidInvoicesTotal)}</strong>
                      <span>
                        {data.receivables.unpaidInvoicesCount.toLocaleString('fa-IR')} فاکتور صادرشده پرداخت‌نشده
                      </span>
                    </article>
                  </div>
                  <div className="admin-report-grid">
                    <section className="report-breakdown-card">
                      <h4>فاکتورها</h4>
                      <SummaryItem label="پیش‌نویس" value={data.invoices.draft.toLocaleString('fa-IR')} />
                      <SummaryItem label="صادرشده" value={data.invoices.issued.toLocaleString('fa-IR')} />
                      <SummaryItem
                        label="پرداخت‌شده"
                        value={data.invoices.paid.toLocaleString('fa-IR')}
                        tone="positive"
                      />
                      <SummaryItem label="باطل‌شده" value={data.invoices.void.toLocaleString('fa-IR')} />
                      <SummaryItem label="جمع مبلغ فاکتورها" value={formatMoney(data.invoices.totalAmount)} />
                      <SummaryItem label="جمع مالیات" value={formatMoney(data.invoices.taxAmount)} />
                    </section>
                    <section className="report-breakdown-card">
                      <h4>سفارش‌ها</h4>
                      <SummaryItem label="کل سفارش‌ها" value={data.orders.total.toLocaleString('fa-IR')} />
                      <SummaryItem label="ثبت‌شده" value={data.orders.submitted.toLocaleString('fa-IR')} />
                      <SummaryItem label="در حال بررسی" value={data.orders.reviewing.toLocaleString('fa-IR')} />
                      <SummaryItem label="در حال اجرا" value={data.orders.in_progress.toLocaleString('fa-IR')} />
                      <SummaryItem
                        label="تحویل‌شده"
                        value={data.orders.completed.toLocaleString('fa-IR')}
                        tone="positive"
                      />
                      <SummaryItem label="لغوشده" value={data.orders.cancelled.toLocaleString('fa-IR')} />
                    </section>
                    <section className="report-breakdown-card">
                      <h4>قراردادها</h4>
                      <SummaryItem label="کل قراردادها" value={data.contracts.total.toLocaleString('fa-IR')} />
                      <SummaryItem label="پیش‌نویس" value={data.contracts.draft.toLocaleString('fa-IR')} />
                      <SummaryItem
                        label="در انتظار امضا"
                        value={data.contracts.pending_signature.toLocaleString('fa-IR')}
                      />
                      <SummaryItem
                        label="امضاشده"
                        value={data.contracts.signed.toLocaleString('fa-IR')}
                        tone="positive"
                      />
                      <SummaryItem label="لغوشده" value={data.contracts.cancelled.toLocaleString('fa-IR')} />
                    </section>
                    <section className="report-breakdown-card">
                      <h4>بازپرداخت‌ها (بر اساس تاریخ ثبت)</h4>
                      <SummaryItem label="در انتظار بررسی" value={data.refunds.pending.toLocaleString('fa-IR')} />
                      <SummaryItem
                        label="تأییدشده"
                        value={data.refunds.approved.toLocaleString('fa-IR')}
                        tone="positive"
                      />
                      <SummaryItem label="ردشده" value={data.refunds.rejected.toLocaleString('fa-IR')} />
                      <SummaryItem label="مبلغ تأییدشده" value={formatMoney(data.refunds.approvedAmount)} />
                      <SummaryItem label="مبلغ در انتظار" value={formatMoney(data.refunds.pendingAmount)} />
                    </section>
                  </div>
                </div>
              )
            })()
          ) : null
        ) : (
          <>
            <div className="admin-billing-toolbar">
              {tab === 'invoices' && (
                <label>
                  <span>وضعیت فاکتور</span>
                  <select
                    value={statusFilter}
                    onChange={(event) => {
                      setStatusFilter(event.target.value)
                      setPage(1)
                    }}
                  >
                    <option value="">همه وضعیت‌ها</option>
                    <option value="draft">پیش‌نویس</option>
                    <option value="issued">صادرشده</option>
                    <option value="paid">پرداخت‌شده</option>
                    <option value="void">باطل‌شده</option>
                  </select>
                </label>
              )}
              {tab === 'payments' && (
                <>
                  <label>
                    <span>وضعیت پرداخت</span>
                    <select
                      value={statusFilter}
                      onChange={(event) => {
                        setStatusFilter(event.target.value)
                        setPage(1)
                      }}
                    >
                      <option value="">همه وضعیت‌ها</option>
                      <option value="pending">در انتظار</option>
                      <option value="paid">پرداخت‌شده</option>
                      <option value="failed">ناموفق</option>
                      <option value="refunded">بازپرداخت‌شده</option>
                      <option value="cancelled">لغوشده</option>
                    </select>
                  </label>
                  <label>
                    <span>درگاه</span>
                    <select
                      value={providerFilter}
                      onChange={(event) => {
                        setProviderFilter(event.target.value)
                        setPage(1)
                      }}
                    >
                      <option value="">همه درگاه‌ها</option>
                      <option value="demo">دمو</option>
                      <option value="zarinpal">زرین‌پال</option>
                      <option value="idpay">آیدی‌پی</option>
                      <option value="manual">دستی</option>
                    </select>
                  </label>
                </>
              )}
              {tab === 'contracts' && (
                <label>
                  <span>وضعیت قرارداد</span>
                  <select
                    value={statusFilter}
                    onChange={(event) => {
                      setStatusFilter(event.target.value)
                      setPage(1)
                    }}
                  >
                    <option value="">همه وضعیت‌ها</option>
                    <option value="draft">پیش‌نویس</option>
                    <option value="pending_signature">در انتظار امضا</option>
                    <option value="signed">امضاشده</option>
                    <option value="cancelled">لغوشده</option>
                  </select>
                </label>
              )}
              {tab !== 'contracts' && (
                <label>
                  <span>جست‌وجو</span>
                  <input
                    value={queryFilter}
                    onChange={(event) => {
                      setQueryFilter(event.target.value)
                      setPage(1)
                    }}
                    placeholder={
                      tab === 'invoices' ? 'شماره فاکتور، نام یا تلفن خریدار' : 'کد سفارش، نام مشتری، تلفن یا رسید'
                    }
                  />
                </label>
              )}
              <button
                type="button"
                className="button button-primary admin-export-button"
                onClick={() => void exportCsv(tab)}
                disabled={exporting !== null}
              >
                <Download size={15} />
                {exporting === tab
                  ? 'در حال تهیه خروجی...'
                  : `خروجی CSV ${TABS.find((item) => item.value === tab)?.label ?? ''}`}
              </button>
            </div>

            {tab === 'invoices' ? (
              invoicesQuery.isLoading ? (
                <div className="portal-loading-row">
                  <span className="auth-gate-spinner" aria-hidden="true" />
                  در حال دریافت گزارش فاکتورها...
                </div>
              ) : invoicesQuery.isError ? (
                <EmptyPanel
                  title="دریافت گزارش فاکتورها ناموفق بود"
                  description={toApiError(invoicesQuery.error).message}
                  action={
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={() => void invoicesQuery.refetch()}
                    >
                      تلاش دوباره <RefreshCw size={15} />
                    </button>
                  }
                />
              ) : invoicesQuery.data ? (
                <>
                  <div className="report-summary-grid">
                    <SummaryItem
                      label="تعداد فاکتور"
                      value={invoicesQuery.data.summary.count.toLocaleString('fa-IR')}
                    />
                    <SummaryItem label="جمع کل" value={formatMoney(invoicesQuery.data.summary.totalAmount)} />
                    <SummaryItem label="جمع اقلام" value={formatMoney(invoicesQuery.data.summary.subtotal)} />
                    <SummaryItem label="مالیات" value={formatMoney(invoicesQuery.data.summary.taxAmount)} />
                    <SummaryItem
                      label="پرداخت‌شده"
                      value={formatMoney(invoicesQuery.data.summary.paidAmount)}
                      tone="positive"
                    />
                    <SummaryItem
                      label="پرداخت‌نشده"
                      value={formatMoney(invoicesQuery.data.summary.unpaidAmount)}
                      tone="negative"
                    />
                  </div>
                  {invoicesQuery.data.items.length ? (
                    <>
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>شماره</th>
                              <th>سفارش / خریدار</th>
                              <th>مبلغ</th>
                              <th>مالیات</th>
                              <th>وضعیت</th>
                              <th>سند PDF</th>
                              <th>تاریخ صدور</th>
                            </tr>
                          </thead>
                          <tbody>
                            {invoicesQuery.data.items.map((invoice) => (
                              <tr key={invoice.id}>
                                <td dir="ltr">
                                  <code>{invoice.number}</code>
                                </td>
                                <td>
                                  <strong>{invoice.order.code}</strong>
                                  <small>
                                    {invoice.order.customer.fullName || invoice.buyerName || 'مشتری'}
                                    {invoice.order.customer.phone ? ` · ${invoice.order.customer.phone}` : ''}
                                  </small>
                                </td>
                                <td>{formatMoney(invoice.amount)}</td>
                                <td>{formatMoney(invoice.taxAmount)}</td>
                                <td>
                                  <span className={`portal-status ${invoiceStatusClass(invoice.status)}`}>
                                    {invoiceStatusLabel(invoice.status)}
                                  </span>
                                </td>
                                <td>{PDF_STATUS_LABELS[invoice.pdfStatus] ?? invoice.pdfStatus}</td>
                                <td>{formatDate(invoice.issuedAt ?? invoice.createdAt)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <TablePager
                        page={page}
                        pageSize={PAGE_SIZE}
                        total={invoicesQuery.data.total}
                        onPage={setPage}
                        busy={invoicesQuery.isFetching}
                      />
                    </>
                  ) : (
                    <EmptyPanel
                      title="فاکتوری در این بازه یافت نشد"
                      description="بازه تاریخ یا فیلترها را تغییر دهید."
                    />
                  )}
                </>
              ) : null
            ) : tab === 'payments' ? (
              paymentsQuery.isLoading ? (
                <div className="portal-loading-row">
                  <span className="auth-gate-spinner" aria-hidden="true" />
                  در حال دریافت گزارش پرداخت‌ها...
                </div>
              ) : paymentsQuery.isError ? (
                <EmptyPanel
                  title="دریافت گزارش پرداخت‌ها ناموفق بود"
                  description={toApiError(paymentsQuery.error).message}
                  action={
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={() => void paymentsQuery.refetch()}
                    >
                      تلاش دوباره <RefreshCw size={15} />
                    </button>
                  }
                />
              ) : paymentsQuery.data ? (
                <>
                  <div className="report-summary-grid">
                    <SummaryItem
                      label="تعداد پرداخت"
                      value={paymentsQuery.data.summary.count.toLocaleString('fa-IR')}
                    />
                    <SummaryItem label="درآمد ناخالص" value={formatMoney(paymentsQuery.data.summary.grossPaid)} />
                    <SummaryItem
                      label="بازپرداخت‌های تأییدشده"
                      value={formatMoney(paymentsQuery.data.summary.refunds)}
                      tone="negative"
                    />
                    <SummaryItem
                      label="درآمد خالص"
                      value={formatMoney(paymentsQuery.data.summary.net)}
                      tone="positive"
                    />
                  </div>
                  {paymentsQuery.data.items.length ? (
                    <>
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>سفارش / مشتری</th>
                              <th>رسید</th>
                              <th>درگاه</th>
                              <th>مبلغ</th>
                              <th>بازپرداخت‌شده</th>
                              <th>وضعیت</th>
                              <th>تاریخ پرداخت</th>
                            </tr>
                          </thead>
                          <tbody>
                            {paymentsQuery.data.items.map((payment) => (
                              <tr key={payment.id}>
                                <td>
                                  <strong>{payment.order.code}</strong>
                                  <small>
                                    {payment.order.customer.fullName || 'مشتری'}
                                    {payment.order.customer.phone ? ` · ${payment.order.customer.phone}` : ''}
                                  </small>
                                </td>
                                <td dir="ltr">{payment.receipt ?? '—'}</td>
                                <td>{PAYMENT_PROVIDER_LABELS[payment.provider] ?? payment.provider}</td>
                                <td>{formatMoney(payment.amount)}</td>
                                <td>{formatMoney(payment.refundedAmount)}</td>
                                <td>
                                  <span className={`portal-status ${paymentStatusClass(payment.status)}`}>
                                    {PAYMENT_STATUS_LABELS[payment.status]}
                                  </span>
                                </td>
                                <td>{payment.paidAt ? formatDateTime(payment.paidAt) : '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <TablePager
                        page={page}
                        pageSize={PAGE_SIZE}
                        total={paymentsQuery.data.total}
                        onPage={setPage}
                        busy={paymentsQuery.isFetching}
                      />
                    </>
                  ) : (
                    <EmptyPanel
                      title="پرداختی در این بازه یافت نشد"
                      description="بازه تاریخ یا فیلترها را تغییر دهید."
                    />
                  )}
                </>
              ) : null
            ) : contractsQuery.isLoading ? (
              <div className="portal-loading-row">
                <span className="auth-gate-spinner" aria-hidden="true" />
                در حال دریافت گزارش قراردادها...
              </div>
            ) : contractsQuery.isError ? (
              <EmptyPanel
                title="دریافت گزارش قراردادها ناموفق بود"
                description={toApiError(contractsQuery.error).message}
                action={
                  <button type="button" className="button button-primary" onClick={() => void contractsQuery.refetch()}>
                    تلاش دوباره <RefreshCw size={15} />
                  </button>
                }
              />
            ) : contractsQuery.data ? (
              <>
                <div className="report-summary-grid">
                  <SummaryItem
                    label="تعداد قرارداد"
                    value={contractsQuery.data.summary.count.toLocaleString('fa-IR')}
                  />
                  <SummaryItem
                    label="امضاشده"
                    value={contractsQuery.data.summary.signedCount.toLocaleString('fa-IR')}
                    tone="positive"
                  />
                  <SummaryItem
                    label="در انتظار امضا"
                    value={contractsQuery.data.summary.pendingCount.toLocaleString('fa-IR')}
                  />
                  <SummaryItem
                    label="لغوشده"
                    value={contractsQuery.data.summary.cancelledCount.toLocaleString('fa-IR')}
                    tone="negative"
                  />
                </div>
                {contractsQuery.data.items.length ? (
                  <>
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>عنوان</th>
                            <th>سفارش / مشتری</th>
                            <th>وضعیت</th>
                            <th>سند PDF</th>
                            <th>تاریخ امضا</th>
                            <th>تاریخ ایجاد</th>
                          </tr>
                        </thead>
                        <tbody>
                          {contractsQuery.data.items.map((contract) => (
                            <tr key={contract.id}>
                              <td>
                                <strong>{contract.title}</strong>
                              </td>
                              <td>
                                <strong>{contract.order.code}</strong>
                                <small>
                                  {contract.order.customer.fullName || 'مشتری'}
                                  {contract.order.customer.phone ? ` · ${contract.order.customer.phone}` : ''}
                                </small>
                              </td>
                              <td>
                                <span className={`portal-status ${contractStatusClass(contract.status)}`}>
                                  {contractStatusLabel(contract.status)}
                                </span>
                              </td>
                              <td>{PDF_STATUS_LABELS[contract.pdfStatus] ?? contract.pdfStatus}</td>
                              <td>{contract.signedAt ? formatDateTime(contract.signedAt) : '—'}</td>
                              <td>{formatDate(contract.createdAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <TablePager
                      page={page}
                      pageSize={PAGE_SIZE}
                      total={contractsQuery.data.total}
                      onPage={setPage}
                      busy={contractsQuery.isFetching}
                    />
                  </>
                ) : (
                  <EmptyPanel
                    title="قراردادی در این بازه یافت نشد"
                    description="بازه تاریخ یا فیلترها را تغییر دهید."
                  />
                )}
              </>
            ) : null}
          </>
        )}
      </section>
    </>
  )
}
