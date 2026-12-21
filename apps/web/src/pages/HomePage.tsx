import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpLeft,
  ArrowUpRight,
  BadgeCheck,
  Blocks,
  Code2,
  Compass,
  Gauge,
  LockKeyhole,
  PenTool,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react'
import SectionHeading from '../components/SectionHeading'
import { toMarketingServices } from '../data/siteContent'
import { useCatalog } from '../hooks/useCatalog'
import { toApiError } from '../lib/api/client'

const promises = [
  {
    icon: PenTool,
    title: 'طراحی واقعاً اختصاصی',
    text: 'راهکار بر اساس هویت و نیاز پروژه شکل می‌گیرد؛ نه محدود به یک قالب تکراری.',
  },
  { icon: Gauge, title: 'سرعت از ابتدا', text: 'عملکرد و تجربه موبایل از تصمیم‌های اولیه طراحی و توسعه هستند.' },
  {
    icon: ShieldCheck,
    title: 'امنیت و مالکیت شفاف',
    text: 'درباره دسترسی‌ها، خروجی‌ها و مالکیت، از ابتدا شفاف توافق می‌کنیم.',
  },
  {
    icon: BadgeCheck,
    title: 'تعهدات مکتوب',
    text: 'مراحل، زمان‌بندی، هزینه‌ها و محدوده اصلاحات در پیشنهاد پروژه مشخص می‌شوند.',
  },
]

const steps = [
  { number: '۰۱', title: 'شناخت و شفاف‌سازی', text: 'هدف‌ها، مخاطبان و نیازهای واقعی پروژه را با هم مشخص می‌کنیم.' },
  { number: '۰۲', title: 'طراحی مسیر', text: 'ساختار تجربه، اولویت‌ها و برنامه اجرای پروژه شکل می‌گیرد.' },
  { number: '۰۳', title: 'ساخت و ارزیابی', text: 'راهکار اجرا می‌شود و در طول مسیر، کیفیت و جزئیات را بررسی می‌کنیم.' },
  { number: '۰۴', title: 'تحویل و رشد', text: 'پس از تحویل، آموزش و مسیر پشتیبانی و توسعه روشن خواهد بود.' },
]

export default function HomePage() {
  const catalogQuery = useCatalog()
  const services = toMarketingServices(catalogQuery.data?.services ?? [])

  return (
    <>
      <section className="hero-section">
        <div className="hero-grid container">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span className="kicker-spark">
                <Sparkles size={14} />
              </span>{' '}
              شریک دیجیتال مسیر رشد شما
            </div>
            <h1>
              ایده‌های بزرگ،
              <br />
              <span>تجربه‌های</span> ماندگار.
            </h1>
            <p className="hero-description">
              از طراحی اختصاصی وب‌سایت تا سئو و بازاریابی دیجیتال؛ تمام آنچه برای ساخت و رشد حضور آنلاین کسب‌وکارتان
              نیاز دارید، در یک مسیر منسجم.
            </p>
            <div className="hero-actions">
              <a className="button button-primary button-large" href="/estimate">
                پروژه‌تان را شروع کنید <ArrowUpLeft size={18} />
              </a>
              <a className="text-link" href="#services">
                کاوش خدمات <ArrowLeft size={16} />
              </a>
            </div>
            <div className="hero-note">
              <span className="note-avatars">
                <i>ط</i>
                <i>ر</i>
                <i>س</i>
              </span>
              <span>از اولین ایده تا روزهای رشد، کنار شما هستیم.</span>
            </div>
          </div>

          <div className="hero-visual" aria-label="نمای گرافیکی از یک پروژه دیجیتال">
            <div className="visual-glow" />
            <div className="visual-orbit orbit-a" />
            <div className="visual-orbit orbit-b" />
            <div className="floating-label label-top">
              <span className="status-dot" /> تجربه‌ای که نتیجه می‌سازد
            </div>
            <div className="dashboard-card">
              <div className="dashboard-topline">
                <span className="window-dots">
                  <i />
                  <i />
                  <i />
                </span>
                <span>نمای کلی پروژه</span>
                <span className="dashboard-menu">•••</span>
              </div>
              <div className="dashboard-title-row">
                <div>
                  <small>عملکرد تجربه دیجیتال</small>
                  <strong>همه‌چیز در مسیر رشد</strong>
                </div>
                <div className="dashboard-icon">
                  <Blocks size={19} />
                </div>
              </div>
              <div className="chart-wrap">
                <div className="chart-labels">
                  <span>تعامل کاربران</span>
                  <strong>+۳۸.۶٪</strong>
                </div>
                <div className="chart-bars" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <div className="chart-axis">
                  <span>هفته اول</span>
                  <span>هفته دوم</span>
                  <span>هفته سوم</span>
                  <span>هفته چهارم</span>
                </div>
              </div>
              <div className="dashboard-bottom">
                <div className="mini-metric">
                  <span className="metric-icon metric-blue">
                    <Zap size={14} />
                  </span>
                  <span>
                    <small>سرعت تجربه</small>
                    <strong>بهینه</strong>
                  </span>
                </div>
                <div className="mini-metric">
                  <span className="metric-icon metric-green">
                    <ShieldCheck size={14} />
                  </span>
                  <span>
                    <small>وضعیت فنی</small>
                    <strong>پایدار</strong>
                  </span>
                </div>
              </div>
            </div>
            <div className="floating-stat">
              <div className="stat-icon">
                <TrendingUp size={17} />
              </div>
              <div>
                <strong>هدفمند</strong>
                <small>با تمرکز بر رشد</small>
              </div>
              <ArrowUpRight size={17} className="stat-arrow" />
            </div>
            <div className="visual-caption">
              <span>DESIGN</span>
              <b>+</b>
              <span>TECHNOLOGY</span>
              <b>+</b>
              <span>GROWTH</span>
            </div>
          </div>
        </div>
        <div className="hero-bottom container">
          <span className="scroll-hint">
            <ArrowDownLeft size={15} /> کمی پایین‌تر را ببینید
          </span>
          <span className="hero-index">
            ۰۱ <i /> ۰۴
          </span>
        </div>
        <div className="hero-background-mark" aria-hidden="true">
          A
        </div>
      </section>

      <section className="trust-strip" aria-label="اصول همکاری">
        <div className="container trust-inner">
          <span>یک مسیر، از ایده تا نتیجه</span>
          <div>
            <Compass size={17} /> استراتژی روشن
          </div>
          <div>
            <Code2 size={17} /> توسعه اصولی
          </div>
          <div>
            <LockKeyhole size={17} /> امنیت و مالکیت
          </div>
          <div>
            <Zap size={17} /> تجربه سریع
          </div>
        </div>
      </section>

      <section className="section services-section" id="services">
        <div className="container">
          <div className="section-topline">
            <span className="section-index">01 / WHAT WE DO</span>
            <span className="section-side-note">خدماتی برای ساختن و رشد دادن</span>
          </div>
          <SectionHeading
            eyebrow="آنچه انجام می‌دهیم"
            title="همه قطعات مسیر دیجیتال،"
            description="از نقطه شروع تا توسعه و نگهداری؛ خدمات را متناسب با نیاز پروژه کنار هم می‌چینیم."
          />
          {catalogQuery.isLoading ? (
            <div className="portal-card">
              <div className="portal-loading-row">
                <span className="auth-gate-spinner" aria-hidden="true" />
                در حال دریافت خدمات از سرور...
              </div>
            </div>
          ) : catalogQuery.isError ? (
            <div className="portal-card">
              <div className="portal-empty">
                <span>
                  <RefreshCw size={27} />
                </span>
                <h3>دریافت خدمات ناموفق بود</h3>
                <p>{toApiError(catalogQuery.error).message}</p>
                <button type="button" className="button button-primary" onClick={() => void catalogQuery.refetch()}>
                  تلاش دوباره <RefreshCw size={15} />
                </button>
              </div>
            </div>
          ) : services.length ? (
            <div className="services-grid">
              {services.map(({ id, icon: Icon, number, title, summary, cardTag }) => (
                <article className="service-card" key={id}>
                  <div className="service-card-top">
                    <span className="service-icon">
                      <Icon size={21} strokeWidth={1.8} />
                    </span>
                    <span className="service-number">{number}</span>
                  </div>
                  <span className="service-tag">{cardTag}</span>
                  <h3>{title}</h3>
                  <p>{summary}</p>
                  <a href={`/services/${id}`} className="service-link" aria-label={`اطلاعات بیشتر درباره ${title}`}>
                    <ArrowUpLeft size={17} />
                  </a>
                </article>
              ))}
            </div>
          ) : (
            <div className="portal-card">
              <div className="portal-empty">
                <h3>در حال حاضر خدمت فعالی برای نمایش وجود ندارد</h3>
                <p>خدمات فعال از پنل مدیریت تعیین می‌شوند.</p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="section why-section" id="why-us">
        <div className="container why-layout">
          <div className="why-intro">
            <span className="section-index">02 / WHY US</span>
            <SectionHeading
              eyebrow="چرا این همکاری متفاوت است؟"
              title="فقط تحویل یک وب‌سایت نیست؛"
              description="ما به کیفیت خروجی، شفافیت همکاری و چیزی که بعد از تحویل برای کسب‌وکار شما باقی می‌ماند فکر می‌کنیم."
            />
            <a className="button button-outline" href="#process">
              نگاهی به فرایند همکاری <ArrowLeft size={17} />
            </a>
          </div>
          <div className="promise-grid">
            {promises.map(({ icon: Icon, title, text }, index) => (
              <article className="promise-item" key={title}>
                <span className="promise-number">۰{index + 1}</span>
                <span className="promise-icon">
                  <Icon size={20} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section process-section" id="process">
        <div className="container">
          <div className="section-topline">
            <span className="section-index">03 / HOW WE WORK</span>
            <span className="section-side-note">شفاف، مرحله‌به‌مرحله، قابل پیگیری</span>
          </div>
          <SectionHeading
            eyebrow="فرایند همکاری"
            title="از گفت‌وگوی اول تا شروع رشد."
            description="قدم‌ها از ابتدا روشن هستند تا بدانید در هر مرحله چه اتفاقی می‌افتد و چه خروجی‌ای دریافت می‌کنید."
            align="center"
          />
          <div className="process-grid">
            {steps.map((step, index) => (
              <article className="process-card" key={step.number}>
                <div className="process-card-top">
                  <span>{step.number}</span>
                  {index < steps.length - 1 && (
                    <div className="process-connector">
                      <i />
                    </div>
                  )}
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section portfolio-preview" id="portfolio">
        <div className="container portfolio-layout">
          <div className="portfolio-copy">
            <span className="section-index">04 / SELECTED WORK</span>
            <SectionHeading
              eyebrow="نگاهی به توانایی‌ها"
              title="هر پروژه، یک پاسخ اختصاصی."
              description="در این مجموعه، کانسپت‌هایی از فروشگاه، آموزش، رزرو و وب‌سایت‌های خدماتی را ببینید؛ همه موارد به‌عنوان پروژه مفهومی مشخص شده‌اند."
            />
            <span className="demo-disclaimer">
              <Sparkles size={14} /> پیش‌نمایش هویت بصری نمونه‌کارها
            </span>
          </div>
          <div className="portfolio-art-grid">
            <div className="portfolio-art art-one">
              <div className="art-browser">
                <span />
                <span />
                <span />
              </div>
              <div className="art-one-content">
                <small>STUDIO / DIGITAL</small>
                <strong>
                  Make space
                  <br />
                  for ideas.
                </strong>
                <i />
              </div>
              <span className="art-caption">01 — BRAND EXPERIENCE</span>
            </div>
            <div className="portfolio-art art-two">
              <div className="art-two-badge">
                NOVA<span>®</span>
              </div>
              <div className="art-two-shapes">
                <i />
                <i />
                <i />
              </div>
              <span className="art-caption">02 — DIGITAL COMMERCE</span>
            </div>
          </div>
          <div className="portfolio-preview-link">
            <a className="button button-outline" href="/portfolio">
              مشاهده همه نمونه‌کارها <ArrowLeft size={16} />
            </a>
          </div>
        </div>
      </section>
    </>
  )
}
