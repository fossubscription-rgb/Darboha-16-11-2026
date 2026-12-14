import { Link } from 'react-router-dom'
import { useLocale } from '../i18n/LocaleContext'
import { BottomNav } from './BottomNav'
import { PrototypeBanner } from './PrototypeBanner'

type Props = {
  children: React.ReactNode
  meta?: string
  /** Compact brand header (non-Home screens). */
  showHeader?: boolean
  showSearch?: boolean
  searchValue?: string
  onSearchChange?: (value: string) => void
  /** Hide sticky bottom tabs (e.g. full-screen follow map). */
  hideBottomNav?: boolean
  /** Home: edge-to-edge featured — no chrome header. */
  bare?: boolean
}

export function AppChrome({
  children,
  meta,
  showHeader = true,
  showSearch = false,
  searchValue = '',
  onSearchChange,
  hideBottomNav = false,
  bare = false,
}: Props) {
  const { t } = useLocale()
  const metaText = meta ?? t.metaCatalog
  const headerOn = showHeader && !bare

  return (
    <div
      className={`app-shell${hideBottomNav ? '' : ' app-shell--nav'}${bare ? ' app-shell--bare' : ''}`}
    >
      <PrototypeBanner />
      {headerOn ? (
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
          </div>
        </header>
      ) : null}
      {showSearch && !bare ? (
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
