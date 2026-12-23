import { INVOICE_STATUS_LABELS, type InvoiceDetail } from '@agency/shared'
import { escapeHtml } from '../lib/html'
import { formatJalaliDate, formatJalaliDateTime, formatToman } from '../lib/jalali'

function infoRows(entries: [string, string | null | undefined][]): string {
  return entries
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .map(
      ([label, value]) =>
        `<div class="info-row"><span class="info-label">${escapeHtml(label)}</span><span class="info-value">${escapeHtml(value)}</span></div>`,
    )
    .join('')
}

export function renderInvoiceHtml(invoice: InvoiceDetail): string {
  const itemRows = invoice.items
    .map(
      (item, index) => `<tr>
        <td>${escapeHtml(index + 1)}</td>
        <td class="desc">${escapeHtml(item.description)}</td>
        <td>${escapeHtml(item.quantity)}</td>
        <td>${escapeHtml(formatToman(item.unitPrice))}</td>
        <td>${escapeHtml(formatToman(item.amount))}</td>
      </tr>`,
    )
    .join('\n')

  const seller = invoice.seller
  const statusLabel = INVOICE_STATUS_LABELS[invoice.status]

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8" />
<title>فاکتور ${escapeHtml(invoice.number)}</title>
<style>
  @page { size: A4; margin: 18mm 15mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #1f2933; font-family: Tahoma, "Vazirmatn", "IRANSans", sans-serif; font-size: 12px; line-height: 1.8; }
  .sheet { max-width: 190mm; margin: 0 auto; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f766e; padding-bottom: 14px; }
  h1 { margin: 0 0 4px; font-size: 22px; color: #0f766e; }
  .muted { color: #64748b; }
  .meta { text-align: left; font-size: 12px; }
  .meta strong { display: block; font-size: 15px; color: #0f172a; }
  .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 18px 0; }
  .box { border: 1px solid #dbe4ea; border-radius: 10px; padding: 12px 14px; background: #fbfdfe; }
  .box h2 { margin: 0 0 8px; font-size: 13px; color: #0f766e; }
  .info-row { display: flex; gap: 8px; margin: 3px 0; }
  .info-label { color: #64748b; min-width: 74px; }
  .info-value { font-weight: 600; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th, td { border: 1px solid #dbe4ea; padding: 7px 9px; text-align: right; vertical-align: top; }
  th { background: #eef6f5; color: #0f172a; font-size: 12px; }
  td.desc { width: 46%; }
  .totals { width: 50%; margin: 16px 0 0 auto; border: 1px solid #dbe4ea; border-radius: 10px; padding: 10px 14px; }
  .total-row { display: flex; justify-content: space-between; margin: 4px 0; }
  .total-row.grand { border-top: 1px solid #dbe4ea; margin-top: 8px; padding-top: 8px; font-size: 15px; font-weight: 700; color: #0f766e; }
  .status { display: inline-block; padding: 2px 10px; border-radius: 999px; background: #eef6f5; color: #0f766e; font-weight: 600; }
  .note { margin-top: 24px; font-size: 11px; color: #64748b; border-top: 1px dashed #cbd5e1; padding-top: 10px; }
  .signature { margin-top: 28px; display: flex; justify-content: space-between; gap: 20px; }
  .signature div { flex: 1; border-top: 1px solid #cbd5e1; padding-top: 6px; color: #64748b; font-size: 11px; }
</style>
</head>
<body>
<div class="sheet">
  <header>
    <div>
      <h1>${escapeHtml(seller.legalName || seller.name)}</h1>
      <div class="muted">${escapeHtml(seller.address)}</div>
      ${seller.phone ? `<div class="muted">تلفن: ${escapeHtml(seller.phone)}</div>` : ''}
      ${seller.email ? `<div class="muted">ایمیل: ${escapeHtml(seller.email)}</div>` : ''}
    </div>
    <div class="meta">
      <strong>فاکتور فروش داخلی</strong>
      <div>شماره: ${escapeHtml(invoice.number)}</div>
      <div>تاریخ صدور: ${escapeHtml(formatJalaliDate(invoice.issuedAt ?? invoice.createdAt))}</div>
      ${invoice.dueAt ? `<div>مهلت پرداخت: ${escapeHtml(formatJalaliDate(invoice.dueAt))}</div>` : ''}
      <div>وضعیت: <span class="status">${escapeHtml(statusLabel)}</span></div>
    </div>
  </header>

  <section class="parties">
    <div class="box">
      <h2>فروشنده</h2>
      ${infoRows([
        ['نام', seller.legalName || seller.name],
        ['شناسه ملی', seller.nationalId],
        ['کد اقتصادی', seller.economicCode],
        ['تلفن', seller.phone],
        ['کد پستی', seller.postalCode],
      ])}
    </div>
    <div class="box">
      <h2>خریدار</h2>
      ${infoRows([
        ['نام', invoice.buyerName],
        ['تلفن', invoice.buyerPhone],
        ['ایمیل', invoice.buyerEmail],
        ['کد ملی', invoice.buyerNationalId],
        ['کد اقتصادی', invoice.buyerEconomicCode],
        ['نشانی', invoice.buyerAddress],
      ])}
    </div>
  </section>

  <table>
    <thead>
      <tr>
        <th style="width: 6%">ردیف</th>
        <th>شرح خدمات</th>
        <th style="width: 8%">تعداد</th>
        <th style="width: 20%">مبلغ واحد</th>
        <th style="width: 20%">مبلغ کل</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows || '<tr><td colspan="5" class="muted">شرحی ثبت نشده است.</td></tr>'}
    </tbody>
  </table>

  <section class="totals">
    <div class="total-row"><span>جمع پیش از مالیات</span><span>${escapeHtml(formatToman(invoice.subtotal))}</span></div>
    <div class="total-row"><span>مالیات بر ارزش افزوده (${escapeHtml(invoice.taxRate)}٪)</span><span>${escapeHtml(formatToman(invoice.taxAmount))}</span></div>
    <div class="total-row grand"><span>مبلغ قابل پرداخت</span><span>${escapeHtml(formatToman(invoice.amount))}</span></div>
    ${invoice.paidAt ? `<div class="total-row"><span>تاریخ تسویه</span><span>${escapeHtml(formatJalaliDateTime(invoice.paidAt))}</span></div>` : ''}
  </section>

  <div class="signature">
    <div>مهر و امضای فروشنده</div>
    <div>امضای خریدار</div>
  </div>

  <div class="note">
    این سند یک فاکتور داخلی پلتفرم است و برای پیگیری مالی و حسابداری داخلی صادر شده است. این فاکتور فاکتور رسمی مالیاتی با شناسه یکتای سامانه مودیان محسوب نمی‌شود.
  </div>
</div>
</body>
</html>`
}
