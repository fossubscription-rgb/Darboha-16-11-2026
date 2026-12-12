import { Link } from 'react-router-dom'
import { useLocale } from '../i18n/LocaleContext'
import { PrototypeBanner } from './PrototypeBanner'

type Props = {
  children: React.ReactNode
  meta?: string
  /** When true, show brand + motto as the page composition hero (catalog). */
  brandHero?: boolean
}

export function AppChrome({ children, meta, brandHero = false }: Props) {
  const { t, toggleLang, lang } = useLocale()
  const metaText = meta ?? t.metaCatalog

  return (
    <div className="app-shell">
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
          {!brandHero ? <p className="header-meta">{metaText}</p> : null}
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
      {brandHero ? (
        <section className="brand-hero" aria-label="Darboha">
          <img
            className="brand-logo brand-logo--hero"
            src="/branding/darboha-logo-light.svg"
            alt="Darboha"
            width={280}
            height={96}
          />
          <p className="brand-motto" lang={lang}>
            {t.motto}
          </p>
        </section>
      ) : null}
      <main className="main">{children}</main>
    </div>
  )
}
