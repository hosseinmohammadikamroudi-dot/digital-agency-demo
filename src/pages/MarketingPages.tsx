import {
  ArrowLeft, ArrowUpLeft, BadgeCheck, Check, ChevronDown,
  Clock3, FileText, Headphones, Layers3, Mail, MessageCircle, MonitorSmartphone, MousePointer2,
  ShieldCheck, Sparkles, Target, Wallet, Workflow,
} from 'lucide-react'
import { articles, faqs, plans, processStages, projects, services } from '../data/siteContent'
import { getAdminArticles } from '../data/adminStore'
import type { ReactNode } from 'react'
import EstimateWizard from '../components/EstimateWizard'

function PageHero({ eyebrow, title, description, compact = false }: { eyebrow: string; title: ReactNode; description: string; compact?: boolean }) {
  return (
    <section className={`page-hero ${compact ? 'page-hero-compact' : ''}`}>
      <div className="container page-hero-inner">
        <div className="page-hero-orb page-hero-orb-one" />
        <div className="page-hero-orb page-hero-orb-two" />
        <span className="eyebrow"><i className="eyebrow-dot" />{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </section>
  )
}

function Breadcrumb({ current, parent }: { current: string; parent?: { label: string; href: string } }) {
  return <div className="container breadcrumb"><a href="/">خانه</a><ArrowLeft size={13} />{parent && <><a href={parent.href}>{parent.label}</a><ArrowLeft size={13} /></>}<span>{current}</span></div>
}

function SectionIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="marketing-section-intro"><span className="eyebrow"><i className="eyebrow-dot" />{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>
}

function ServiceCard({ service }: { service: (typeof services)[number] }) {
  const Icon = service.icon
  return (
    <a className="marketing-service-card" href={`/services/${service.slug}`}>
      <div className="marketing-card-top"><span className="marketing-icon"><Icon size={22} /></span><span className="marketing-number">{service.number}</span></div>
      <span className="marketing-card-tag">{service.tag}</span>
      <h3>{service.title}</h3>
      <p>{service.summary}</p>
      <span className="marketing-card-link">جزئیات خدمت <ArrowUpLeft size={16} /></span>
    </a>
  )
}

function ServicesIndex() {
  return <>
    <PageHero eyebrow="خدمات ما / SERVICES" title={<>همراهی در تمام مسیر<br /><span>رشد دیجیتال</span></>} description="خدمات را می‌توانید جداگانه یا در قالب یک برنامه یکپارچه انتخاب کنید؛ هر پیشنهاد بر اساس نیاز واقعی کسب‌وکار شما شکل می‌گیرد." />
    <Breadcrumb current="خدمات" />
    <section className="marketing-section"><div className="container">
      <SectionIntro eyebrow="یک مجموعه، چند تخصص مکمل" title="از ساخت زیرساخت تا جذب مخاطب" description="هر خدمت خروجی و محدوده مشخص دارد. در صورت نیاز، چند خدمت را کنار هم قرار می‌دهیم تا تجربه‌ای منسجم از اولین تماس تا رشد پس از تحویل شکل بگیرد." />
      <div className="marketing-services-grid">{services.map((service) => <ServiceCard key={service.slug} service={service} />)}</div>
    </div></section>
    <section className="marketing-band"><div className="container marketing-band-inner"><div><span className="eyebrow eyebrow-light"><i className="eyebrow-dot" />پیشنهاد متناسب با پروژه شما</span><h2>نمی‌دانید از کدام خدمت شروع کنید؟</h2><p>نیازتان را توضیح دهید تا مسیر مناسب را با هم مشخص کنیم.</p></div><a className="button button-white" href="/estimate">شروع برآورد <ArrowUpLeft size={17} /></a></div></section>
  </>
}

function ServiceDetail({ slug }: { slug: string }) {
  const service = services.find((item) => item.slug === slug)
  if (!service) return <NotFoundPage />
  const Icon = service.icon
  const related = services.filter((item) => service.related.includes(item.slug))
  return <>
    <PageHero eyebrow={service.tag} title={<>{service.title}<br /><span>با نگاه به نتیجه</span></>} description={service.summary} />
    <Breadcrumb current={service.shortTitle} parent={{ label: 'خدمات', href: '/services' }} />
    <section className="marketing-section"><div className="container detail-intro-layout">
      <div className="detail-main-copy"><span className="eyebrow"><i className="eyebrow-dot" />رویکرد ما</span><h2>{service.title} برای حل مسئله، نه صرفاً تحویل یک خروجی</h2><p>{service.intro}</p><div className="detail-cta-row"><a className="button button-primary" href={`/estimate?service=${service.slug}`}>درخواست برآورد این خدمت <ArrowUpLeft size={17} /></a><a className="text-link" href="/process">مشاهده مراحل همکاری <ArrowLeft size={16} /></a></div></div>
      <div className="detail-visual-card"><div className="detail-visual-glow" /><span className="detail-visual-icon"><Icon size={34} strokeWidth={1.5} /></span><span className="detail-visual-label">{service.tag}</span><strong>هدف روشن.<br />راهکار متناسب.</strong><div className="detail-visual-lines"><i /><i /><i /></div><span className="detail-visual-foot">طراحی‌شده بر اساس نیاز پروژه</span></div>
    </div></section>
    <section className="marketing-section marketing-section-soft"><div className="container"><SectionIntro eyebrow="خروجی‌های قابل تحویل" title="در پایان چه چیزی دریافت می‌کنید؟" description="محدوده نهایی هر پروژه در پیشنهاد و قرارداد ثبت می‌شود. موارد زیر چارچوب خروجی‌های قابل انتخاب این خدمت هستند." /><div className="outcome-grid">{service.outcomes.map((item, index) => <div className="outcome-item" key={item}><span>{String(index + 1).padStart(2, '0')}</span><Check size={17} /><strong>{item}</strong></div>)}</div></div></section>
    <section className="marketing-section"><div className="container"><SectionIntro eyebrow="روش اجرا" title="گام‌به‌گام و قابل پیگیری" description="پیشرفت پروژه بر اساس خروجی هر مرحله بررسی می‌شود؛ زمان‌بندی نهایی پس از روشن‌شدن دامنه کار ارائه خواهد شد." /><div className="service-process-list">{service.process.map((item, index) => <div className="service-process-item" key={item}><span>۰{index + 1}</span><strong>{item}</strong><ArrowLeft size={17} /></div>)}</div></div></section>
    <section className="marketing-section marketing-section-soft"><div className="container"><SectionIntro eyebrow="امکانات قابل انتخاب" title="قابلیت‌ها متناسب با دامنه پروژه" description="همه قابلیت‌ها برای همه پروژه‌ها ضروری نیستند؛ انتخاب نهایی با توجه به نیاز، بودجه و اولویت شما انجام می‌شود." /><div className="feature-chip-grid">{service.features.map((feature) => <span className="feature-chip" key={feature}><BadgeCheck size={16} />{feature}</span>)}</div></div></section>
    {related.length > 0 && <section className="marketing-section"><div className="container"><SectionIntro eyebrow="خدمات مکمل" title="گاهی نتیجه بهتر از ترکیب چند تخصص به دست می‌آید" description="خدمات مرتبط را می‌توانید در یک درخواست چندخدمتی کنار هم انتخاب کنید." /><div className="marketing-services-grid related-services">{related.map((item) => <ServiceCard key={item.slug} service={item} />)}</div></div></section>}
    <section className="marketing-band"><div className="container marketing-band-inner"><div><span className="eyebrow eyebrow-light"><i className="eyebrow-dot" />گام بعدی</span><h2>برای این خدمت یک پیشنهاد متناسب می‌خواهید؟</h2><p>نیازها و اولویت‌ها را مشخص کنید تا پیشنهاد اولیه شکل بگیرد.</p></div><a className="button button-white" href={`/estimate?service=${service.slug}`}>درخواست برآورد <ArrowUpLeft size={17} /></a></div></section>
  </>
}

function PortfolioIndex() {
  return <>
    <PageHero eyebrow="نمونه‌کارها / SELECTED CONCEPTS" title={<>هر مسئله، یک مسیر<br /><span>و یک تجربه متفاوت</span></>} description="در این مجموعه، نمونه‌های مفهومی برای نمایش رویکرد طراحی و توانایی‌های اجرایی ارائه شده‌اند؛ این موارد سوابق یا نتایج پروژه‌های واقعی مشتریان نیستند." />
    <Breadcrumb current="نمونه‌کارها" />
    <section className="marketing-section"><div className="container"><div className="portfolio-filter-note"><Sparkles size={16} /><span>تمام موارد زیر پروژه مفهومی (Concept) هستند و برای نمایش توانایی‌های طراحی ساخته شده‌اند.</span></div><div className="portfolio-project-grid">{projects.map((project) => {
      const Icon = project.icon
      return <a className={`portfolio-project-card tone-${project.tone}`} href={`/portfolio/${project.slug}`} key={project.slug}><div className="portfolio-project-art"><div className="project-art-window"><span /><span /><span /></div><div className="project-art-symbol"><Icon size={48} strokeWidth={1.15} /></div><span className="project-art-name">{project.name}</span><span className="project-art-caption">{project.category}</span></div><div className="portfolio-project-info"><div><span className="project-category">{project.category} · {project.type}</span><h3>{project.title}</h3><p>{project.description}</p></div><span className="project-open"><ArrowUpLeft size={18} /></span></div></a>
    })}</div></div></section>
  </>
}

function ProjectDetail({ slug }: { slug: string }) {
  const project = projects.find((item) => item.slug === slug)
  if (!project) return <NotFoundPage />
  const Icon = project.icon
  return <>
    <PageHero eyebrow={`${project.category} / CONCEPT CASE`} title={<>{project.name}<br /><span>{project.title}</span></>} description={project.description} compact />
    <Breadcrumb current={project.name} parent={{ label: 'نمونه‌کارها', href: '/portfolio' }} />
    <section className="marketing-section"><div className="container case-layout"><div className={`case-art tone-${project.tone}`}><div className="case-art-backdrop" /><span className="case-art-icon"><Icon size={60} strokeWidth={1.15} /></span><strong>{project.name}</strong><small>{project.category}</small></div><div className="case-summary"><span className="concept-label"><Sparkles size={14} /> پروژه مفهومی</span><span className="eyebrow"><i className="eyebrow-dot" />درباره کانسپت</span><h2>{project.title}</h2><p>{project.description}</p><p>{project.result}</p><div className="case-service-tags">{project.services.map((service) => <span key={service}>{service}</span>)}</div><a href="/estimate" className="button button-primary">درخواست پروژه‌ای مشابه <ArrowUpLeft size={17} /></a></div></div></section>
    <section className="marketing-section marketing-section-soft"><div className="container"><SectionIntro eyebrow="دامنه مفهومی" title="چه بخش‌هایی در این ایده دیده شده‌اند؟" description="این فهرست، محدوده مفهومی طرح را نشان می‌دهد و به معنی پیاده‌سازی یا بهره‌برداری واقعی از یک سامانه نیست." /><div className="outcome-grid">{project.scope.map((item, index) => <div className="outcome-item" key={item}><span>{String(index + 1).padStart(2, '0')}</span><Check size={17} /><strong>{item}</strong></div>)}</div></div></section>
    <section className="marketing-section"><div className="container"><SectionIntro eyebrow="کانسپت‌های دیگر" title="نگاهی به پروژه‌های مفهومی دیگر" description="حوزه‌ها و مسئله‌های متفاوت، رویکردهای طراحی متفاوتی می‌طلبند." /><div className="portfolio-project-grid portfolio-related">{projects.filter((item) => item.slug !== slug).slice(0, 3).map((item) => { const ProjectIcon = item.icon; return <a href={`/portfolio/${item.slug}`} className={`portfolio-project-card tone-${item.tone}`} key={item.slug}><div className="portfolio-project-art"><div className="project-art-window"><span /><span /><span /></div><div className="project-art-symbol"><ProjectIcon size={42} /></div><span className="project-art-name">{item.name}</span><span className="project-art-caption">{item.category}</span></div><div className="portfolio-project-info"><div><span className="project-category">{item.type}</span><h3>{item.title}</h3></div><span className="project-open"><ArrowUpLeft size={18} /></span></div></a> })}</div></div></section>
  </>
}

function PricingPage() {
  return <>
    <PageHero eyebrow="تعرفه و پیشنهاد / PRICING" title={<>شفافیت در محدوده،<br /><span>هزینه و مسیر اجرا</span></>} description="پلن‌ها نقطه شروع گفت‌وگو هستند، نه بسته‌های اجباری. پیشنهاد نهایی با توجه به نیازمندی‌ها و دامنه واقعی پروژه تنظیم می‌شود." />
    <Breadcrumb current="تعرفه خدمات" />
    <section className="marketing-section"><div className="container"><div className="pricing-intro-note"><Wallet size={19} /><div><strong>قیمت ثابت و ساختگی نمایش نمی‌دهیم.</strong><p>هزینه نهایی پس از بررسی نوع سایت، امکانات، حجم محتوا، سطح طراحی و خدمات مکمل در یک پیشنهاد مکتوب مشخص می‌شود.</p></div></div><div className="pricing-card-grid">{plans.map((plan) => <article className={`pricing-card ${plan.featured ? 'pricing-card-featured' : ''}`} key={plan.slug}>{plan.featured && <span className="pricing-popular">انتخاب پیشنهادی</span>}<span className="pricing-english">{plan.english}</span><h2>{plan.name}</h2><p className="pricing-description">{plan.description}</p><div className="pricing-price"><strong>نیازمند برآورد</strong><small>بر اساس دامنه و امکانات پروژه</small></div><a className={`button ${plan.featured ? 'button-primary' : 'button-outline'}`} href={`/estimate?plan=${plan.slug}`}>انتخاب این مسیر <ArrowUpLeft size={17} /></a><div className="pricing-divider" /><span className="pricing-bestfor">مناسب برای: {plan.bestFor}</span><ul>{plan.features.map((feature) => <li key={feature}><Check size={15} />{feature}</li>)}</ul></article>)}</div></div></section>
    <section className="marketing-section marketing-section-soft"><div className="container"><SectionIntro eyebrow="اصول قیمت‌گذاری" title="چه چیزهایی هزینه را تغییر می‌دهند؟" description="قیمت‌گذاری بر اساس واحدهای کاری و پیچیدگی واقعی انجام می‌شود؛ بودجه پیشنهادی شما برای اولویت‌بندی و فازبندی استفاده خواهد شد." /><div className="pricing-factors-grid"><div><MonitorSmartphone size={22} /><strong>نوع و ابعاد پروژه</strong><p>تعداد صفحات، قالب‌ها، محصولات یا جریان‌های کاربری.</p></div><div><Layers3 size={22} /><strong>امکانات و یکپارچگی</strong><p>پنل‌ها، پرداخت، نقش‌ها، API و سرویس‌های خارجی.</p></div><div><Target size={22} /><strong>سطح طراحی و محتوا</strong><p>میزان تحقیق، طراحی اختصاصی، تولید و بازنویسی محتوا.</p></div><div><Clock3 size={22} /><strong>زمان و پشتیبانی</strong><p>اولویت زمانی، مراحل تحویل و سطح خدمات پس از انتشار.</p></div></div></div></section>
    <section className="marketing-band"><div className="container marketing-band-inner"><div><span className="eyebrow eyebrow-light"><i className="eyebrow-dot" />پیشنهاد برای کسب‌وکار شما</span><h2>نیازتان را به یک پیشنهاد روشن تبدیل کنیم.</h2><p>برآورد اولیه به شما کمک می‌کند دامنه پروژه را بهتر بشناسید.</p></div><a className="button button-white" href="/estimate">شروع برآورد <ArrowUpLeft size={17} /></a></div></section>
  </>
}

function EstimatePage() {
  return <>
    <PageHero eyebrow="شروع همکاری / PROJECT BRIEF" title={<>نیازتان را مشخص کنید؛<br /><span>پیشنهاد را شفاف ببینید.</span></>} description="خدمات موردنیاز را انتخاب کنید، جزئیات پروژه را پاسخ دهید و یک برآورد اولیه تعاملی دریافت کنید." compact />
    <Breadcrumb current="شروع برآورد" />
    <EstimateWizard />
  </>
}


function BlogIndex() {
  const contentSettings = getAdminArticles()
  const visibleArticles = articles.filter((article) => contentSettings.find((item) => item.id === article.slug)?.status !== 'draft').map((article) => {
    const settings = contentSettings.find((item) => item.id === article.slug)
    return settings ? { ...article, title: settings.title, category: settings.category } : article
  })
  return <>
    <PageHero eyebrow="دانش و راهنما / INSIGHTS" title={<>تصمیم بهتر با<br /><span>اطلاعات روشن‌تر</span></>} description="راهنماهایی برای شناخت خدمات دیجیتال، انتخاب مسیر مناسب و تصمیم‌گیری آگاهانه درباره طراحی، محتوا و رشد آنلاین." />
    <Breadcrumb current="وبلاگ" />
    <section className="marketing-section"><div className="container">
      <SectionIntro eyebrow="مطالب منتخب" title="از پرسش‌های مهم شروع کنیم" description="محتوای این بخش آموزشی و عمومی است و جایگزین بررسی تخصصی نیاز هر پروژه نیست." />
      <div className="article-grid">{visibleArticles.map((article, index) => <a className="article-card" href={`/blog/${article.slug}`} key={article.slug}><div className={`article-art article-art-${index + 1}`}><span>{String(index + 1).padStart(2, '0')}</span><strong>{article.category}</strong><i /></div><div className="article-card-content"><div className="article-meta"><span>{article.category}</span><span>{article.readingTime} مطالعه</span></div><h2>{article.title}</h2><p>{article.excerpt}</p><span className="marketing-card-link">مطالعه راهنما <ArrowUpLeft size={16} /></span></div></a>)}</div>
    </div></section>
    <section className="marketing-band"><div className="container marketing-band-inner"><div><span className="eyebrow eyebrow-light"><i className="eyebrow-dot" />از دانش تا اجرا</span><h2>برای تصمیم‌گیری درباره پروژه‌تان راهنمایی می‌خواهید؟</h2><p>نیازها و اولویت‌ها را مرور می‌کنیم و مسیر مناسب را پیشنهاد می‌دهیم.</p></div><a className="button button-white" href="/contact">ارتباط با ما <ArrowUpLeft size={17} /></a></div></section>
  </>
}

function ArticleDetail({ slug }: { slug: string }) {
  const baseArticle = articles.find((item) => item.slug === slug)
  const settings = getAdminArticles().find((item) => item.id === slug)
  const article = baseArticle && settings?.status !== 'draft' ? { ...baseArticle, title: settings?.title || baseArticle.title, category: settings?.category || baseArticle.category } : undefined
  if (!article) return <NotFoundPage />
  return <>
    <PageHero eyebrow={`${article.category} / INSIGHT`} title={<>{article.title}<br /><span>راهنمای تصمیم‌گیری</span></>} description={article.excerpt} compact />
    <Breadcrumb current={article.title} parent={{ label: 'وبلاگ', href: '/blog' }} />
    <section className="marketing-section"><div className="container article-layout"><aside className="article-sidebar"><span className="article-sidebar-label">در این مطلب</span>{article.sections.map((section, index) => <a key={section.heading} href={`#article-section-${index}`}>{section.heading}</a>)}<a className="article-sidebar-cta" href="/estimate">شروع برآورد <ArrowUpLeft size={15} /></a></aside><article className="article-content"><div className="article-meta"><span>{article.category}</span><span>{article.readingTime} مطالعه</span></div><p className="article-lead">{article.intro}</p>{article.sections.map((section, index) => <section id={`article-section-${index}`} key={section.heading}><h2>{section.heading}</h2><p>{section.body}</p></section>)}<div className="article-end-note"><Sparkles size={17} /><p>هر پروژه شرایط و محدودیت‌های خودش را دارد. برای دریافت پیشنهاد متناسب، نیازها و اولویت‌ها را مشخص کنید.</p><a href="/estimate">درخواست برآورد <ArrowUpLeft size={15} /></a></div></article></div></section>
    <section className="marketing-section marketing-section-soft"><div className="container"><SectionIntro eyebrow="مطالب مرتبط" title="مطالعه را ادامه دهید" description="راهنماهای دیگر برای بررسی بهتر گزینه‌ها و مسیر اجرا." /><div className="article-related-grid">{articles.filter((item) => item.slug !== slug && getAdminArticles().find((setting) => setting.id === item.slug)?.status !== 'draft').map((item) => <a className="article-related" key={item.slug} href={`/blog/${item.slug}`}><span>{item.category}</span><strong>{item.title}</strong><ArrowUpLeft size={16} /></a>)}</div></div></section>
  </>
}

function ProcessPage() {
  return <>
    <PageHero eyebrow="فرایند همکاری / OUR PROCESS" title={<>بدانید در هر مرحله<br /><span>چه اتفاقی می‌افتد.</span></>} description="یک مسیر شفاف کمک می‌کند تصمیم‌ها، مسئولیت‌ها و خروجی‌ها از ابتدا روشن باشند." />
    <Breadcrumb current="فرایند همکاری" />
    <section className="marketing-section"><div className="container"><div className="process-detail-grid">{processStages.map((stage, index) => { const Icon = stage.icon; return <article className="process-detail-card" key={stage.title}><span className="process-detail-number">۰{index + 1}</span><span className="marketing-icon"><Icon size={23} /></span><h2>{stage.title}</h2><p>{stage.text}</p></article> })}</div><div className="process-commitments"><div><Clock3 size={20} /><strong>زمان‌بندی مکتوب</strong><p>زمان هر مرحله پس از مشخص‌شدن دامنه کار ثبت می‌شود.</p></div><div><FileText size={20} /><strong>محدوده توافق‌شده</strong><p>خروجی‌ها، اصلاحات و موارد خارج از محدوده شفاف هستند.</p></div><div><MessageCircle size={20} /><strong>ارتباط قابل پیگیری</strong><p>تصمیم‌ها و بازخوردهای پروژه در مسیر همکاری ثبت می‌شوند.</p></div></div></div></section>
    <section className="marketing-band"><div className="container marketing-band-inner"><div><span className="eyebrow eyebrow-light"><i className="eyebrow-dot" />شروع مسیر</span><h2>پروژه شما می‌تواند از همین‌جا شروع شود.</h2><p>نیازهایتان را تعریف کنید تا مرحله اول را دقیق‌تر برنامه‌ریزی کنیم.</p></div><a className="button button-white" href="/estimate">شروع برآورد <ArrowUpLeft size={17} /></a></div></section>
  </>
}

function AboutPage() {
  return <>
    <PageHero eyebrow="درباره ما / ABOUT" title={<>فناوری باید به یک<br /><span>هدف واقعی خدمت کند.</span></>} description="استودیو دیجیتال در این نمونه نمایشی به‌عنوان همراهی برای طراحی، ساخت و رشد تجربه‌های آنلاین معرفی می‌شود." />
    <Breadcrumb current="درباره ما" />
    <section className="marketing-section"><div className="container about-layout"><div><span className="eyebrow"><i className="eyebrow-dot" />نگاه ما</span><h2>از تصمیم درست شروع می‌کنیم، نه از ابزار.</h2></div><div className="about-copy"><p>هر کسب‌وکار مسئله و مخاطب متفاوتی دارد. به همین دلیل، راهکار را با شناخت نیاز واقعی آغاز می‌کنیم و میان طراحی، فناوری، محتوا و بازاریابی ارتباط برقرار می‌کنیم.</p><p>هدف این وب‌سایت نمایشی، نشان‌دادن تجربه‌ای یکپارچه است: از آشنایی با خدمات و دریافت پیشنهاد تا مدیریت سفارش و همراهی پس از تحویل.</p><div className="about-values"><span><Target size={17} />تمرکز بر مسئله</span><span><ShieldCheck size={17} />تعهد شفاف</span><span><Workflow size={17} />همکاری مرحله‌ای</span></div></div></div></section>
    <section className="marketing-section marketing-section-soft"><div className="container"><SectionIntro eyebrow="اصول همکاری" title="چیزی که در تمام پروژه‌ها ثابت می‌ماند" description="صرف‌نظر از اندازه و نوع پروژه، اصول همکاری باید روشن و قابل بررسی باشند." /><div className="about-principles"><div><BadgeCheck size={22} /><strong>شفافیت</strong><p>هزینه، زمان و محدوده اجرا بدون ابهام اعلام می‌شود.</p></div><div><MousePointer2 size={22} /><strong>تجربه کاربر</strong><p>تصمیم‌های طراحی از نیاز و رفتار کاربر آغاز می‌شوند.</p></div><div><Headphones size={22} /><strong>همراهی</strong><p>آموزش و پشتیبانی متناسب با پروژه دیده می‌شود.</p></div></div></div></section>
  </>
}

function FAQPage() {
  return <>
    <PageHero eyebrow="پرسش‌های متداول / FAQ" title={<>پیش از شروع،<br /><span>پاسخ پرسش‌هایتان را بیابید.</span></>} description="پاسخ‌های زیر چارچوب همکاری پیشنهادی را توضیح می‌دهند. جزئیات نهایی هر پروژه در پیشنهاد و قرارداد مشخص می‌شود." compact />
    <Breadcrumb current="پرسش‌های متداول" />
    <section className="marketing-section"><div className="container faq-page-layout"><div><span className="eyebrow"><i className="eyebrow-dot" />راهنمای همکاری</span><h2>پرسیدن، بخشی از تصمیم درست است.</h2><p>در صورت باقی‌ماندن سؤال، می‌توانید درخواست گفت‌وگو ثبت کنید.</p><a className="button button-outline" href="/contact">ارتباط با ما <ArrowUpLeft size={17} /></a></div><div className="faq-list">{faqs.map((faq, index) => <details className="faq-item" key={faq.q} open={index === 0}><summary>{faq.q}<ChevronDown size={18} /></summary><p>{faq.a}</p></details>)}</div></div></section>
  </>
}

function ContactPage() {
  return <>
    <PageHero eyebrow="ارتباط با ما / CONTACT" title={<>بیایید درباره ایده‌تان<br /><span>گفت‌وگو کنیم.</span></>} description="برای شروع همکاری، دریافت اطلاعات بیشتر یا بررسی اولیه نیازهایتان از راه ارتباطی زیر استفاده کنید." compact />
    <Breadcrumb current="تماس با ما" />
    <section className="marketing-section"><div className="container contact-layout"><div className="contact-copy"><span className="eyebrow"><i className="eyebrow-dot" />شروع گفت‌وگو</span><h2>اولین قدم، توضیح مسئله است.</h2><p>کافی است درباره کسب‌وکار، هدف و چالشی که می‌خواهید حل کنید بنویسید. اطلاعات تماس این نسخه نمایشی موقت است و باید پیش از انتشار جایگزین شود.</p><div className="contact-detail"><span><Mail size={18} /></span><div><small>ایمیل نمونه</small><a href="mailto:hello@example.com">hello@example.com</a></div></div><div className="contact-detail"><span><MessageCircle size={18} /></span><div><small>مسیر پیشنهادی</small><a href="/estimate">ثبت درخواست اولیه</a></div></div></div><div className="contact-panel"><span className="contact-panel-icon"><Mail size={25} /></span><h3>درخواست مشاوره</h3><p>برای جلوگیری از ارسال اطلاعات به نشانی غیرواقعی، فرم ارسال در این نسخه فعال نشده است.</p><a className="button button-primary" href="mailto:hello@example.com?subject=درخواست%20مشاوره">بازکردن برنامه ایمیل <ArrowUpLeft size={17} /></a><small>این نشانی صرفاً placeholder است.</small></div></div></section>
  </>
}

function NotFoundPage() {
  return <section className="marketing-section"><div className="container not-found"><span>۴۰۴</span><h1>این صفحه پیدا نشد.</h1><p>ممکن است نشانی تغییر کرده باشد یا صفحه هنوز در نسخه نمایشی ساخته نشده باشد.</p><a className="button button-primary" href="/">بازگشت به صفحه اصلی <ArrowUpLeft size={17} /></a></div></section>
}

export default function MarketingPages({ pathname }: { pathname: string }) {
  const segments = pathname.split('/').filter(Boolean)
  if (pathname === '/services') return <ServicesIndex />
  if (segments[0] === 'services' && segments[1]) return <ServiceDetail slug={segments[1]} />
  if (pathname === '/portfolio') return <PortfolioIndex />
  if (segments[0] === 'portfolio' && segments[1]) return <ProjectDetail slug={segments[1]} />
  if (pathname === '/pricing') return <PricingPage />
  if (pathname === '/blog') return <BlogIndex />
  if (segments[0] === 'blog' && segments[1]) return <ArticleDetail slug={segments[1]} />
  if (pathname === '/estimate') return <EstimatePage />
  if (pathname === '/process') return <ProcessPage />
  if (pathname === '/about') return <AboutPage />
  if (pathname === '/faq') return <FAQPage />
  if (pathname === '/contact') return <ContactPage />
  return <NotFoundPage />
}
