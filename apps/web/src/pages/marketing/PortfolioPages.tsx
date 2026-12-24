import { ArrowUpLeft, Check, Sparkles } from 'lucide-react'
import { projects } from '../../data/siteContent'
import { useSeo } from '../../hooks/useSeo'
import { truncateSeoDescription } from '../../data/seo'
import { Breadcrumb, NotFoundPage, PageHero, SectionIntro } from './MarketingUi'

export function PortfolioIndex() {
  return (
    <>
      <PageHero
        eyebrow="نمونه‌کارها / SELECTED CONCEPTS"
        title={
          <>
            هر مسئله، یک مسیر
            <br />
            <span>و یک تجربه متفاوت</span>
          </>
        }
        description="در این مجموعه، نمونه‌های مفهومی برای نمایش رویکرد طراحی و توانایی‌های اجرایی ارائه شده‌اند؛ این موارد سوابق یا نتایج پروژه‌های واقعی مشتریان نیستند."
      />
      <Breadcrumb current="نمونه‌کارها" />
      <section className="marketing-section">
        <div className="container">
          <div className="portfolio-filter-note">
            <Sparkles size={16} />
            <span>تمام موارد زیر پروژه مفهومی (Concept) هستند و برای نمایش توانایی‌های طراحی ساخته شده‌اند.</span>
          </div>
          <div className="portfolio-project-grid">
            {projects.map((project) => {
              const Icon = project.icon
              return (
                <a
                  className={`portfolio-project-card tone-${project.tone}`}
                  href={`/portfolio/${project.slug}`}
                  key={project.slug}
                >
                  <div className="portfolio-project-art">
                    <div className="project-art-window">
                      <span />
                      <span />
                      <span />
                    </div>
                    <div className="project-art-symbol">
                      <Icon size={48} strokeWidth={1.15} />
                    </div>
                    <span className="project-art-name">{project.name}</span>
                    <span className="project-art-caption">{project.category}</span>
                  </div>
                  <div className="portfolio-project-info">
                    <div>
                      <span className="project-category">
                        {project.category} · {project.type}
                      </span>
                      <h3>{project.title}</h3>
                      <p>{project.description}</p>
                    </div>
                    <span className="project-open">
                      <ArrowUpLeft size={18} />
                    </span>
                  </div>
                </a>
              )
            })}
          </div>
        </div>
      </section>
    </>
  )
}

export function ProjectDetail({ slug }: { slug: string }) {
  const project = projects.find((item) => item.slug === slug)
  useSeo(
    project
      ? {
          title: `${project.name} | ${project.title} | استودیو دیجیتال`,
          description: truncateSeoDescription(project.description),
          path: `/portfolio/${slug}`,
        }
      : null,
  )
  if (!project) return <NotFoundPage />
  const Icon = project.icon
  return (
    <>
      <PageHero
        eyebrow={`${project.category} / CONCEPT CASE`}
        title={
          <>
            {project.name}
            <br />
            <span>{project.title}</span>
          </>
        }
        description={project.description}
        compact
      />
      <Breadcrumb current={project.name} parent={{ label: 'نمونه‌کارها', href: '/portfolio' }} />
      <section className="marketing-section">
        <div className="container case-layout">
          <div className={`case-art tone-${project.tone}`}>
            <div className="case-art-backdrop" />
            <span className="case-art-icon">
              <Icon size={60} strokeWidth={1.15} />
            </span>
            <strong>{project.name}</strong>
            <small>{project.category}</small>
          </div>
          <div className="case-summary">
            <span className="concept-label">
              <Sparkles size={14} /> پروژه مفهومی
            </span>
            <span className="eyebrow">
              <i className="eyebrow-dot" />
              درباره کانسپت
            </span>
            <h2>{project.title}</h2>
            <p>{project.description}</p>
            <p>{project.result}</p>
            <div className="case-service-tags">
              {project.services.map((service) => (
                <span key={service}>{service}</span>
              ))}
            </div>
            <a href="/estimate" className="button button-primary">
              درخواست پروژه‌ای مشابه <ArrowUpLeft size={17} />
            </a>
          </div>
        </div>
      </section>
      <section className="marketing-section marketing-section-soft">
        <div className="container">
          <SectionIntro
            eyebrow="دامنه مفهومی"
            title="چه بخش‌هایی در این ایده دیده شده‌اند؟"
            description="این فهرست، محدوده مفهومی طرح را نشان می‌دهد و به معنی پیاده‌سازی یا بهره‌برداری واقعی از یک سامانه نیست."
          />
          <div className="outcome-grid">
            {project.scope.map((item, index) => (
              <div className="outcome-item" key={item}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <Check size={17} />
                <strong>{item}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="marketing-section">
        <div className="container">
          <SectionIntro
            eyebrow="کانسپت‌های دیگر"
            title="نگاهی به پروژه‌های مفهومی دیگر"
            description="حوزه‌ها و مسئله‌های متفاوت، رویکردهای طراحی متفاوتی می‌طلبند."
          />
          <div className="portfolio-project-grid portfolio-related">
            {projects
              .filter((item) => item.slug !== slug)
              .slice(0, 3)
              .map((item) => {
                const ProjectIcon = item.icon
                return (
                  <a
                    href={`/portfolio/${item.slug}`}
                    className={`portfolio-project-card tone-${item.tone}`}
                    key={item.slug}
                  >
                    <div className="portfolio-project-art">
                      <div className="project-art-window">
                        <span />
                        <span />
                        <span />
                      </div>
                      <div className="project-art-symbol">
                        <ProjectIcon size={42} />
                      </div>
                      <span className="project-art-name">{item.name}</span>
                      <span className="project-art-caption">{item.category}</span>
                    </div>
                    <div className="portfolio-project-info">
                      <div>
                        <span className="project-category">{item.type}</span>
                        <h3>{item.title}</h3>
                      </div>
                      <span className="project-open">
                        <ArrowUpLeft size={18} />
                      </span>
                    </div>
                  </a>
                )
              })}
          </div>
        </div>
      </section>
    </>
  )
}
