import { useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Ban,
  Check,
  Download,
  FileCheck2,
  FileSignature,
  History,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
} from 'lucide-react'
import type { ContractCreateInput, ContractStatus } from '@agency/shared'
import { formatDate, formatDateTime } from '../../data/portalOrder'
import { contractEventLabels, contractStatusClass, contractStatusLabel, openFileDownload } from '../../data/billing'
import {
  useAdminContractDetail,
  useAdminContracts,
  useCancelAdminContract,
  useCreateAdminContract,
  useContractDownload,
  useRegenerateAdminContract,
  useSendAdminContract,
  useUpdateAdminContract,
} from '../../hooks/useBilling'
import { useOrders } from '../../hooks/useOrders'
import { useAuth } from '../../auth/useAuth'
import { toApiError } from '../../lib/api/client'
import { EmptyPanel, PageHeading } from './AdminUi'

export default function AdminContractsPage() {
  const { hasPermission } = useAuth()
  const canSeeOrders = hasPermission('orders')
  const ordersQuery = useOrders({ enabled: canSeeOrders })
  const contractsQuery = useAdminContracts({ pageSize: 50 })
  const downloadContract = useContractDownload()
  const createContract = useCreateAdminContract()
  const updateContract = useUpdateAdminContract()
  const sendContract = useSendAdminContract()
  const cancelContract = useCancelAdminContract()
  const regenerateContract = useRegenerateAdminContract()

  const [statusFilter, setStatusFilter] = useState<'' | ContractStatus>('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [orderId, setOrderId] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [editTitle, setEditTitle] = useState<string | null>(null)
  const [editBody, setEditBody] = useState<string | null>(null)

  const listParams = statusFilter ? { status: statusFilter, pageSize: 50 } : { pageSize: 50 }
  const filteredQuery = useAdminContracts(listParams)
  const contracts = filteredQuery.data?.items ?? contractsQuery.data?.items ?? []
  const effectiveId = selectedId ?? contracts[0]?.id ?? null
  const detailQuery = useAdminContractDetail(effectiveId)
  const detail = detailQuery.data
  const orders = ordersQuery.data ?? []

  const selectContract = (id: string) => {
    setSelectedId(id)
    setEditTitle(null)
    setEditBody(null)
    setError(null)
    setNotice(null)
  }

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setNotice(null)
    if (!orderId.trim() || !title.trim()) {
      setError('انتخاب سفارش و عنوان قرارداد الزامی است.')
      return
    }
    const input: ContractCreateInput = {
      orderId: orderId.trim(),
      title: title.trim(),
      ...(body.trim() ? { body: body.trim() } : {}),
    }
    try {
      const { contract } = await createContract.mutateAsync(input)
      setSelectedId(contract.id)
      setNotice(
        body.trim()
          ? `قرارداد «${contract.title}» ایجاد شد.`
          : `قرارداد «${contract.title}» با متن پیش‌فرض از اطلاعات سفارش ایجاد شد.`,
      )
      setShowCreate(false)
      setOrderId('')
      setTitle('')
      setBody('')
      await contractsQuery.refetch()
    } catch (createError) {
      setError(toApiError(createError).message)
    }
  }

  const startEdit = () => {
    if (!detail) return
    setEditTitle(detail.title)
    setEditBody(detail.body ?? '')
  }

  const saveEdit = async () => {
    if (!detail || editTitle === null || editBody === null) return
    setError(null)
    setNotice(null)
    if (!editTitle.trim() || !editBody.trim()) {
      setError('عنوان و متن قرارداد نمی‌توانند خالی باشند.')
      return
    }
    try {
      await updateContract.mutateAsync({
        id: detail.id,
        input: { title: editTitle.trim(), body: editBody.trim() },
      })
      setEditTitle(null)
      setEditBody(null)
      setNotice('متن قرارداد به‌روزرسانی شد و اثر انگشت محتوا بازمحاسبه گردید.')
      await contractsQuery.refetch()
    } catch (updateError) {
      setError(toApiError(updateError).message)
    }
  }

  const send = async (id: string) => {
    setError(null)
    setNotice(null)
    try {
      await sendContract.mutateAsync(id)
      setNotice('قرارداد برای امضای مشتری ارسال شد.')
      await contractsQuery.refetch()
    } catch (sendError) {
      setError(toApiError(sendError).message)
    }
  }

  const cancel = async (id: string) => {
    if (!window.confirm('این قرارداد لغو شود؟ قرارداد لغوشده قابل ارسال مجدد نیست.')) return
    setError(null)
    setNotice(null)
    try {
      await cancelContract.mutateAsync(id)
      setNotice('قرارداد لغو شد.')
      await contractsQuery.refetch()
    } catch (cancelError) {
      setError(toApiError(cancelError).message)
    }
  }

  const regenerate = async (id: string) => {
    setError(null)
    setNotice(null)
    try {
      await regenerateContract.mutateAsync(id)
      setNotice('نسخه PDF قرارداد بازتولید شد.')
    } catch (regenError) {
      setError(toApiError(regenError).message)
    }
  }

  const download = async (id: string) => {
    setError(null)
    setNotice(null)
    try {
      const response = await downloadContract.mutateAsync({ id, scope: 'admin' })
      openFileDownload(response)
      setNotice(
        response.format === 'pdf'
          ? 'فایل PDF قرارداد آماده شد و در زبانه جدید باز شد.'
          : 'نسخه HTML قابل چاپ قرارداد آماده شد و در زبانه جدید باز شد.',
      )
    } catch (downloadError) {
      setError(toApiError(downloadError).message)
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="CONTRACTS & E-SIGNATURE"
        title="مدیریت قراردادها"
        description="قرارداد هر سفارش را تنظیم، ویرایش و برای امضای الکترونیکی ساده با کد پیامکی ارسال کنید. نسخه امضاشده غیرقابل ویرایش است."
        action={
          <button type="button" className="button button-primary" onClick={() => setShowCreate((value) => !value)}>
            <Plus size={16} /> {showCreate ? 'بستن فرم ایجاد' : 'ایجاد قرارداد جدید'}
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
              <h3>ایجاد قرارداد برای سفارش</h3>
              <p>در صورت خالی گذاشتن متن، متن پیش‌فرض قرارداد از اطلاعات سفارش و اقلام آن تولید می‌شود.</p>
            </div>
            <FileSignature size={19} />
          </div>
          <form className="admin-editor-form admin-create-form" onSubmit={create}>
            <div className="admin-form-grid">
              <label>
                سفارش
                {canSeeOrders && orders.length > 0 ? (
                  <select value={orderId} onChange={(event) => setOrderId(event.target.value)} required>
                    <option value="">انتخاب سفارش...</option>
                    {orders.map((order) => (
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
                عنوان قرارداد
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="قرارداد طراحی و توسعه وب‌سایت"
                  required
                />
              </label>
            </div>
            <label className="admin-form-field">
              متن قرارداد (اختیاری — خالی بگذارید تا متن پیش‌فرض ساخته شود)
              <textarea rows={7} value={body} onChange={(event) => setBody(event.target.value)} />
            </label>
            <div className="admin-editor-actions">
              <button type="button" className="button button-outline" onClick={() => setShowCreate(false)}>
                انصراف
              </button>
              <button
                className="button button-primary admin-save-button"
                type="submit"
                disabled={createContract.isPending}
              >
                <Plus size={15} /> {createContract.isPending ? 'در حال ایجاد...' : 'ایجاد قرارداد'}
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
              onChange={(event) => setStatusFilter(event.target.value as '' | ContractStatus)}
            >
              <option value="">همه وضعیت‌ها</option>
              <option value="draft">پیش‌نویس</option>
              <option value="pending_signature">در انتظار امضا</option>
              <option value="signed">امضاشده</option>
              <option value="cancelled">لغوشده</option>
            </select>
          </label>
          <button
            type="button"
            className="button button-outline"
            onClick={() => {
              void filteredQuery.refetch()
              void contractsQuery.refetch()
            }}
            disabled={filteredQuery.isFetching}
          >
            <RefreshCw size={15} /> به‌روزرسانی
          </button>
        </div>
        {filteredQuery.isLoading ? (
          <div className="portal-loading-row">
            <span className="auth-gate-spinner" aria-hidden="true" />
            در حال دریافت قراردادها...
          </div>
        ) : filteredQuery.isError ? (
          <EmptyPanel
            title="دریافت قراردادها ناموفق بود"
            description={toApiError(filteredQuery.error).message}
            action={
              <button type="button" className="button button-primary" onClick={() => void filteredQuery.refetch()}>
                تلاش دوباره <RefreshCw size={15} />
              </button>
            }
          />
        ) : contracts.length === 0 ? (
          <EmptyPanel
            title="قراردادی یافت نشد"
            description="برای شروع، قرارداد جدیدی برای یکی از سفارش‌ها ایجاد کنید."
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>عنوان</th>
                    <th>سفارش</th>
                    <th>وضعیت</th>
                    <th>امضاکننده</th>
                    <th>تاریخ ایجاد</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {contracts.map((contract) => (
                    <tr key={contract.id} className={contract.id === effectiveId ? 'is-selected-row' : ''}>
                      <td>
                        <strong>{contract.title}</strong>
                      </td>
                      <td>
                        <strong>{contract.order.code}</strong>
                        <small>{contract.order.title}</small>
                      </td>
                      <td>
                        <span className={`portal-status ${contractStatusClass(contract.status)}`}>
                          {contractStatusLabel(contract.status)}
                        </span>
                      </td>
                      <td>
                        {contract.signerName || '—'}
                        {contract.signedAt && <small>{formatDate(contract.signedAt)}</small>}
                      </td>
                      <td>{formatDate(contract.createdAt)}</td>
                      <td>
                        <button
                          type="button"
                          className="button button-outline admin-save-button"
                          onClick={() => selectContract(contract.id)}
                        >
                          <FileCheck2 size={14} /> جزئیات
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {effectiveId && (
              <section className="billing-detail-card admin-billing-detail" aria-label="جزئیات قرارداد">
                <div className="portal-card-heading">
                  <div>
                    <span className="portal-card-eyebrow">جزئیات قرارداد</span>
                    <h3>{detail?.title ?? '—'}</h3>
                    <p>{detail ? contractStatusLabel(detail.status) : ''}</p>
                  </div>
                  <div className="admin-row-actions">
                    {detail && detail.status === 'draft' && editTitle === null && (
                      <button type="button" className="button button-outline" onClick={startEdit}>
                        <Save size={15} /> ویرایش متن
                      </button>
                    )}
                    {detail && detail.status === 'draft' && (
                      <>
                        <button
                          type="button"
                          className="button button-primary admin-save-button"
                          disabled={sendContract.isPending}
                          onClick={() => void send(detail.id)}
                        >
                          <Send size={15} /> ارسال برای امضا
                        </button>
                        <button
                          type="button"
                          className="button admin-row-delete"
                          disabled={cancelContract.isPending}
                          onClick={() => void cancel(detail.id)}
                        >
                          <Ban size={15} /> لغو
                        </button>
                      </>
                    )}
                    {detail && detail.status === 'pending_signature' && (
                      <button
                        type="button"
                        className="button admin-row-delete"
                        disabled={cancelContract.isPending}
                        onClick={() => void cancel(detail.id)}
                      >
                        <Ban size={15} /> لغو
                      </button>
                    )}
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={downloadContract.isPending}
                      onClick={() => void download(effectiveId)}
                    >
                      <Download size={15} /> دانلود سند
                    </button>
                    <button
                      type="button"
                      className="button button-outline"
                      disabled={regenerateContract.isPending}
                      onClick={() => void regenerate(effectiveId)}
                    >
                      <RotateCcw size={15} /> بازتولید PDF
                    </button>
                  </div>
                </div>
                {detailQuery.isLoading ? (
                  <div className="portal-loading-row">
                    <span className="auth-gate-spinner" aria-hidden="true" />
                    در حال دریافت جزئیات قرارداد...
                  </div>
                ) : detailQuery.isError ? (
                  <div className="portal-error-banner" role="alert">
                    <AlertCircle size={18} />
                    <div>
                      <strong>دریافت جزئیات قرارداد ناموفق بود</strong>
                      <span>{toApiError(detailQuery.error).message}</span>
                    </div>
                  </div>
                ) : detail ? (
                  <div className="billing-detail-body">
                    {editTitle !== null && editBody !== null ? (
                      <div className="admin-editor-form">
                        <label className="admin-form-field">
                          عنوان قرارداد
                          <input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} />
                        </label>
                        <label className="admin-form-field">
                          متن قرارداد
                          <textarea rows={10} value={editBody} onChange={(event) => setEditBody(event.target.value)} />
                        </label>
                        <div className="admin-editor-actions">
                          <button
                            type="button"
                            className="button button-outline"
                            onClick={() => {
                              setEditTitle(null)
                              setEditBody(null)
                            }}
                          >
                            انصراف
                          </button>
                          <button
                            type="button"
                            className="button button-primary admin-save-button"
                            disabled={updateContract.isPending}
                            onClick={() => void saveEdit()}
                          >
                            <Save size={15} /> {updateContract.isPending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="contract-body-block">
                        <h4>متن قرارداد</h4>
                        <div className="contract-body-text">{detail.body || 'متنی ثبت نشده است.'}</div>
                      </div>
                    )}

                    {detail.status === 'signed' && (
                      <div className="contract-signed-box">
                        <span>
                          <FileSignature size={20} />
                        </span>
                        <div>
                          <strong>این قرارداد به‌صورت الکترونیکی امضا شده است.</strong>
                          <p>
                            امضاکننده: {detail.signerName || '—'} · شماره:{' '}
                            <span dir="ltr">{detail.signerPhone || '—'}</span> · زمان:{' '}
                            {detail.signedAt ? formatDateTime(detail.signedAt) : '—'}
                          </p>
                          <p>
                            روش امضا:{' '}
                            {detail.signatureMethod === 'sms_otp'
                              ? 'کد یک‌بارمصرف پیامکی (SMS OTP)'
                              : detail.signatureMethod || '—'}
                            {detail.signerIp ? ` · IP: ${detail.signerIp}` : ''}
                          </p>
                          {detail.contentHash && (
                            <p className="contract-hash-line">
                              اثر انگشت محتوا (SHA-256): <code dir="ltr">{detail.contentHash}</code>
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="billing-meta-row">
                      <span>تاریخ ایجاد: {formatDateTime(detail.createdAt)}</span>
                      {detail.sentAt && <span>ارسال برای امضا: {formatDateTime(detail.sentAt)}</span>}
                      {detail.signedAt && <span>امضا: {formatDateTime(detail.signedAt)}</span>}
                      {detail.contentHash && (
                        <span>
                          هش محتوا: <code dir="ltr">{detail.contentHash}</code>
                        </span>
                      )}
                    </div>

                    <div className="contract-events-block">
                      <h4>
                        <History size={15} /> سابقه رویدادها و ممیزی
                      </h4>
                      <div className="contract-events-list">
                        {detail.events.map((event) => (
                          <div className="contract-event-row" key={event.id}>
                            <span className="contract-event-dot" />
                            <div>
                              <strong>{contractEventLabels[event.type] ?? event.type}</strong>
                              <small>{formatDateTime(event.createdAt)}</small>
                              {(event.ip || event.userAgent) && (
                                <small className="contract-event-meta" dir="ltr">
                                  {[event.ip, event.userAgent].filter(Boolean).join(' · ')}
                                </small>
                              )}
                            </div>
                          </div>
                        ))}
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
