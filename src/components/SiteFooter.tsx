import { ArrowLeft, ArrowUpLeft, Instagram, Linkedin, Send } from 'lucide-react'

const serviceLinks = [
  { label: 'طراحی و توسعه وب‌سایت', href: '/services/web-design' },
  { label: 'طراحی تجربه و رابط کاربری', href: '/services/ui-ux' },
  { label: 'سئو و بهینه‌سازی', href: '/services/seo' },
  { label: 'تولید محتوا', href: '/services/content' },
  { label: 'بازاریابی دیجیتال', href: '/services/marketing' },
  { label: 'پشتیبانی و نگهداری', href: '/services/support' },
  { label: 'آموزش', href: '/services/training' },
]

export default function SiteFooter() {
  return (
    <footer className="site-footer" id="contact">
      <div className="container">
        <div className="footer-cta">
          <div>
            <span className="eyebrow eyebrow-light"><span className="eyebrow-dot" />قدم بعدی از اینجا شروع می‌شود</span>
            <h2>برای ساختن چیزی<br /><span>متفاوت</span> آماده‌اید؟</h2>
            <p>کمی از ایده‌تان بگویید؛ با هم مسیر درست را پیدا می‌کنیم.</p>
          </div>
          <a className="button button-white" href="/estimate">شروع برآورد <ArrowUpLeft size={18} /></a>
          <div className="footer-orbit orbit-one" /><div className="footer-orbit orbit-two" />
        </div>

        <div className="footer-main">
          <div className="footer-about">
            <a className="brand brand-footer" href="/"><span className="brand-mark" aria-hidden="true"><span /></span><span className="brand-copy"><strong>استودیو دیجیتال</strong><small>از ایده تا رشد آنلاین</small></span></a>
            <p>همراه کسب‌وکارها برای ساخت تجربه‌های دیجیتال کاربردی، ماندگار و قابل توسعه.</p>
            <div className="social-links" aria-label="شبکه‌های اجتماعی"><a href="/contact" aria-label="اینستاگرام"><Instagram size={17} /></a><a href="/contact" aria-label="لینکدین"><Linkedin size={17} /></a><a href="/contact" aria-label="تلگرام"><Send size={17} /></a></div>
          </div>

          <div className="footer-links"><h3>خدمات ما</h3>{serviceLinks.map((item) => <a href={item.href} key={item.href}>{item.label}<ArrowLeft size={13} /></a>)}</div>
          <div className="footer-links"><h3>دسترسی سریع</h3><a href="/about">درباره ما<ArrowLeft size={13} /></a><a href="/process">مراحل همکاری<ArrowLeft size={13} /></a><a href="/portfolio">نمونه‌کارها<ArrowLeft size={13} /></a><a href="/pricing">تعرفه خدمات<ArrowLeft size={13} /></a><a href="/blog">وبلاگ<ArrowLeft size={13} /></a><a href="/faq">پرسش‌های متداول<ArrowLeft size={13} /></a><a href="/contact">تماس با ما<ArrowLeft size={13} /></a><a href="/account">پنل مشتریان<ArrowLeft size={13} /></a><a href="/admin">پنل مدیریت (دمو)<ArrowLeft size={13} /></a></div>
          <div className="footer-contact"><h3>راه‌های ارتباطی</h3><span>برای شروع همکاری یا دریافت مشاوره</span><a href="mailto:hello@example.com" dir="ltr">hello@example.com</a><a href="/contact" className="footer-contact-link">اطلاعات تماس <ArrowUpLeft size={15} /></a></div>
        </div>
        <div className="footer-bottom"><span>© تمامی حقوق این طرح نمایشی محفوظ است.</span><span>ساخته‌شده با دقت، برای تجربه‌ای بهتر.</span></div>
      </div>
    </footer>
  )
}
