import { ArrowUpLeft, Sparkles } from 'lucide-react'
import { getBlogArticles } from '../../data/blog'
import { Breadcrumb, MarketingBand, NotFoundPage, PageHero, SectionIntro } from './MarketingUi'

export function BlogIndex() {
  const visibleArticles = getBlogArticles()
  return (
    <>
      <PageHero
        eyebrow="دانش و راهنما / INSIGHTS"
        title={
          <>
            تصمیم بهتر با
            <br />
            <span>اطلاعات روشن‌تر</span>
          </>
        }
        description="راهنماهایی برای شناخت خدمات دیجیتال، انتخاب مسیر مناسب و تصمیم‌گیری آگاهانه درباره طراحی، محتوا و رشد آنلاین."
      />
      <Breadcrumb current="وبلاگ" />
      <section className="marketing-section">
        <div className="container">
          <SectionIntro
            eyebrow="مطالب منتخب"
            title="از پرسش‌های مهم شروع کنیم"
            description="محتوای این بخش آموزشی و عمومی است و جایگزین بررسی تخصصی نیاز هر پروژه نیست."
          />
          <div className="article-grid">
            {visibleArticles.map((article, index) => (
              <a className="article-card" href={`/blog/${article.slug}`} key={article.slug}>
                <div className={`article-art article-art-${(index % 3) + 1}`}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <strong>{article.category}</strong>
                  <i />
                </div>
                <div className="article-card-content">
                  <div className="article-meta">
                    <span>{article.category}</span>
                    <span>{article.readingTime} مطالعه</span>
                  </div>
                  <h2>{article.title}</h2>
                  <p>{article.excerpt}</p>
                  <span className="marketing-card-link">
                    مطالعه راهنما <ArrowUpLeft size={16} />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>
      <MarketingBand
        eyebrow="از دانش تا اجرا"
        title="برای تصمیم‌گیری درباره پروژه‌تان راهنمایی می‌خواهید؟"
        description="نیازها و اولویت‌ها را مرور می‌کنیم و مسیر مناسب را پیشنهاد می‌دهیم."
        href="/estimate"
        cta="شروع برآورد پروژه"
      />
    </>
  )
}

export function ArticleDetail({ slug }: { slug: string }) {
  const articles = getBlogArticles()
  const article = articles.find((item) => item.slug === slug)
  if (!article) return <NotFoundPage />
  const related = articles.filter((item) => item.slug !== slug)
  return (
    <>
      <PageHero
        eyebrow={`${article.category} / INSIGHT`}
        title={
          <>
            {article.title}
            <br />
            <span>راهنمای تصمیم‌گیری</span>
          </>
        }
        description={article.excerpt}
        compact
      />
      <Breadcrumb current={article.title} parent={{ label: 'وبلاگ', href: '/blog' }} />
      <section className="marketing-section">
        <div className="container article-layout">
          <aside className="article-sidebar">
            <span className="article-sidebar-label">در این مطلب</span>
            {article.sections.map((section, index) => (
              <a key={`${section.heading}-${index}`} href={`#article-section-${index}`}>
                {section.heading}
              </a>
            ))}
            <a className="article-sidebar-cta" href="/estimate">
              شروع برآورد <ArrowUpLeft size={15} />
            </a>
          </aside>
          <article className="article-content">
            <div className="article-meta">
              <span>{article.category}</span>
              <span>{article.readingTime} مطالعه</span>
            </div>
            <p className="article-lead">{article.intro}</p>
            {article.sections.map((section, index) => (
              <section id={`article-section-${index}`} key={`${section.heading}-${index}`}>
                <h2>{section.heading}</h2>
                <p>{section.body}</p>
              </section>
            ))}
            <div className="article-end-note">
              <Sparkles size={17} />
              <p>
                هر پروژه شرایط و محدودیت‌های خودش را دارد. برای دریافت پیشنهاد متناسب، نیازها و اولویت‌ها را مشخص کنید.
              </p>
              <a href="/estimate">
                درخواست برآورد <ArrowUpLeft size={15} />
              </a>
            </div>
          </article>
        </div>
      </section>
      {related.length > 0 && (
        <section className="marketing-section marketing-section-soft">
          <div className="container">
            <SectionIntro
              eyebrow="مطالب مرتبط"
              title="مطالعه را ادامه دهید"
              description="راهنماهای دیگر برای بررسی بهتر گزینه‌ها و مسیر اجرا."
            />
            <div className="article-related-grid">
              {related.map((item) => (
                <a className="article-related" key={item.slug} href={`/blog/${item.slug}`}>
                  <span>{item.category}</span>
                  <strong>{item.title}</strong>
                  <ArrowUpLeft size={16} />
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
