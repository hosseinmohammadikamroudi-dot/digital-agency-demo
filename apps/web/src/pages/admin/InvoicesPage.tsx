import { useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Check,
  Download,
  FileText,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react'
import type { InvoiceCreateInput, InvoiceStatus } from '@agency/shared'
import { formatDate, formatMoney } from '../../data/portalOrder'
import { formatTaxRate, invoiceStatusClass, invoiceStatusLabel, openFileDownload } from '../../data/billing'
import {
  useAdminInvoiceDetail,
  useAdminInvoices,
  useCreateAdminInvoice,
  useDownloadInvoice,
  useRegenerateAdminInvoice,
  useVoidAdminInvoice,
} from '../../hooks/useBilling'
import { useOrders } from '../../hooks/useOrders'
import { useAuth } from '../../auth/useAuth'
import { toApiError } from '../../lib/api/client'
import { EmptyPanel, PageHeading } from './AdminUi'

type ItemDraft = { description: string; quantity: string; unitPrice: string }

const EMPTY_ITEM: ItemDraft = { description: '', quantity: '1', unitPrice: '' }

export default function AdminInvoicesPage() {
  const { hasPermission } = useAuth()
  const canSeeOrders = hasPermission('orders')
  const ordersQuery = useOrders({ enabled: canSeeOrders })
  const [statusFilter, setStatusFilter] = useState<'' | InvoiceStatus>('')
  const [queryFilter, setQueryFilter] = useState('')
  const listParams = {
    pageSize: 50,
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(queryFilter.trim() ? { query: queryFilter.trim() } : {}),
  }
  const invoicesQuery = useAdminInvoices(listParams)
  const downloadInvoice = useDownloadInvoice()
  const createInvoice = useCreateAdminInvoice()
  const regenerateInvoice = useRegenerateAdminInvoice()
  const voidInvoice = useVoidAdminInvoice()

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [orderId, setOrderId] = useState('')
  const [taxRate, setTaxRate] = useState('10')
  const [dueAt, setDueAt] = useState('')
  const [items, setItems] = useState<ItemDraft[]>([{ ...EMPTY_ITEM }])

  const invoices = invoicesQuery.data?.items ?? []
  const effectiveId = selectedId ?? invoices[0]?.id ?? null
  const detailQuery = useAdminInvoiceDetail(effectiveId)
  const detail = detailQuery.data
  const filteredOrders = ordersQuery.data ?? []

  const applyFilters = async () => {
    await invoicesQuery.refetch()
  }

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setNotice(null)
    if (!orderId.trim()) {
      setError('سفارش مربوط به فاکتور را انتخاب کنید.')
      return
    }
    const parsedTax = Number(taxRate)
    if (!Number.isFinite(parsedTax) || parsedTax < 0 || parsedTax > 100) {
      setError('نرخ مالیات باید عددی بین ۰ تا ۱۰۰ باشد.')
      return
    }
    const parsedItems = items
      .filter((item) => item.description.trim() || item.unitPrice.trim())
      .map((item) => ({
        description: item.description.trim(),
        quantity: Number(item.quantity || '1'),
        unitPrice: Number(item.unitPrice),
      }))
    for (const item of parsedItems) {
      if (!item.description) {
        setError('توضیح همه ردیف‌های فاکتور الزامی است.')
        return
      }
      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        setError('تعداد هر ردیف باید عدد صحیح و حداقل ۱ باشد.')
        return
      }
      if (!Number.isInteger(item.unitPrice) || item.unitPrice < 0) {
        setError('مبلغ واحد هر ردیف باید عدد صحیح و غیرمنفی باشد.')
        return
      }
    }
    const input: InvoiceCreateInput = {
      orderId: orderId.trim(),
      taxRate: parsedTax,
      ...(dueAt ? { dueAt: new Date(dueAt).toISOString() } : {}),
      ...(parsedItems.length > 0 ? { items: parsedItems } : {}),
    }
    try {
      const { invoice } = await createInvoice.mutateAsync(input)
      setSelectedId(invoice.id)
      setNotice(`فاکتور ${invoice.number} برای سفارش صادر شد.`)
      setShowCreate(false)
      setOrderId('')
      setDueAt('')
      setTaxRate('10')
      setItems([{ ...EMPTY_ITEM }])
      await invoicesQuery.refetch()
    } catch (createError) {
      setError(toApiError(createError).message)
    }
  }

  const download = async (id: string) => {
    setError(null)
    setNotice(null)
    try {
      const response = await downloadInvoice.mutateAsync({ id, scope: 'admin' })
      openFileDownload(response)
      setNotice(
        response.format === 'pdf'
          ? 'فایل PDF فاکتور آماده شد و در زبانه جدید باز شد.'
          : 'نسخه HTML قابل چاپ فاکتور آماده شد و در زبانه جدید باز شد.',
      )
    } catch (downloadError) {
      setError(toApiError(downloadError).message)
    }
  }

  const regenerate = async (id: string) => {
    setError(null)
    setNotice(null)
    try {
      await regenerateInvoice.mutateAsync(id)
      setNotice('نسخه فاکتور بازتولید شد.')
    } catch (regenError) {
      setError(toApiError(regenError).message)
    }
  }

  const voidSelected = async (id: string) => {
    if (!window.confirm('این فاکتور باطل شود؟ پس از ابطال، فاکتور جدیدی برای سفارش قابل صدور است.')) return
    setError(null)
    setNotice(null)
    try {
      const { invoice } = await voidInvoice.mutateAsync(id)
      setNotice(`فاکتور ${invoice.number} باطل شد.`)
      await invoicesQuery.refetch()
    } catch (voidError) {
      setError(toApiError(voidError).message)
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="BILLING & INVOICES"
        title="مدیریت فاکتورها"
        description="فاکتورهای داخلی سفارش‌ها را صادر، مشاهده، دانلود و مدیریت کنید. صدور فاکتور جدید برای سفارش‌های دارای فاکتور فعال امکان‌پذیر نیست."
        action={
          <button type="button" className="button button-primary" onClick={() => setShowCreate((value) => !value)}>
            <Plus size={16} /> {showCreate ? 'بستن فرم صدور' : 'صدور فاکتور جدید'}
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

      {showCreate && (
        <section className="portal-card admin-card">
          <div className="portal-card-heading">
            <div>
              <h3>صدور فاکتور برای سفارش</h3>
              <p>در صورت خالی گذاشتن ردیف‌ها، اقلام فاکتور از سفارش و مبلغ پرداخت‌شده محاسبه می‌شود.</p>
            </div>
            <Receipt size={19} />
          </div>
          <form className="admin-editor-form admin-create-form" onSubmit={create}>
            <div className="admin-form-grid">
              <label>
                سفارش
                {canSeeOrders && filteredOrders.length > 0 ? (
                  <select value={orderId} onChange={(event) => setOrderId(event.target.value)} required>
                    <option value="">انتخاب سفارش...</option>
                    {filteredOrders.map((order) => (
                      <option key={order.id} value={order.id}>
                        {order.code} — {order.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    dir="ltr"
                    value={orderId}
                    onChange={(event) => setOrderId(event.target.value)}
                    placeholder="شناسه UUID سفارش"
                    required
                  />
                )}
              </label>
              <label>
                نرخ مالیات بر ارزش افزوده (٪)
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  dir="ltr"
                  value={taxRate}
                  onChange={(event) => setTaxRate(event.target.value)}
                />
              </label>
              <label>
                تاریخ سررسید (اختیاری)
                <input type="date" value={dueAt} onChange={(event) => setDueAt(event.target.value)} />
              </label>
            </div>
            <div className="admin-invoice-items-edit">
              <span className="admin-form-section-title">ردیف‌های فاکتور (اختیاری)</span>
              {items.map((item, index) => (
                <div className="admin-invoice-item-row" key={index}>
                  <input
                    value={item.description}
                    onChange={(event) =>
                      setItems((current) =>
                        current.map((row, rowIndex) =>
                          rowIndex === index ? { ...row, description: event.target.value } : row,
                        ),
                      )
                    }
                    placeholder="شرح خدمت"
                    aria-label={`شرح ردیف ${index + 1}`}
                  />
                  <input
                    type="number"
                    min="1"
                    step="1"
                    dir="ltr"
                    value={item.quantity}
                    onChange={(event) =>
                      setItems((current) =>
                        current.map((row, rowIndex) =>
                          rowIndex === index ? { ...row, quantity: event.target.value } : row,
                        ),
                      )
                    }
                    placeholder="تعداد"
                    aria-label={`تعداد ردیف ${index + 1}`}
                  />
                  <input
                    type="number"
                    min="0"
                    step="100000"
                    dir="ltr"
                    value={item.unitPrice}
                    onChange={(event) =>
                      setItems((current) =>
                        current.map((row, rowIndex) =>
                          rowIndex === index ? { ...row, unitPrice: event.target.value } : row,
                        ),
                      )
                    }
                    placeholder="مبلغ واحد (تومان)"
                    aria-label={`مبلغ ردیف ${index + 1}`}
                  />
                  <button
                    type="button"
                    className="button admin-row-delete"
                    disabled={items.length === 1}
                    onClick={() => setItems((current) => current.filter((_, rowIndex) => rowIndex !== index))}
                    aria-label="حذف ردیف"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="button button-outline admin-add-row-button"
                onClick={() => setItems((current) => [...current, { ...EMPTY_ITEM }])}
              >
                <Plus size={14} /> افزودن ردیف
              </button>
            </div>
            <div className="admin-editor-actions">
              <button type="button" className="button button-outline" onClick={() => setShowCreate(false)}>
                انصراف
              </button>
              <button
                className="button button-primary admin-save-button"
                type="submit"
                disabled={createInvoice.isPending}
              >
                <Plus size={15} /> {createInvoice.isPending ? 'در حال صدور...' : 'صدور فاکتور'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="portal-card admin-card">
        <div className="admin-billing-toolbar">
          <label>
            <span>وضعیت</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as '' | InvoiceStatus)}
            >
              <option value="">همه وضعیت‌ها</option>
              <option value="draft">پیش‌نویس</option>
              <option value="issued">صادرشده</option>
              <option value="paid">پرداخت‌شده</option>
              <option value="void">باطل‌شده</option>
            </select>
          </label>
          <label>
            <span>جست‌وجو</span>
            <input
              value={queryFilter}
              onChange={(event) => setQueryFilter(event.target.value)}
              placeholder="شماره فاکتور، نام یا تلفن خریدار"
            />
          </label>
          <button
            type="button"
            className="button button-outline"
            onClick={() => void applyFilters()}
            disabled={invoicesQuery.isFetching}
          >
            <RefreshCw size={15} /> به‌روزرسانی
          </button>
        </div>
        {invoicesQuery.isLoading ? (
          <div className="portal-loading-row">
            <span className="auth-gate-spinner" aria-hidden="true" />
            در حال دریافت فاکتورها...
          </div>
        ) : invoicesQuery.isError ? (
          <EmptyPanel
            title="دریافت فاکتورها ناموفق بود"
            description={toApiError(invoicesQuery.error).message}
            action={
              <button type="button" className="button button-primary" onClick={() => void invoicesQuery.refetch()}>
                تلاش دوباره <RefreshCw size={15} />
              </button>
            }
          />
        ) : invoices.length === 0 ? (
          <EmptyPanel
            title="فاکتوری یافت نشد"
            description="پس از تأیید پرداخت سفارش‌ها، فاکتور به‌صورت خودکار صادر می‌شود یا می‌توانید به‌صورت دستی فاکتور جدید صادر کنید."
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>شماره</th>
                    <th>سفارش</th>
                    <th>خریدار</th>
                    <th>مبلغ</th>
                    <th>وضعیت</th>
                    <th>تاریخ</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((invoice) => (
                    <tr key={invoice.id} className={invoice.id === effectiveId ? 'is-selected-row' : ''}>
                      <td dir="ltr">
                        <code>{invoice.number}</code>
                      </td>
                      <td>
                        <strong>{invoice.order.code}</strong>
                        <small>{invoice.order.title}</small>
                      </td>
                      <td>
                        <strong>{invoice.order.customer.fullName || invoice.buyerName || 'مشتری'}</strong>
                        <small dir="ltr">{invoice.order.customer.phone || invoice.buyerPhone}</small>
                      </td>
                      <td>{formatMoney(invoice.amount)}</td>
                      <td>
                        <span className={`portal-status ${invoiceStatusClass(invoice.status)}`}>
                          {invoiceStatusLabel(invoice.status)}
                        </span>
                      </td>
                      <td>{formatDate(invoice.issuedAt ?? invoice.createdAt)}</td>
                      <td>
                        <button
                          type="button"
                          className="button button-outline admin-save-button"
                          onClick={() => setSelectedId(invoice.id)}
                        >
                          <FileText size={14} /> جزئیات
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {effectiveId && (
              <section className="billing-detail-card admin-billing-detail" aria-label="جزئیات فاکتور">
                <div className="portal-card-heading">
                  <div>
                    <span className="portal-card-eyebrow">جزئیات فاکتور</span>
                    <h3 dir="ltr">{detail?.number ?? '—'}</h3>
                    <p>{detail ? `${detail.buyerName} · ${formatMoney(detail.amount)}` : ''}</p>
                  </div>
                  <div className="admin-row-actions">
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={downloadInvoice.isPending}
                      onClick={() => void download(effectiveId)}
                    >
                      <Download size={15} /> دانلود سند
                    </button>
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={regenerateInvoice.isPending}
                      onClick={() => void regenerate(effectiveId)}
                    >
                      <RotateCcw size={15} /> بازتولید PDF
                    </button>
                    {detail && detail.status !== 'void' && (
                      <button
                        type="button"
                        className="button admin-row-delete"
                        disabled={voidInvoice.isPending}
                        onClick={() => void voidSelected(effectiveId)}
                      >
                        <XCircle size={15} /> ابطال فاکتور
                      </button>
                    )}
                  </div>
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
                    <div className="billing-meta-row">
                      <span>خریدار: {detail.buyerName}</span>
                      {detail.buyerPhone && <span dir="ltr">{detail.buyerPhone}</span>}
                      {detail.buyerEmail && <span dir="ltr">{detail.buyerEmail}</span>}
                      {detail.buyerNationalId && <span>کد ملی: {detail.buyerNationalId}</span>}
                      {detail.buyerEconomicCode && <span>شناسه اقتصادی: {detail.buyerEconomicCode}</span>}
                    </div>
                    {detail.buyerAddress && <p className="billing-address">{detail.buyerAddress}</p>}
                    <div className="billing-meta-row">
                      <span>تاریخ صدور: {formatDate(detail.issuedAt ?? detail.createdAt)}</span>
                      {detail.dueAt && <span>سررسید: {formatDate(detail.dueAt)}</span>}
                      {detail.paidAt && <span>پرداخت: {formatDate(detail.paidAt)}</span>}
                      <span>وضعیت: {invoiceStatusLabel(detail.status)}</span>
                      <span>PDF: {detail.pdfAvailable ? 'تولیدشده' : 'تولید نشده'}</span>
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
                        <span>مبلغ نهایی</span>
                        <strong>{formatMoney(detail.amount)}</strong>
                      </div>
                    </div>
                  </div>
                ) : null}
              </section>
            )}
          </>
        )}
      </section>
    </>
  )
}
