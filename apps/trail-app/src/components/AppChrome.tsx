import { Link } from 'react-router-dom'
import { useLocale } from '../i18n/LocaleContext'
import { BottomNav } from './BottomNav'
import { PrototypeBanner } from './PrototypeBanner'

type Props = {
  children: React.ReactNode
  meta?: string
  /** Compact brand + optional search (Home). */
  showSearch?: boolean
  searchValue?: string
  onSearchChange?: (value: string) => void
  /** Hide sticky bottom tabs (e.g. full-screen follow map). */
  hideBottomNav?: boolean
}

export function AppChrome({
  children,
  meta,
  showSearch = false,
  searchValue = '',
  onSearchChange,
  hideBottomNav = false,
}: Props) {
  const { t, toggleLang } = useLocale()
  const metaText = meta ?? t.metaCatalog

  return (
    <div className={`app-shell${hideBottomNav ? '' : ' app-shell--nav'}`}>
      <PrototypeBanner />
      <header className="app-header">
        <Link to="/" className="brand-mark" aria-label="Darboha">
          <img
            className="brand-logo brand-logo--nav"
            src="/branding/darboha-logo-light.svg"
            alt="Darboha"
            width={160}
            height={48}
          />
          <span className="brand-trail">{t.brandTrail}</span>
        </Link>
        <div className="header-actions">
          {!showSearch ? <p className="header-meta">{metaText}</p> : null}
          <button
            type="button"
            className="lang-toggle"
            onClick={toggleLang}
            aria-label={t.langToggleAria}
          >
            {t.langToggle}
          </button>
        </div>
      </header>
      {showSearch ? (
        <div className="home-search-bar">
          <label className="home-search">
            <span className="visually-hidden">{t.home.searchLabel}</span>
            <input
              type="search"
              value={searchValue}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder={t.home.searchPlaceholder}
              enterKeyHint="search"
              autoComplete="off"
            />
          </label>
        </div>
      ) : null}
      <main className="main">{children}</main>
      {hideBottomNav ? null : <BottomNav />}
    </div>
  )
}
