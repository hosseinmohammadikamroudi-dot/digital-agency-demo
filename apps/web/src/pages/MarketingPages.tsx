import AboutPage from './marketing/AboutPage'
import { ArticleDetail, BlogIndex } from './marketing/BlogPages'
import ContactPage from './marketing/ContactPage'
import ContractVerifyPage from './marketing/ContractVerifyPage'
import FaqPage from './marketing/FaqPage'
import { EstimatePage, PricingPage } from './marketing/PricingPage'
import { PortfolioIndex, ProjectDetail } from './marketing/PortfolioPages'
import ProcessPage from './marketing/ProcessPage'
import { ServiceDetail, ServicesIndex } from './marketing/ServicesPages'
import { NotFoundPage } from './marketing/MarketingUi'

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
  if (pathname === '/faq') return <FaqPage />
  if (pathname === '/contact') return <ContactPage />
  if (segments[0] === 'contracts' && segments[1] === 'verify' && segments[2]) {
    return <ContractVerifyPage hash={decodeURIComponent(segments[2])} />
  }
  return <NotFoundPage />
}
