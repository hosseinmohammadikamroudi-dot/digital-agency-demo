import {
  ArrowUpLeft,
  Check,
  Clock3,
  FileText,
  Layers3,
  MessageCircle,
  MonitorSmartphone,
  RefreshCw,
  Target,
  Wallet,
} from 'lucide-react'
import EstimateWizard from '../../components/EstimateWizard'
import { useCatalog } from '../../hooks/useCatalog'
import { toApiError } from '../../lib/api/client'
import { Breadcrumb, MarketingBand, PageHero, SectionIntro } from './MarketingUi'

export function PricingPage() {
  const catalogQuery = useCatalog()
  const plans = catalogQuery.data?.plans ?? []

  return (
    <>
      <PageHero
        eyebrow="تعرفه و پیشنهاد / PRICING"
        title={
          <>
            شفافیت در محدوده،
            <br />
            <span>هزینه و مسیر اجرا</span>
          </>
        }
        description="پلن‌ها نقطه شروع گفت‌وگو هستند، نه بسته‌های اجباری. پیشنهاد نهایی با توجه به نیازمندی‌ها و دامنه واقعی پروژه تنظیم می‌شود."
      />
      <Breadcrumb current="تعرفه خدمات" />
      <section className="marketing-section">
        <div className="container">
          <div className="pricing-intro-note">
            <Wallet size={19} />
            <div>
              <strong>قیمت ثابت و ساختگی نمایش نمی‌دهیم.</strong>
              <p>
                هزینه نهایی پس از بررسی نوع سایت، امکانات، حجم محتوا، سطح طراحی و خدمات مکمل در یک پیشنهاد مکتوب مشخص
                می‌شود.
              </p>
            </div>
          </div>
          {catalogQuery.isLoading ? (
            <div className="portal-card">
              <div className="portal-loading-row">
                <span className="auth-gate-spinner" aria-hidden="true" />
                در حال دریافت پلن‌ها از سرور...
              </div>
            </div>
          ) : catalogQuery.isError ? (
            <div className="portal-card">
              <div className="portal-empty">
                <span>
                  <RefreshCw size={27} />
                </span>
                <h3>دریافت پلن‌ها ناموفق بود</h3>
                <p>{toApiError(catalogQuery.error).message}</p>
                <button type="button" className="button button-primary" onClick={() => void catalogQuery.refetch()}>
                  تلاش دوباره <RefreshCw size={15} />
                </button>
              </div>
            </div>
          ) : plans.length ? (
            <div className="pricing-card-grid">
              {plans.map((plan) => (
                <article className={`pricing-card ${plan.featured ? 'pricing-card-featured' : ''}`} key={plan.slug}>
                  {plan.featured && <span className="pricing-popular">انتخاب پیشنهادی</span>}
                  <span className="pricing-english">{plan.english}</span>
                  <h2>{plan.name}</h2>
                  <p className="pricing-description">{plan.description}</p>
                  <div className="pricing-price">
                    <strong>نیازمند برآورد</strong>
                    <small>بر اساس دامنه و امکانات پروژه</small>
                  </div>
                  <a
                    className={`button ${plan.featured ? 'button-primary' : 'button-outline'}`}
                    href={`/estimate?plan=${plan.slug}`}
                  >
                    انتخاب این مسیر <ArrowUpLeft size={17} />
                  </a>
                  <div className="pricing-divider" />
                  <span className="pricing-bestfor">مناسب برای: {plan.bestFor}</span>
                  <ul>
                    {plan.features.map((feature) => (
                      <li key={feature}>
                        <Check size={15} />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          ) : (
            <div className="portal-card">
              <div className="portal-empty">
                <h3>پلن فعالی برای نمایش وجود ندارد</h3>
                <p>پلن‌های فعال از پنل مدیریت تعیین می‌شوند.</p>
              </div>
            </div>
          )}
        </div>
      </section>
      <section className="marketing-section marketing-section-soft">
        <div className="container">
          <SectionIntro
            eyebrow="اصول قیمت‌گذاری"
            title="چه چیزهایی هزینه را تغییر می‌دهند؟"
            description="قیمت‌گذاری بر اساس واحدهای کاری و پیچیدگی واقعی انجام می‌شود؛ بودجه پیشنهادی شما برای اولویت‌بندی و فازبندی استفاده خواهد شد."
          />
          <div className="pricing-factors-grid">
            <div>
              <MonitorSmartphone size={22} />
              <strong>نوع و ابعاد پروژه</strong>
              <p>تعداد صفحات، قالب‌ها، محصولات یا جریان‌های کاربری.</p>
            </div>
            <div>
              <Layers3 size={22} />
              <strong>امکانات و یکپارچگی</strong>
              <p>پنل‌ها، پرداخت، نقش‌ها، API و سرویس‌های خارجی.</p>
            </div>
            <div>
              <Target size={22} />
              <strong>سطح طراحی و محتوا</strong>
              <p>میزان تحقیق، طراحی اختصاصی، تولید و بازنویسی محتوا.</p>
            </div>
            <div>
              <Clock3 size={22} />
              <strong>زمان و پشتیبانی</strong>
              <p>اولویت زمانی، مراحل تحویل و سطح خدمات پس از انتشار.</p>
            </div>
          </div>
        </div>
      </section>
      <MarketingBand
        eyebrow="پیشنهاد برای کسب‌وکار شما"
        title="نیازتان را به یک پیشنهاد روشن تبدیل کنیم."
        description="برآورد اولیه به شما کمک می‌کند دامنه پروژه را بهتر بشناسید."
        href="/estimate"
        cta="شروع برآورد"
      />
    </>
  )
}

export function EstimatePage() {
  return (
    <>
      <PageHero
        eyebrow="شروع همکاری / PROJECT BRIEF"
        title={
          <>
            نیازتان را مشخص کنید؛
            <br />
            <span>پیشنهاد را شفاف ببینید.</span>
          </>
        }
        description="خدمات موردنیاز را انتخاب کنید، جزئیات پروژه را پاسخ دهید و یک برآورد اولیه تعاملی دریافت کنید."
        compact
      />
      <Breadcrumb current="شروع برآورد" />
      <EstimateWizard />
      <div className="container">
        <div className="admin-note">
          <FileText size={17} />
          <span>
            برآورد اولیه با خدمات، پرسش‌ها، امکانات و پلن انتخابی محاسبه می‌شود و پس از ورود، پاسخ‌های شما همراه با
            اقلام مالی در برآورد ذخیره‌شده یا سفارش ثبت می‌شوند. اعداد و مبالغ، تعرفه واقعی بازار یا پیشنهاد قطعی
            نیستند.
          </span>
        </div>
        <div className="admin-note">
          <MessageCircle size={17} />
          <span>
            خدمات، تعرفه‌ها و پرسش‌های ویزارد از کاتالوگ سرور خوانده می‌شوند و از پنل مدیریت قابل ویرایش هستند؛ تغییرات
            پس از ذخیره در سرور، در ویزارد و صفحات عمومی اعمال می‌شوند.
          </span>
        </div>
      </div>
    </>
  )
}
