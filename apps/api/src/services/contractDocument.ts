import { CONTRACT_STATUS_LABELS, type ContractDetail } from '@agency/shared'
import { escapeHtml } from '../lib/html'
import { formatJalaliDate, formatJalaliDateTime, formatToman } from '../lib/jalali'

type SnapshotShape = {
  order?: {
    code?: string
    title?: string
    total?: number
    monthly?: number
    services?: string[]
    planLabel?: string
  }
  customer?: {
    name?: string | null
    phone?: string | null
  }
  business?: {
    name?: string
    industry?: string
    audience?: string
    goal?: string
    notes?: string
  }
  lineItems?: { label?: string; amount?: number }[]
}

function readSnapshot(raw: Record<string, unknown>): SnapshotShape {
  return (raw && typeof raw === 'object' ? raw : {}) as SnapshotShape
}

function paragraphs(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replaceAll('\n', '<br />')}</p>`)
    .join('\n')
}

function infoRows(entries: [string, string | null | undefined][]): string {
  return entries
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .map(
      ([label, value]) =>
        `<div class="info-row"><span class="info-label">${escapeHtml(label)}</span><span class="info-value">${escapeHtml(value)}</span></div>`,
    )
    .join('')
}

export function renderContractHtml(contract: ContractDetail): string {
  const snapshot = readSnapshot(contract.snapshot)
  const order = snapshot.order ?? {}
  const customer = snapshot.customer ?? {}
  const business = snapshot.business ?? {}
  const lineItems = Array.isArray(snapshot.lineItems) ? snapshot.lineItems : []
  const statusLabel = CONTRACT_STATUS_LABELS[contract.status]

  const lineRows = lineItems
    .map(
      (item) =>
        `<tr><td class="desc">${escapeHtml(item.label ?? '')}</td><td>${escapeHtml(formatToman(Number(item.amount ?? 0)))}</td></tr>`,
    )
    .join('\n')

  const signedBlock =
    contract.status === 'signed'
      ? `<section class="signature-box">
          <h2>اطلاعات امضای الکترونیکی</h2>
          ${infoRows([
            ['نام امضاکننده', contract.signerName],
            ['روش امضا', 'کد یکبارمصرف پیامکی (SMS OTP)'],
            ['زمان امضا', formatJalaliDateTime(contract.signedAt)],
            ['نشانی IP', contract.signerIp],
            ['اثر انگشت محتوا (SHA-256)', contract.contentHash],
          ])}
          <p class="legal">این امضا از نوع امضای الکترونیکی ساده است و بر اساس ماده ۱۳ قانون تجارت الکترونیک ایران قابل استناد است؛ این سند فاقد گواهی امضای دیجیتال معتبر (CA) و امضای مطمئن موضوع ماده ۱۰ همان قانون است.</p>
        </section>`
      : `<section class="signature-box unsigned">
          <p>این نسخه پیش‌نمایش قرارداد است و هنوز به امضای الکترونیکی طرفین نرسیده است.</p>
        </section>`

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(contract.title)}</title>
<style>
  @page { size: A4; margin: 18mm 15mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #1f2933; font-family: Tahoma, "Vazirmatn", "IRANSans", sans-serif; font-size: 12px; line-height: 1.9; }
  .sheet { max-width: 190mm; margin: 0 auto; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f766e; padding-bottom: 12px; }
  h1 { margin: 0 0 4px; font-size: 21px; color: #0f766e; }
  .muted { color: #64748b; }
  .meta { text-align: left; font-size: 12px; }
  .meta strong { display: block; font-size: 14px; color: #0f172a; }
  .status { display: inline-block; padding: 2px 10px; border-radius: 999px; background: #eef6f5; color: #0f766e; font-weight: 600; }
  .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 16px 0; }
  .box, .signature-box { border: 1px solid #dbe4ea; border-radius: 10px; padding: 12px 14px; background: #fbfdfe; }
  .box h2, .signature-box h2 { margin: 0 0 8px; font-size: 13px; color: #0f766e; }
  .info-row { display: flex; gap: 8px; margin: 3px 0; }
  .info-label { color: #64748b; min-width: 84px; }
  .info-value { font-weight: 600; word-break: break-word; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0 16px; }
  th, td { border: 1px solid #dbe4ea; padding: 6px 9px; text-align: right; }
  th { background: #eef6f5; }
  td.desc { width: 70%; }
  .body { margin: 16px 0; }
  .body p { margin: 0 0 10px; text-align: justify; }
  .signature-box { margin-top: 20px; }
  .signature-box.unsigned { color: #64748b; }
  .legal { margin: 10px 0 0; font-size: 10.5px; color: #64748b; border-top: 1px dashed #cbd5e1; padding-top: 8px; }
  .footer { margin-top: 18px; font-size: 10.5px; color: #64748b; }
</style>
</head>
<body>
<div class="sheet">
  <header>
    <div>
      <h1>${escapeHtml(contract.title)}</h1>
      <div class="muted">قرارداد همکاری ${escapeHtml(order.code ?? '')}</div>
    </div>
    <div class="meta">
      <strong>سند الکترونیکی</strong>
      <div>تاریخ تنظیم: ${escapeHtml(formatJalaliDate(contract.createdAt))}</div>
      ${contract.signedAt ? `<div>تاریخ امضا: ${escapeHtml(formatJalaliDate(contract.signedAt))}</div>` : ''}
      <div>وضعیت: <span class="status">${escapeHtml(statusLabel)}</span></div>
    </div>
  </header>

  <section class="parties">
    <div class="box">
      <h2>کارفرما (خریدار)</h2>
      ${infoRows([
        ['نام', customer.name],
        ['تلفن', customer.phone],
        ['کسب‌وکار', business.name],
        ['صنعت', business.industry],
      ])}
    </div>
    <div class="box">
      <h2>موضوع همکاری</h2>
      ${infoRows([
        ['سفارش', order.title],
        ['پلن', order.planLabel],
        ['مبلغ کل', order.total !== undefined ? formatToman(Number(order.total)) : null],
      ])}
    </div>
  </section>

  ${
    lineRows
      ? `<table>
          <thead><tr><th>شرح خدمات</th><th style="width: 26%">مبلغ</th></tr></thead>
          <tbody>${lineRows}</tbody>
        </table>`
      : ''
  }

  <section class="body">
    ${paragraphs(contract.body ?? '')}
  </section>

  ${signedBlock}

  <div class="footer">
    شماره پیگیری سند: ${escapeHtml(contract.id)}${contract.contentHash ? ` · اثر انگشت محتوا: ${escapeHtml(contract.contentHash)}` : ''}
  </div>
</div>
</body>
</html>`
}
