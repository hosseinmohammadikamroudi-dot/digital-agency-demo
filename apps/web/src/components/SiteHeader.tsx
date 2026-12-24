import { useEffect, useId, useState } from 'react'
import { ArrowUpLeft, ChevronDown, LogOut, Menu, Moon, Sun, UserRound, X } from 'lucide-react'
import { useAuth } from '../auth/useAuth'
import { PhaseSixQuickTools } from './PhaseSixTools'

type SiteHeaderProps = {
  isDark: boolean
  onToggleTheme: () => void
}

const navigation = [
  { label: 'خدمات', href: '/services' },
  { label: 'نمونه‌کارها', href: '/portfolio' },
  { label: 'تعرفه‌ها', href: '/pricing' },
  { label: 'فرایند همکاری', href: '/process' },
  { label: 'درباره ما', href: '/about' },
]

export default function SiteHeader({ isDark, onToggleTheme }: SiteHeaderProps) {
  const { status, user, isAdmin, logout } = useAuth()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isMoreOpen, setIsMoreOpen] = useState(false)
  const navId = useId()
  const moreMenuId = useId()
  const closeMenu = () => {
    setIsMenuOpen(false)
    setIsMoreOpen(false)
  }
  useEffect(() => {
    if (!isMenuOpen && !isMoreOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenu()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isMenuOpen, isMoreOpen])
  const handleLogout = () => {
    closeMenu()
    void logout().then(() => window.location.assign('/'))
  }

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="/" aria-label="صفحه اصلی استودیو دیجیتال" onClick={closeMenu}>
          <span className="brand-mark" aria-hidden="true">
            <span />
          </span>
          <span className="brand-copy">
            <strong>استودیو دیجیتال</strong>
            <small>از ایده تا رشد آنلاین</small>
          </span>
        </a>

        <nav id={navId} className={`main-nav ${isMenuOpen ? 'is-open' : ''}`} aria-label="ناوبری اصلی">
          {navigation.map((item) => (
            <a key={item.href} href={item.href} onClick={closeMenu}>
              {item.label}
            </a>
          ))}
          <div className={`nav-more-wrap ${isMoreOpen ? 'is-open' : ''}`}>
            <button
              type="button"
              className="nav-more"
              aria-expanded={isMoreOpen}
              aria-controls={moreMenuId}
              onClick={() => setIsMoreOpen((open) => !open)}
            >
              بیشتر <ChevronDown size={14} />
            </button>
            <div id={moreMenuId} className="nav-more-menu">
              <a href="/blog" onClick={closeMenu}>
                وبلاگ و راهنما
              </a>
              <a href="/faq" onClick={closeMenu}>
                پرسش‌های متداول
              </a>
              <a href="/contact" onClick={closeMenu}>
                تماس با ما
              </a>
            </div>
          </div>
          <a className="mobile-nav-cta" href="/estimate" onClick={closeMenu}>
            شروع برآورد پروژه <ArrowUpLeft size={16} />
          </a>
        </nav>

        <div className="header-actions">
          <PhaseSixQuickTools />
          <button
            className="icon-button theme-toggle"
            onClick={onToggleTheme}
            aria-label={isDark ? 'فعال‌کردن حالت روشن' : 'فعال‌کردن حالت تاریک'}
            title={isDark ? 'حالت روشن' : 'حالت تاریک'}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {status === 'authenticated' && user ? (
            <>
              <a className="header-account-link" href={isAdmin ? '/admin' : '/account'} onClick={closeMenu}>
                <UserRound size={15} /> {isAdmin ? 'پنل مدیریت' : 'پنل من'}
              </a>
              <button
                className="icon-button header-logout"
                onClick={handleLogout}
                aria-label="خروج از حساب"
                title="خروج از حساب"
              >
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <a className="header-account-link" href="/login" onClick={closeMenu}>
              <UserRound size={15} /> ورود / ثبت‌نام
            </a>
          )}
          <a className="button button-primary header-cta" href="/estimate">
            شروع یک پروژه <ArrowUpLeft size={17} />
          </a>
          <button
            className="icon-button menu-toggle"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-label={isMenuOpen ? 'بستن منو' : 'بازکردن منو'}
            aria-expanded={isMenuOpen}
            aria-controls={navId}
          >
            <span className="menu-icon-label">{isMenuOpen ? <X size={21} /> : <Menu size={21} />}</span>
          </button>
        </div>
      </div>
    </header>
  )
}
