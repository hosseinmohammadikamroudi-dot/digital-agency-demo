import { ArrowLeft, ArrowUpLeft, BadgeCheck, Check } from 'lucide-react'
import { services } from '../../data/siteContent'
import { Breadcrumb, MarketingBand, NotFoundPage, PageHero, SectionIntro, ServiceCard } from './MarketingUi'

export function ServicesIndex() {
  return (
    <>
      <PageHero
        eyebrow="خدمات ما / SERVICES"
        title={
          <>
            همراهی در تمام مسیر
            <br />
            <span>رشد دیجیتال</span>
          </>
        }
        description="خدمات را می‌توانید جداگانه یا در قالب یک برنامه یکپارچه انتخاب کنید؛ هر پیشنهاد بر اساس نیاز واقعی کسب‌وکار شما شکل می‌گیرد."
      />
      <Breadcrumb current="خدمات" />
      <section className="marketing-section">
        <div className="container">
          <SectionIntro
            eyebrow="یک مجموعه، چند تخصص مکمل"
            title="از ساخت زیرساخت تا جذب مخاطب"
            description="هر خدمت خروجی و محدوده مشخص دارد. در صورت نیاز، چند خدمت را کنار هم قرار می‌دهیم تا تجربه‌ای منسجم از اولین تماس تا رشد پس از تحویل شکل بگیرد."
          />
          <div className="marketing-services-grid">
            {services.map((service) => (
              <ServiceCard key={service.slug} service={service} />
            ))}
          </div>
        </div>
      </section>
      <MarketingBand
        eyebrow="پیشنهاد متناسب با پروژه شما"
        title="نمی‌دانید از کدام خدمت شروع کنید؟"
        description="نیازتان را توضیح دهید تا مسیر مناسب را با هم مشخص کنیم."
        href="/estimate"
        cta="شروع برآورد"
      />
    </>
  )
}

export function ServiceDetail({ slug }: { slug: string }) {
  const service = services.find((item) => item.slug === slug)
  if (!service) return <NotFoundPage />
  const Icon = service.icon
  const related = services.filter((item) => service.related.includes(item.slug))
  return (
    <>
      <PageHero
        eyebrow={service.tag}
        title={
          <>
            {service.title}
            <br />
            <span>با نگاه به نتیجه</span>
          </>
        }
        description={service.summary}
      />
      <Breadcrumb current={service.shortTitle} parent={{ label: 'خدمات', href: '/services' }} />
      <section className="marketing-section">
        <div className="container detail-intro-layout">
          <div className="detail-main-copy">
            <span className="eyebrow">
              <i className="eyebrow-dot" />
              رویکرد ما
            </span>
            <h2>{service.title} برای حل مسئله، نه صرفاً تحویل یک خروجی</h2>
            <p>{service.intro}</p>
            <div className="detail-cta-row">
              <a className="button button-primary" href={`/estimate?service=${service.slug}`}>
                درخواست برآورد این خدمت <ArrowUpLeft size={17} />
              </a>
              <a className="text-link" href="/process">
                مشاهده مراحل همکاری <ArrowLeft size={16} />
              </a>
            </div>
          </div>
          <div className="detail-visual-card">
            <div className="detail-visual-glow" />
            <span className="detail-visual-icon">
              <Icon size={34} strokeWidth={1.5} />
            </span>
            <span className="detail-visual-label">{service.tag}</span>
            <strong>
              هدف روشن.
              <br />
              راهکار متناسب.
            </strong>
            <div className="detail-visual-lines">
              <i />
              <i />
              <i />
            </div>
            <span className="detail-visual-foot">طراحی‌شده بر اساس نیاز پروژه</span>
          </div>
        </div>
      </section>
      <section className="marketing-section marketing-section-soft">
        <div className="container">
          <SectionIntro
            eyebrow="خروجی‌های قابل تحویل"
            title="در پایان چه چیزی دریافت می‌کنید؟"
            description="محدوده نهایی هر پروژه در پیشنهاد و قرارداد ثبت می‌شود. موارد زیر چارچوب خروجی‌های قابل انتخاب این خدمت هستند."
          />
          <div className="outcome-grid">
            {service.outcomes.map((item, index) => (
              <div className="outcome-item" key={item}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <Check size={17} />
                <strong>{item}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="marketing-section">
        <div className="container">
          <SectionIntro
            eyebrow="روش اجرا"
            title="گام‌به‌گام و قابل پیگیری"
            description="پیشرفت پروژه بر اساس خروجی هر مرحله بررسی می‌شود؛ زمان‌بندی نهایی پس از روشن‌شدن دامنه کار ارائه خواهد شد."
          />
          <div className="service-process-list">
            {service.process.map((item, index) => (
              <div className="service-process-item" key={item}>
                <span>۰{index + 1}</span>
                <strong>{item}</strong>
                <ArrowLeft size={17} />
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="marketing-section marketing-section-soft">
        <div className="container">
          <SectionIntro
            eyebrow="امکانات قابل انتخاب"
            title="قابلیت‌ها متناسب با دامنه پروژه"
            description="همه قابلیت‌ها برای همه پروژه‌ها ضروری نیستند؛ انتخاب نهایی با توجه به نیاز، بودجه و اولویت شما انجام می‌شود."
          />
          <div className="feature-chip-grid">
            {service.features.map((feature) => (
              <span className="feature-chip" key={feature}>
                <BadgeCheck size={16} />
                {feature}
              </span>
            ))}
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="marketing-section">
          <div className="container">
            <SectionIntro
              eyebrow="خدمات مکمل"
              title="گاهی نتیجه بهتر از ترکیب چند تخصص به دست می‌آید"
              description="خدمات مرتبط را می‌توانید در یک درخواست چندخدمتی کنار هم انتخاب کنید."
            />
            <div className="marketing-services-grid related-services">
              {related.map((item) => (
                <ServiceCard key={item.slug} service={item} />
              ))}
            </div>
          </div>
        </section>
      )}
      <MarketingBand
        eyebrow="گام بعدی"
        title="برای این خدمت یک پیشنهاد متناسب می‌خواهید؟"
        description="نیازها و اولویت‌ها را مشخص کنید تا پیشنهاد اولیه شکل بگیرد."
        href={`/estimate?service=${service.slug}`}
        cta="درخواست برآورد"
      />
    </>
  )
}
