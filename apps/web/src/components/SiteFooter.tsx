import { ArrowLeft, ArrowUpLeft, Instagram, Linkedin, Send } from 'lucide-react'
import { DEFAULT_SERVICES } from '@agency/shared'
import { toMarketingServices } from '../data/siteContent'
import { siteConfig } from '../data/siteConfig'
import { useCatalog } from '../hooks/useCatalog'

const socialIcons = [Instagram, Linkedin, Send]

export default function SiteFooter() {
  const catalogQuery = useCatalog()
  const services = toMarketingServices(catalogQuery.data ? catalogQuery.data.services : DEFAULT_SERVICES)

  return (
    <footer className="site-footer" id="contact">
      <div className="container">
        <div className="footer-cta">
          <div>
            <span className="eyebrow eyebrow-light">
              <span className="eyebrow-dot" />
              قدم بعدی از اینجا شروع می‌شود
            </span>
            <h2>
              برای ساختن چیزی
              <br />
              <span>متفاوت</span> آماده‌اید؟
            </h2>
            <p>کمی از ایده‌تان بگویید؛ با هم مسیر درست را پیدا می‌کنیم.</p>
          </div>
          <a className="button button-white" href="/estimate">
            شروع برآورد <ArrowUpLeft size={18} />
          </a>
          <div className="footer-orbit orbit-one" />
          <div className="footer-orbit orbit-two" />
        </div>

        <div className="footer-main">
          <div className="footer-about">
            <a className="brand brand-footer" href="/">
              <span className="brand-mark" aria-hidden="true">
                <span />
              </span>
              <span className="brand-copy">
                <strong>{siteConfig.name}</strong>
                <small>{siteConfig.tagline}</small>
              </span>
            </a>
            <p>همراه کسب‌وکارها برای ساخت تجربه‌های دیجیتال کاربردی، ماندگار و قابل توسعه.</p>
            {siteConfig.socialLinks.length > 0 && (
              <div className="social-links" aria-label="شبکه‌های اجتماعی">
                {siteConfig.socialLinks.map((link, index) => {
                  const Icon = socialIcons[index % socialIcons.length]
                  return (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label={link.label}
                    >
                      <Icon size={17} />
                    </a>
                  )
                })}
              </div>
            )}
          </div>

          <div className="footer-links">
            <h3>خدمات ما</h3>
            {services.map((service) => (
              <a href={`/services/${service.id}`} key={service.id}>
                {service.title}
                <ArrowLeft size={13} />
              </a>
            ))}
          </div>
          <div className="footer-links">
            <h3>دسترسی سریع</h3>
            <a href="/about">
              درباره ما
              <ArrowLeft size={13} />
            </a>
            <a href="/process">
              مراحل همکاری
              <ArrowLeft size={13} />
            </a>
            <a href="/portfolio">
              نمونه‌کارها
              <ArrowLeft size={13} />
            </a>
            <a href="/pricing">
              تعرفه خدمات
              <ArrowLeft size={13} />
            </a>
            <a href="/blog">
              وبلاگ
              <ArrowLeft size={13} />
            </a>
            <a href="/faq">
              پرسش‌های متداول
              <ArrowLeft size={13} />
            </a>
            <a href="/contact">
              تماس با ما
              <ArrowLeft size={13} />
            </a>
            <a href="/account">
              پنل مشتریان
              <ArrowLeft size={13} />
            </a>
            <a href="/admin">
              پنل مدیریت
              <ArrowLeft size={13} />
            </a>
          </div>
          <div className="footer-contact">
            <h3>راه‌های ارتباطی</h3>
            <span>برای شروع همکاری یا دریافت مشاوره</span>
            {siteConfig.email ? (
              <a href={`mailto:${siteConfig.email}`} dir="ltr">
                {siteConfig.email}
              </a>
            ) : (
              <span>ایمیل عمومی هنوز تنظیم نشده است.</span>
            )}
            <a href="/estimate" className="footer-contact-link">
              شروع برآورد پروژه <ArrowUpLeft size={15} />
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© تمامی حقوق این طرح نمایشی محفوظ است.</span>
          <span>ساخته‌شده با دقت، برای تجربه‌ای بهتر.</span>
        </div>
      </div>
    </footer>
  )
}
