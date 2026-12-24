import { ArrowUpLeft, RefreshCw, Sparkles } from 'lucide-react'
import type { Article } from '@agency/shared'
import { formatDate } from '../../data/portalOrder'
import { usePublishedArticle, usePublishedArticles } from '../../hooks/useArticles'
import { useSeo } from '../../hooks/useSeo'
import { truncateSeoDescription } from '../../data/seo'
import { toApiError } from '../../lib/api/client'
import { Breadcrumb, MarketingBand, NotFoundPage, PageHero, SectionIntro } from './MarketingUi'

function articleReadingTime(article: Article): string {
  return article.readingTime?.trim() || '۲ دقیقه'
}

function articleExcerpt(article: Article): string {
  return article.excerpt?.trim() || 'خلاصه‌ای از این مقاله به‌زودی تکمیل می‌شود.'
}

function splitArticleBody(article: Article): {
  lead: string
  sections: Article['body']
} {
  const body = article.body.filter((section) => section.heading.trim() && section.body.trim())
  const introIndex = body.findIndex((section) => section.heading.trim() === 'مقدمه')
  if (introIndex >= 0) {
    const lead = body[introIndex].body
    return {
      lead,
      sections: body.filter((_, index) => index !== introIndex),
    }
  }
  return {
    lead: articleExcerpt(article),
    sections: body,
  }
}

function BlogLoading() {
  return (
    <section className="marketing-section">
      <div className="container">
        <div className="portal-card">
          <div className="portal-loading-row">
            <span className="auth-gate-spinner" aria-hidden="true" />
            در حال دریافت مقاله‌ها از سرور...
          </div>
        </div>
      </div>
    </section>
  )
}

function BlogError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <section className="marketing-section">
      <div className="container">
        <div className="portal-card">
          <div className="portal-empty">
            <span>
              <RefreshCw size={27} />
            </span>
            <h3>دریافت مقاله‌ها ناموفق بود</h3>
            <p>{message}</p>
            <button type="button" className="button button-primary" onClick={onRetry}>
              تلاش دوباره <RefreshCw size={15} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

export function BlogIndex() {
  const articlesQuery = usePublishedArticles()
  const articles = articlesQuery.data ?? []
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
      {articlesQuery.isLoading ? (
        <BlogLoading />
      ) : articlesQuery.isError ? (
        <BlogError message={toApiError(articlesQuery.error).message} onRetry={() => void articlesQuery.refetch()} />
      ) : (
        <section className="marketing-section">
          <div className="container">
            <SectionIntro
              eyebrow="مطالب منتخب"
              title="از پرسش‌های مهم شروع کنیم"
              description="محتوای این بخش آموزشی و عمومی است و جایگزین بررسی تخصصی نیاز هر پروژه نیست."
            />
            {articles.length ? (
              <div className="article-grid">
                {articles.map((article, index) => (
                  <a className="article-card" href={`/blog/${article.slug}`} key={article.id}>
                    <div className={`article-art article-art-${(index % 3) + 1}`}>
                      <span>{String(index + 1).padStart(2, '0')}</span>
                      <strong>{article.category}</strong>
                      <i />
                    </div>
                    <div className="article-card-content">
                      <div className="article-meta">
                        <span>{article.category}</span>
                        <span>{articleReadingTime(article)} مطالعه</span>
                      </div>
                      <h2>{article.title}</h2>
                      <p>{articleExcerpt(article)}</p>
                      <span className="marketing-card-link">
                        مطالعه راهنما <ArrowUpLeft size={16} />
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="portal-card">
                <div className="portal-empty">
                  <h3>هنوز مقاله‌ای منتشر نشده است</h3>
                  <p>مقاله‌های منتشرشده از پنل مدیریت در این بخش نمایش داده می‌شوند.</p>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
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
  const articleQuery = usePublishedArticle(slug)
  const articlesQuery = usePublishedArticles()
  const article = articleQuery.data
  useSeo(
    article
      ? {
          title: `${article.title} | استودیو دیجیتال`,
          description: truncateSeoDescription(articleExcerpt(article)),
          path: `/blog/${article.slug}`,
          type: 'article',
          keywords: [article.category, 'وبلاگ', 'استودیو دیجیتال'],
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: article.title,
            description: articleExcerpt(article),
            articleSection: article.category,
            inLanguage: 'fa-IR',
            ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
            dateModified: article.updatedAt,
            author: { '@type': 'Organization', name: 'استودیو دیجیتال' },
            publisher: { '@type': 'Organization', name: 'استودیو دیجیتال' },
          },
        }
      : null,
  )

  if (articleQuery.isLoading) {
    return (
      <>
        <PageHero
          eyebrow="وبلاگ / INSIGHT"
          title={
            <>
              مطالعه مقاله
              <br />
              <span>در حال بارگذاری</span>
            </>
          }
          description="محتوای مقاله از سرور استودیو خوانده می‌شود."
          compact
        />
        <BlogLoading />
      </>
    )
  }

  if (articleQuery.isError || !article) {
    const apiError = articleQuery.error ? toApiError(articleQuery.error) : null
    if (apiError?.status === 404) return <NotFoundPage />
    return (
      <>
        <PageHero
          eyebrow="وبلاگ / INSIGHT"
          title={
            <>
              دریافت مقاله
              <br />
              <span>ناموفق بود</span>
            </>
          }
          description="ارتباط با سرور برقرار نشد؛ لطفاً دوباره تلاش کنید."
          compact
        />
        <BlogError
          message={apiError?.message ?? 'مقاله موردنظر پیدا نشد.'}
          onRetry={() => void articleQuery.refetch()}
        />
      </>
    )
  }

  const { lead, sections } = splitArticleBody(article)
  const related = (articlesQuery.data ?? []).filter((item) => item.slug !== slug).slice(0, 3)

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
        description={articleExcerpt(article)}
        compact
      />
      <Breadcrumb current={article.title} parent={{ label: 'وبلاگ', href: '/blog' }} />
      <section className="marketing-section">
        <div className="container article-layout">
          <aside className="article-sidebar">
            <span className="article-sidebar-label">در این مطلب</span>
            {sections.map((section, index) => (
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
              <span>{articleReadingTime(article)} مطالعه</span>
              {article.publishedAt && <span>{formatDate(article.publishedAt)}</span>}
            </div>
            <p className="article-lead">{lead}</p>
            {sections.map((section, index) => (
              <section id={`article-section-${index}`} key={`${section.heading}-${index}`}>
                <h2>{section.heading}</h2>
                <p>{section.body}</p>
              </section>
            ))}
            {!sections.length && (
              <section>
                <h2>ادامه مطلب</h2>
                <p>متن تکمیلی این مقاله به‌زودی از طریق پنل مدیریت تکمیل می‌شود.</p>
              </section>
            )}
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
                <a className="article-related" key={item.id} href={`/blog/${item.slug}`}>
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
