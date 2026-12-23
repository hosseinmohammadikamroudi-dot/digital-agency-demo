import { useState } from 'react'
import { AlertCircle, Building2, Check, Download, FileText, Receipt, RefreshCw, UserRound } from 'lucide-react'
import { formatDate, formatMoney } from '../../data/portalOrder'
import { formatTaxRate, invoiceStatusClass, invoiceStatusLabel, openFileDownload } from '../../data/billing'
import { useDownloadInvoice, useInvoiceDetail, useInvoices } from '../../hooks/useBilling'
import { toApiError } from '../../lib/api/client'
import { EmptyState } from './PortalUi'

export default function InvoicesPage() {
  const invoicesQuery = useInvoices({ pageSize: 50 })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const downloadInvoice = useDownloadInvoice()

  const items = invoicesQuery.data?.items ?? []
  const effectiveId = selectedId ?? items[0]?.id ?? null
  const detailQuery = useInvoiceDetail(effectiveId)
  const detail = detailQuery.data
  const selectedListItem = items.find((item) => item.id === effectiveId)

  const download = async (id: string) => {
    setActionError(null)
    setNotice(null)
    try {
      const response = await downloadInvoice.mutateAsync({ id })
      openFileDownload(response)
      setNotice(
        response.format === 'pdf'
          ? 'فایل PDF فاکتور آماده شد و در زبانه جدید باز شد.'
          : 'نسخه HTML قابل چاپ فاکتور آماده شد و در زبانه جدید باز شد.',
      )
    } catch (error) {
      setActionError(toApiError(error).message)
    }
  }

  return (
    <>
      <div className="portal-page-heading">
        <div>
          <span className="eyebrow">
            <i className="eyebrow-dot" />
            مدارک مالی
          </span>
          <h2>فاکتورها</h2>
          <p>فاکتورهای صادرشده، ریز اقلام، مالیات بر ارزش افزوده و نسخه قابل دانلود هر سفارش را مشاهده کنید.</p>
        </div>
        <button
          type="button"
          className="button button-outline"
          onClick={() => void invoicesQuery.refetch()}
          disabled={invoicesQuery.isFetching}
        >
          <RefreshCw size={15} /> به‌روزرسانی
        </button>
      </div>
      {actionError && (
        <div className="portal-error-banner" role="alert">
          <AlertCircle size={18} />
          <div>
            <strong>دانلود فاکتور ناموفق بود</strong>
            <span>{actionError}</span>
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
      {invoicesQuery.isLoading ? (
        <div className="portal-card">
          <div className="portal-loading-row">
            <span className="auth-gate-spinner" aria-hidden="true" />
            در حال دریافت فاکتورها...
          </div>
        </div>
      ) : invoicesQuery.isError ? (
        <div className="portal-card">
          <div className="portal-empty">
            <span>
              <AlertCircle size={27} />
            </span>
            <h3>دریافت فاکتورها ناموفق بود</h3>
            <p>{toApiError(invoicesQuery.error).message}</p>
            <button type="button" className="button button-primary" onClick={() => void invoicesQuery.refetch()}>
              تلاش دوباره <RefreshCw size={15} />
            </button>
          </div>
        </div>
      ) : items.length > 0 ? (
        <>
          <div className="portal-invoice-grid">
            {items.map((invoice) => (
              <article
                className={`portal-invoice-card ${invoice.id === effectiveId ? 'is-selected' : ''}`}
                key={invoice.id}
              >
                <div className="portal-invoice-head">
                  <span>
                    <Receipt size={19} />
                  </span>
                  <small dir="ltr">{invoice.number}</small>
                </div>
                <h3>{invoice.order.title}</h3>
                <p>
                  {invoice.order.code} · صدور: {formatDate(invoice.issuedAt ?? invoice.createdAt)}
                </p>
                <div className="portal-invoice-total">
                  <small>مبلغ فاکتور (با مالیات)</small>
                  <strong>{formatMoney(invoice.amount)}</strong>
                  <small className="portal-invoice-tax">
                    مالیات {formatTaxRate(invoice.taxRate)}: {formatMoney(invoice.taxAmount)} · خالص{' '}
                    {formatMoney(invoice.subtotal)}
                  </small>
                </div>
                <div className="portal-invoice-foot">
                  <span className={`portal-status ${invoiceStatusClass(invoice.status)}`}>
                    {invoiceStatusLabel(invoice.status)}
                  </span>
                  <div className="portal-invoice-actions">
                    <button type="button" className="button button-outline" onClick={() => setSelectedId(invoice.id)}>
                      <FileText size={14} /> جزئیات
                    </button>
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={downloadInvoice.isPending && downloadInvoice.variables?.id === invoice.id}
                      onClick={() => void download(invoice.id)}
                    >
                      <Download size={14} /> دانلود
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {effectiveId && (
            <section className="portal-card billing-detail-card" aria-label="جزئیات فاکتور">
              <div className="portal-card-heading">
                <div>
                  <span className="portal-card-eyebrow">جزئیات فاکتور</span>
                  <h3 dir="ltr">{detail?.number ?? selectedListItem?.number ?? '—'}</h3>
                  <p>{selectedListItem ? `${selectedListItem.order.code} · ${selectedListItem.order.title}` : ''}</p>
                </div>
                <button
                  type="button"
                  className="button button-primary admin-save-button"
                  disabled={downloadInvoice.isPending}
                  onClick={() => void download(effectiveId)}
                >
                  <Download size={15} /> دانلود PDF / نسخه چاپی
                </button>
              </div>
              {detailQuery.isLoading ? (
                <div className="portal-loading-row">
                  <span className="auth-gate-spinner" aria-hidden="true" />
                  در حال دریافت جزئیات فاکتور...
                </div>
              ) : detailQuery.isError ? (
                <div className="portal-error-banner" role="alert">
                  <AlertCircle size={18} />
                  <div>
                    <strong>دریافت جزئیات فاکتور ناموفق بود</strong>
                    <span>{toApiError(detailQuery.error).message}</span>
                  </div>
                </div>
              ) : detail ? (
                <div className="billing-detail-body">
                  <div className="billing-parties-grid">
                    <div className="billing-party">
                      <span className="billing-party-icon">
                        <Building2 size={18} />
                      </span>
                      <div>
                        <strong>فروشنده</strong>
                        <p>{detail.seller.legalName || detail.seller.name}</p>
                        <small>
                          {detail.seller.address}
                          {detail.seller.postalCode ? ` · کدپستی ${detail.seller.postalCode}` : ''}
                        </small>
                        <small dir="ltr">
                          {[detail.seller.phone, detail.seller.email, detail.seller.website]
                            .filter(Boolean)
                            .join(' · ')}
                        </small>
                        {detail.seller.economicCode && <small>شناسه اقتصادی: {detail.seller.economicCode}</small>}
                      </div>
                    </div>
                    <div className="billing-party">
                      <span className="billing-party-icon">
                        <UserRound size={18} />
                      </span>
                      <div>
                        <strong>خریدار</strong>
                        <p>{detail.buyerName}</p>
                        <small dir="ltr">{detail.buyerPhone}</small>
                        {detail.buyerEmail && <small dir="ltr">{detail.buyerEmail}</small>}
                        <small>{detail.buyerAddress}</small>
                        {detail.buyerNationalId && <small>کد ملی: {detail.buyerNationalId}</small>}
                        {detail.buyerEconomicCode && <small>شناسه اقتصادی: {detail.buyerEconomicCode}</small>}
                      </div>
                    </div>
                  </div>
                  <div className="billing-meta-row">
                    <span>تاریخ صدور: {formatDate(detail.issuedAt ?? detail.createdAt)}</span>
                    {detail.dueAt && <span>تاریخ سررسید: {formatDate(detail.dueAt)}</span>}
                    {detail.paidAt && <span>تاریخ پرداخت: {formatDate(detail.paidAt)}</span>}
                    <span>وضعیت: {invoiceStatusLabel(detail.status)}</span>
                  </div>
                  <div className="table-wrap">
                    <table className="admin-table billing-items-table">
                      <thead>
                        <tr>
                          <th>شرح</th>
                          <th>تعداد</th>
                          <th>مبلغ واحد</th>
                          <th>جمع</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail.items.map((item) => (
                          <tr key={item.id}>
                            <td>{item.description}</td>
                            <td>{item.quantity.toLocaleString('fa-IR')}</td>
                            <td>{formatMoney(item.unitPrice)}</td>
                            <td>{formatMoney(item.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="billing-totals">
                    <div>
                      <span>جمع اقلام (بدون مالیات)</span>
                      <strong>{formatMoney(detail.subtotal)}</strong>
                    </div>
                    <div>
                      <span>مالیات بر ارزش افزوده ({formatTaxRate(detail.taxRate)})</span>
                      <strong>{formatMoney(detail.taxAmount)}</strong>
                    </div>
                    <div className="billing-total-final">
                      <span>مبلغ نهایی قابل پرداخت</span>
                      <strong>{formatMoney(detail.amount)}</strong>
                    </div>
                  </div>
                  <small className="portal-disclaimer">
                    این سند فاکتور داخلی استودیو است و تا زمان اتصال به سامانه مؤدیان، فاکتور رسمی مالیاتی با شناسه یکتا
                    محسوب نمی‌شود. نسخه دانلودی در زمان درخواست از روی داده‌های ثبت‌شده تولید می‌شود.
                  </small>
                </div>
              ) : null}
            </section>
          )}
        </>
      ) : (
        <div className="portal-card">
          <EmptyState
            title="فاکتوری ثبت نشده است"
            description="پس از تأیید پرداخت سفارش، فاکتور به‌صورت خودکار صادر می‌شود و در این بخش قابل مشاهده و دانلود است."
          />
        </div>
      )}
    </>
  )
}
