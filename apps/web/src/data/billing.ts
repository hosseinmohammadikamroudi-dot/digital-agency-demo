import {
  CONTRACT_STATUS_LABELS,
  INVOICE_STATUS_LABELS,
  type ContractStatus,
  type FileDownloadResponse,
  type InvoiceStatus,
} from '@agency/shared'

export function invoiceStatusLabel(status: string): string {
  return INVOICE_STATUS_LABELS[status as InvoiceStatus] ?? status
}

export function contractStatusLabel(status: string): string {
  return CONTRACT_STATUS_LABELS[status as ContractStatus] ?? status
}

export function invoiceStatusClass(status: string): string {
  if (status === 'paid') return 'status-completed'
  if (status === 'issued') return 'status-reviewing'
  if (status === 'void') return 'status-cancelled'
  return 'status-submitted'
}

export function contractStatusClass(status: string): string {
  if (status === 'signed') return 'status-completed'
  if (status === 'pending_signature') return 'status-reviewing'
  if (status === 'cancelled') return 'status-cancelled'
  return 'status-submitted'
}

export const contractEventLabels: Record<string, string> = {
  created: 'ایجاد پیش‌نویس',
  updated: 'ویرایش متن قرارداد',
  sent: 'ارسال برای امضا',
  otp_requested: 'درخواست کد تأیید پیامکی',
  signed: 'امضای الکترونیکی قرارداد',
  cancelled: 'لغو قرارداد',
  pdf_generated: 'تولید نسخه PDF',
}

export function openFileDownload(response: FileDownloadResponse): void {
  const link = document.createElement('a')
  link.href = response.url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  if (response.filename) link.download = response.filename
  document.body.appendChild(link)
  link.click()
  link.remove()
}

export function formatTaxRate(rate: number): string {
  return `${rate.toLocaleString('fa-IR', { maximumFractionDigits: 2 })}٪`
}

/** Saves an authenticated blob response (for example a CSV report) through a temporary object URL. */
export function saveDownloadedBlob(blob: Blob, filename: string | null): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename || 'download'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
