import { Clock3, FileText, MessageCircle } from 'lucide-react'
import { processStages } from '../../data/siteContent'
import { Breadcrumb, MarketingBand, PageHero } from './MarketingUi'

export default function ProcessPage() {
  return (
    <>
      <PageHero
        eyebrow="فرایند همکاری / OUR PROCESS"
        title={
          <>
            بدانید در هر مرحله
            <br />
            <span>چه اتفاقی می‌افتد.</span>
          </>
        }
        description="یک مسیر شفاف کمک می‌کند تصمیم‌ها، مسئولیت‌ها و خروجی‌ها از ابتدا روشن باشند."
      />
      <Breadcrumb current="فرایند همکاری" />
      <section className="marketing-section">
        <div className="container">
          <div className="process-detail-grid">
            {processStages.map((stage, index) => {
              const Icon = stage.icon
              return (
                <article className="process-detail-card" key={stage.title}>
                  <span className="process-detail-number">۰{index + 1}</span>
                  <span className="marketing-icon">
                    <Icon size={23} />
                  </span>
                  <h2>{stage.title}</h2>
                  <p>{stage.text}</p>
                </article>
              )
            })}
          </div>
          <div className="process-commitments">
            <div>
              <Clock3 size={20} />
              <strong>زمان‌بندی مکتوب</strong>
              <p>زمان هر مرحله پس از مشخص‌شدن دامنه کار ثبت می‌شود.</p>
            </div>
            <div>
              <FileText size={20} />
              <strong>محدوده توافق‌شده</strong>
              <p>خروجی‌ها، اصلاحات و موارد خارج از محدوده شفاف هستند.</p>
            </div>
            <div>
              <MessageCircle size={20} />
              <strong>ارتباط قابل پیگیری</strong>
              <p>تصمیم‌ها و بازخوردهای پروژه در مسیر همکاری ثبت می‌شوند.</p>
            </div>
          </div>
        </div>
      </section>
      <MarketingBand
        eyebrow="شروع مسیر"
        title="پروژه شما می‌تواند از همین‌جا شروع شود."
        description="نیازهایتان را تعریف کنید تا مرحله اول را دقیق‌تر برنامه‌ریزی کنیم."
        href="/estimate"
        cta="شروع برآورد"
      />
    </>
  )
}
