import type { ReactNode } from 'react'
import { ArrowLeft, ArrowUpLeft } from 'lucide-react'
import type { MarketingService } from '../../data/siteContent'
import { useSeo } from '../../hooks/useSeo'

export function PageHero({
  eyebrow,
  title,
  description,
  compact = false,
}: {
  eyebrow: string
  title: ReactNode
  description: string
  compact?: boolean
}) {
  return (
    <section className={`page-hero ${compact ? 'page-hero-compact' : ''}`}>
      <div className="container page-hero-inner">
        <div className="page-hero-orb page-hero-orb-one" />
        <div className="page-hero-orb page-hero-orb-two" />
        <span className="eyebrow">
          <i className="eyebrow-dot" />
          {eyebrow}
        </span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </section>
  )
}

export function Breadcrumb({ current, parent }: { current: string; parent?: { label: string; href: string } }) {
  return (
    <div className="container breadcrumb">
      <a href="/">خانه</a>
      <ArrowLeft size={13} />
      {parent && (
        <>
          <a href={parent.href}>{parent.label}</a>
          <ArrowLeft size={13} />
        </>
      )}
      <span>{current}</span>
    </div>
  )
}

export function SectionIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="marketing-section-intro">
      <span className="eyebrow">
        <i className="eyebrow-dot" />
        {eyebrow}
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  )
}

export function ServiceCard({ service }: { service: MarketingService }) {
  const Icon = service.icon
  return (
    <a className="marketing-service-card" href={`/services/${service.slug}`}>
      <div className="marketing-card-top">
        <span className="marketing-icon">
          <Icon size={22} />
        </span>
        <span className="marketing-number">{service.number}</span>
      </div>
      <span className="marketing-card-tag">{service.tag}</span>
      <h3>{service.title}</h3>
      <p>{service.summary}</p>
      <span className="marketing-card-link">
        جزئیات خدمت <ArrowUpLeft size={16} />
      </span>
    </a>
  )
}

export function NotFoundPage() {
  useSeo({
    title: 'صفحه پیدا نشد | استودیو دیجیتال',
    description: 'صفحه موردنظر پیدا نشد یا نشانی آن تغییر کرده است.',
    path: window.location.pathname,
    noindex: true,
  })
  return (
    <section className="marketing-section">
      <div className="container not-found">
        <span>۴۰۴</span>
        <h1>این صفحه پیدا نشد.</h1>
        <p>ممکن است نشانی تغییر کرده باشد یا این صفحه در دسترس نباشد.</p>
        <a className="button button-primary" href="/">
          بازگشت به صفحه اصلی <ArrowUpLeft size={17} />
        </a>
      </div>
    </section>
  )
}

export function MarketingBand({
  eyebrow,
  title,
  description,
  href,
  cta,
}: {
  eyebrow: string
  title: string
  description: string
  href: string
  cta: string
}) {
  return (
    <section className="marketing-band">
      <div className="container marketing-band-inner">
        <div>
          <span className="eyebrow eyebrow-light">
            <i className="eyebrow-dot" />
            {eyebrow}
          </span>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <a className="button button-white" href={href}>
          {cta} <ArrowUpLeft size={17} />
        </a>
      </div>
    </section>
  )
}
