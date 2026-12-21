import { ArrowUpLeft, Mail, MessageCircle, Sparkles } from 'lucide-react'
import { siteConfig } from '../../data/siteConfig'
import { Breadcrumb, PageHero } from './MarketingUi'

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="ارتباط با ما / CONTACT"
        title={
          <>
            بیایید درباره ایده‌تان
            <br />
            <span>گفت‌وگو کنیم.</span>
          </>
        }
        description="برای شروع همکاری یا بررسی اولیه نیازهایتان، مسیر برآورد پروژه را کامل کنید تا درخواست شما با شناسه پیگیری در پنل مشتری ثبت شود."
        compact
      />
      <Breadcrumb current="تماس با ما" />
      <section className="marketing-section">
        <div className="container contact-layout">
          <div className="contact-copy">
            <span className="eyebrow">
              <i className="eyebrow-dot" />
              شروع گفت‌وگو
            </span>
            <h2>اولین قدم، توضیح مسئله است.</h2>
            <p>
              کافی است درباره کسب‌وکار، هدف و چالشی که می‌خواهید حل کنید بنویسید. در این نسخه نمایشی، مسیر اصلی تماس از
              طریق ویزارد برآورد و پیام‌های پنل مشتری انجام می‌شود.
            </p>
            <div className="contact-detail">
              <span>
                <MessageCircle size={18} />
              </span>
              <div>
                <small>مسیر پیشنهادی</small>
                <a href="/estimate">ثبت درخواست و برآورد اولیه</a>
              </div>
            </div>
            <div className="contact-detail">
              <span>
                <Mail size={18} />
              </span>
              <div>
                <small>ایمیل ارتباطی</small>
                {siteConfig.email ? (
                  <a href={`mailto:${siteConfig.email}`} dir="ltr">
                    {siteConfig.email}
                  </a>
                ) : (
                  <span className="contact-detail-empty">در نسخه نمایشی ایمیل عمومی تنظیم نشده است.</span>
                )}
              </div>
            </div>
            {siteConfig.socialLinks.length > 0 && (
              <div className="contact-socials">
                {siteConfig.socialLinks.map((link) => (
                  <a key={link.href} href={link.href} target="_blank" rel="noreferrer noopener">
                    {link.label}
                  </a>
                ))}
              </div>
            )}
          </div>
          <div className="contact-panel">
            <span className="contact-panel-icon">
              <Sparkles size={25} />
            </span>
            <h3>درخواست مشاوره</h3>
            <p>
              فرم ارسال ایمیل در این نسخه فعال نیست. نیازهایتان را در ویزارد برآورد وارد کنید تا پس از ورود با کد
              یک‌بارمصرف، سفارش با شناسه پیگیری ثبت شود و بتوانید آن را در پنل مشتری ادامه دهید.
            </p>
            <a className="button button-primary" href="/estimate">
              شروع برآورد پروژه <ArrowUpLeft size={17} />
            </a>
            <small>پس از ثبت سفارش، پیام‌ها و فایل‌ها را می‌توانید از پنل مشتری با تیم در میان بگذارید.</small>
          </div>
        </div>
      </section>
    </>
  )
}
