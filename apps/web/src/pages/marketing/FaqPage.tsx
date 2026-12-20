import { ArrowUpLeft, ChevronDown } from 'lucide-react'
import { faqs } from '../../data/siteContent'
import { Breadcrumb, PageHero } from './MarketingUi'

export default function FaqPage() {
  return (
    <>
      <PageHero
        eyebrow="پرسش‌های متداول / FAQ"
        title={
          <>
            پیش از شروع،
            <br />
            <span>پاسخ پرسش‌هایتان را بیابید.</span>
          </>
        }
        description="پاسخ‌های زیر چارچوب همکاری پیشنهادی را توضیح می‌دهند. جزئیات نهایی هر پروژه در پیشنهاد و قرارداد مشخص می‌شود."
        compact
      />
      <Breadcrumb current="پرسش‌های متداول" />
      <section className="marketing-section">
        <div className="container faq-page-layout">
          <div>
            <span className="eyebrow">
              <i className="eyebrow-dot" />
              راهنمای همکاری
            </span>
            <h2>پرسیدن، بخشی از تصمیم درست است.</h2>
            <p>در صورت باقی‌ماندن سؤال، می‌توانید نیازهایتان را در ویزارد برآورد ثبت کنید.</p>
            <a className="button button-outline" href="/estimate">
              شروع برآورد <ArrowUpLeft size={17} />
            </a>
          </div>
          <div className="faq-list">
            {faqs.map((faq, index) => (
              <details className="faq-item" key={faq.q} open={index === 0}>
                <summary>
                  {faq.q}
                  <ChevronDown size={18} />
                </summary>
                <p>{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
