import type { ContractDetail, InvoiceDetail } from '@agency/shared'
import { describe, expect, it } from 'vitest'
import { loadConfig } from './config/env'
import { buildCsv, csvCell } from './lib/csv'
import { parseReportRange, toRangeDto } from './lib/report-range'
import { parseLastEventId, SseConnectionLimiter } from './lib/sse'
import { createMoadianProvider, FakeMoadianProvider, UnconfiguredMoadianProvider } from './providers/moadian'
import {
  createSignatureAuthorityProvider,
  FakeSignatureAuthorityProvider,
  UnconfiguredSignatureAuthorityProvider,
} from './providers/signature'
import { renderContractHtml } from './services/contractDocument'
import type { AppDeps } from './services/context'
import { renderInvoiceHtml } from './services/invoiceDocument'
import { buildRobotsTxt } from './services/seo.service'

const PRODUCTION_ENV: Record<string, string> = {
  NODE_ENV: 'production',
  SMS_PROVIDER: 'kavenegar',
  KAVENEGAR_API_KEY: 'test-key',
  EXPOSE_OTP_IN_DEV: 'false',
  CORS_ORIGIN: 'https://agency.example',
  S3_ACCESS_KEY: 'production-access-key',
  S3_SECRET_KEY: 'production-secret-key',
  S3_ENDPOINT: 'https://storage.example',
  PUBLIC_WEB_URL: 'https://agency.example',
  PUBLIC_API_URL: 'https://api.agency.example',
  DATABASE_URL: 'postgres://agency:strong@db:5432/agency',
  REDIS_URL: 'redis://redis:6379',
}

describe('phase 4 environment validation', () => {
  it('accepts a hardened production configuration', () => {
    expect(() => loadConfig(PRODUCTION_ENV)).not.toThrow()
  })

  it('rejects unsafe production defaults and incomplete integrations', () => {
    expect(() => loadConfig({ ...PRODUCTION_ENV, SMS_PROVIDER: 'mock' })).toThrow(/SMS_PROVIDER=mock/)
    expect(() => loadConfig({ ...PRODUCTION_ENV, EXPOSE_OTP_IN_DEV: 'true' })).toThrow(/EXPOSE_OTP_IN_DEV/)
    expect(() => loadConfig({ ...PRODUCTION_ENV, CORS_ORIGIN: '*' })).toThrow(/CORS_ORIGIN wildcard/)
    expect(() => loadConfig({ ...PRODUCTION_ENV, S3_ACCESS_KEY: 'agency_minio' })).toThrow(/Default MinIO credentials/)
    expect(() => loadConfig({ ...PRODUCTION_ENV, AI_API_KEY: 'key-only' })).toThrow(/AI_API_KEY and AI_MODEL/)
    expect(() => loadConfig({ ...PRODUCTION_ENV, KAVENEGAR_API_KEY: '' })).toThrow(/KAVENEGAR_API_KEY/)
  })
})

describe('phase 4 CSV export hardening', () => {
  it('adds UTF-8 BOM, quotes cells and neutralizes spreadsheet formulas', () => {
    const csv = buildCsv(
      ['title', 'note'],
      [
        ['=1+1', 'plain'],
        ['-2+3', 'say "hi"'],
        ['@SUM(A1)', 'line1\nline2'],
        ['+cmd', 'tab\tvalue'],
      ],
    )
    expect(csv.charCodeAt(0)).toBe(0xfeff)
    expect(csv).toContain("'=1+1")
    expect(csv).toContain("'-2+3")
    expect(csv).toContain("'@SUM(A1)")
    expect(csv).toContain("'+cmd")
    expect(csv).toContain('"say ""hi"""')
    expect(csv).toContain('"line1\nline2"')
    expect(csv.endsWith('\r\n')).toBe(true)
    expect(csvCell('safe')).toBe('safe')
  })
})

describe('phase 4 realtime helpers', () => {
  it('prefers Last-Event-ID header over query and ignores invalid cursors', () => {
    expect(parseLastEventId('12', '99')).toBe(12)
    expect(parseLastEventId(undefined, '99')).toBe(99)
    expect(parseLastEventId(['7', '8'], '99')).toBe(7)
    expect(parseLastEventId('abc', '99')).toBeNull()
    expect(parseLastEventId('-1')).toBeNull()
    expect(parseLastEventId(undefined)).toBeNull()
  })

  it('enforces per-user SSE connection caps', () => {
    const limiter = new SseConnectionLimiter()
    expect(limiter.acquire('user-1', 2)).toBe(true)
    expect(limiter.acquire('user-1', 2)).toBe(true)
    expect(limiter.acquire('user-1', 2)).toBe(false)
    expect(limiter.acquire('user-2', 2)).toBe(true)
    limiter.release('user-1')
    expect(limiter.countFor('user-1')).toBe(1)
    expect(limiter.acquire('user-1', 2)).toBe(true)
    limiter.release('user-1')
    limiter.release('user-1')
    expect(limiter.countFor('user-1')).toBe(0)
    limiter.release('unknown-user')
    expect(limiter.countFor('unknown-user')).toBe(0)
  })
})

describe('phase 4 report ranges', () => {
  it('builds UTC day-aligned inclusive ranges', () => {
    const { from, toExclusive } = parseReportRange('2026-03-01', '2026-03-02')
    expect(from?.toISOString()).toBe('2026-03-01T00:00:00.000Z')
    expect(toExclusive?.toISOString()).toBe('2026-03-03T00:00:00.000Z')
    expect(toRangeDto('2026-03-01', '2026-03-02')).toEqual({ from: '2026-03-01', to: '2026-03-02' })
    expect(toRangeDto()).toEqual({ from: null, to: null })
    expect(parseReportRange('invalid')).toEqual({ from: null, toExclusive: null })
  })
})

describe('phase 4 tax and signature provider boundaries', () => {
  const baseConfig = loadConfig({
    ...process.env,
    NODE_ENV: 'test',
    MOADIAN_ENABLED: 'false',
    SIGNATURE_AUTHORITY_ENABLED: 'false',
  })

  it('returns unconfigured providers when feature flags are off', async () => {
    const moadian = createMoadianProvider(baseConfig)
    expect(moadian).toBeInstanceOf(UnconfiguredMoadianProvider)
    expect(moadian.isEnabled()).toBe(false)
    const moadianResult = await moadian.submitInvoice({
      invoiceId: 'inv-1',
      number: 'INV-1',
      amount: 100,
      taxAmount: 10,
      buyerName: 'خریدار',
      issuedAt: new Date().toISOString(),
      payload: {},
    })
    expect(moadianResult).toMatchObject({ ok: false, code: 'moadian_unconfigured' })

    const signature = createSignatureAuthorityProvider(baseConfig)
    expect(signature).toBeInstanceOf(UnconfiguredSignatureAuthorityProvider)
    expect(signature.isEnabled()).toBe(false)
    const signatureResult = await signature.certify({
      contractId: 'c-1',
      contentHash: 'a'.repeat(64),
      signerName: 'امضاکننده',
      signerPhone: '09120000000',
      signedAt: new Date().toISOString(),
    })
    expect(signatureResult).toMatchObject({ ok: false, code: 'signature_authority_unconfigured' })
  })

  it('uses fake providers when feature flags are enabled', async () => {
    const enabled = { ...baseConfig, MOADIAN_ENABLED: true, SIGNATURE_AUTHORITY_ENABLED: true }
    const moadian = createMoadianProvider(enabled)
    expect(moadian).toBeInstanceOf(FakeMoadianProvider)
    const submission = await moadian.submitInvoice({
      invoiceId: 'inv-1',
      number: 'INV-1',
      amount: 100,
      taxAmount: 10,
      buyerName: 'خریدار',
      issuedAt: new Date().toISOString(),
      payload: { items: [] },
    })
    expect(submission.ok).toBe(true)
    expect((moadian as FakeMoadianProvider).submissions).toHaveLength(1)

    const signature = createSignatureAuthorityProvider(enabled)
    expect(signature).toBeInstanceOf(FakeSignatureAuthorityProvider)
    const certification = await signature.certify({
      contractId: 'c-1',
      contentHash: 'b'.repeat(64),
      signerName: 'امضاکننده',
      signerPhone: '09120000000',
      signedAt: new Date().toISOString(),
    })
    expect(certification.ok).toBe(true)
    expect((signature as FakeSignatureAuthorityProvider).certifications).toHaveLength(1)
  })
})

describe('phase 4 SEO helpers', () => {
  function deps(overrides: { indexing?: boolean } = {}): AppDeps {
    return {
      config: {
        PUBLIC_WEB_URL: 'https://agency.example/',
        SEO_INDEXING_ENABLED: overrides.indexing ?? true,
      },
    } as unknown as AppDeps
  }

  it('disallows crawling when indexing is disabled', () => {
    const robots = buildRobotsTxt(deps({ indexing: false }))
    expect(robots).toContain('User-agent: *')
    expect(robots).toContain('Disallow: /')
    expect(robots).not.toContain('Sitemap:')
  })

  it('advertises the sitemap and protects private areas when indexing is enabled', () => {
    const robots = buildRobotsTxt(deps())
    expect(robots).toContain('Allow: /')
    expect(robots).toContain('Disallow: /account')
    expect(robots).toContain('Disallow: /admin')
    expect(robots).toContain('Disallow: /api/')
    expect(robots).toContain('Sitemap: https://agency.example/sitemap.xml')
  })
})

describe('phase 4 document HTML escaping', () => {
  it('escapes untrusted buyer and line-item content in invoices', () => {
    const invoice = {
      id: 'inv-1',
      orderId: 'order-1',
      number: 'INV-1',
      status: 'issued',
      subtotal: 100,
      taxRate: 10,
      taxAmount: 10,
      amount: 110,
      items: [{ id: 'i-1', description: '<script>alert("item")</script>', quantity: 1, unitPrice: 100, amount: 100 }],
      buyerName: '<img src=x onerror=alert(1)>',
      buyerPhone: '09120000000',
      buyerEmail: null,
      buyerNationalId: null,
      buyerEconomicCode: null,
      buyerAddress: '<script>alert("addr")</script>',
      seller: {
        name: '<b>Seller</b>',
        legalName: '<b>Seller</b>',
        nationalId: null,
        economicCode: null,
        phone: null,
        email: null,
        website: null,
        address: '<script>alert("seller")</script>',
        postalCode: null,
      },
      issuedAt: new Date().toISOString(),
      dueAt: null,
      paidAt: null,
      pdfStatus: 'none',
      pdfError: null,
      createdAt: new Date().toISOString(),
      order: {
        id: 'order-1',
        code: 'ORD-1',
        title: 'Test',
        total: 110,
        customer: { id: 'u-1', phone: '', fullName: null },
      },
    } as unknown as InvoiceDetail
    const html = renderInvoiceHtml(invoice)
    expect(html).toContain('&lt;script&gt;alert(&quot;item&quot;)&lt;/script&gt;')
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(html).not.toContain('<script>alert("item")</script>')
    expect(html).not.toContain('<img src=x onerror=alert(1)>')
  })

  it('escapes untrusted contract titles, body and snapshot content', () => {
    const contract = {
      id: 'c-1',
      orderId: 'order-1',
      title: '<script>alert("title")</script>',
      body: 'ماده اول <img src=x onerror=alert(2)>',
      status: 'draft',
      contentHash: 'a'.repeat(64),
      signatureMethod: null,
      signerName: null,
      signerPhone: null,
      signerIp: null,
      signerUserAgent: null,
      signedAt: null,
      sentAt: null,
      cancelledAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      snapshot: {
        order: { code: 'ORD-1', title: '<script>snapshot</script>', total: 1000 },
        customer: { name: '<b>Customer</b>', phone: '09120000000' },
        business: { name: '<script>business</script>' },
        lineItems: [{ label: '<script>line</script>', amount: 1000 }],
      },
      pdfStatus: 'none',
      pdfError: null,
      templateVersion: 1,
      order: {
        id: 'order-1',
        code: 'ORD-1',
        title: '<script>order</script>',
        total: 1000,
        customer: { id: 'u-1', phone: '', fullName: null },
      },
      events: [],
    } as unknown as ContractDetail
    const html = renderContractHtml(contract)
    expect(html).toContain('&lt;script&gt;alert(&quot;title&quot;)&lt;/script&gt;')
    expect(html).toContain('ماده اول &lt;img src=x onerror=alert(2)&gt;')
    expect(html).not.toContain('<script>alert("title")</script>')
    expect(html).not.toContain('<img src=x onerror=alert(2)>')
    expect(html).not.toContain('<b>Customer</b>')
  })
})
