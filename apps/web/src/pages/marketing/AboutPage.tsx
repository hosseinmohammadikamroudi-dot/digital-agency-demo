import { BadgeCheck, Headphones, MousePointer2, ShieldCheck, Target, Workflow } from 'lucide-react'
import { Breadcrumb, PageHero, SectionIntro } from './MarketingUi'

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="درباره ما / ABOUT"
        title={
          <>
            فناوری باید به یک
            <br />
            <span>هدف واقعی خدمت کند.</span>
          </>
        }
        description="استودیو دیجیتال در این نمونه نمایشی به‌عنوان همراهی برای طراحی، ساخت و رشد تجربه‌های آنلاین معرفی می‌شود."
      />
      <Breadcrumb current="درباره ما" />
      <section className="marketing-section">
        <div className="container about-layout">
          <div>
            <span className="eyebrow">
              <i className="eyebrow-dot" />
              نگاه ما
            </span>
            <h2>از تصمیم درست شروع می‌کنیم، نه از ابزار.</h2>
          </div>
          <div className="about-copy">
            <p>
              هر کسب‌وکار مسئله و مخاطب متفاوتی دارد. به همین دلیل، راهکار را با شناخت نیاز واقعی آغاز می‌کنیم و میان
              طراحی، فناوری، محتوا و بازاریابی ارتباط برقرار می‌کنیم.
            </p>
            <p>
              هدف این وب‌سایت نمایشی، نشان‌دادن تجربه‌ای یکپارچه است: از آشنایی با خدمات و دریافت پیشنهاد تا مدیریت
              سفارش و همراهی پس از تحویل.
            </p>
            <div className="about-values">
              <span>
                <Target size={17} />
                تمرکز بر مسئله
              </span>
              <span>
                <ShieldCheck size={17} />
                تعهد شفاف
              </span>
              <span>
                <Workflow size={17} />
                همکاری مرحله‌ای
              </span>
            </div>
          </div>
        </div>
      </section>
      <section className="marketing-section marketing-section-soft">
        <div className="container">
          <SectionIntro
            eyebrow="اصول همکاری"
            title="چیزی که در تمام پروژه‌ها ثابت می‌ماند"
            description="صرف‌نظر از اندازه و نوع پروژه، اصول همکاری باید روشن و قابل بررسی باشند."
          />
          <div className="about-principles">
            <div>
              <BadgeCheck size={22} />
              <strong>شفافیت</strong>
              <p>هزینه، زمان و محدوده اجرا بدون ابهام اعلام می‌شود.</p>
            </div>
            <div>
              <MousePointer2 size={22} />
              <strong>تجربه کاربر</strong>
              <p>تصمیم‌های طراحی از نیاز و رفتار کاربر آغاز می‌شوند.</p>
            </div>
            <div>
              <Headphones size={22} />
              <strong>همراهی</strong>
              <p>آموزش و پشتیبانی متناسب با پروژه دیده می‌شود.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
