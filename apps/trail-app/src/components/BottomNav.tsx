import { NavLink } from 'react-router-dom'
import { useAppPrefs } from '../i18n/AppPrefsContext'
import { useLocale } from '../i18n/LocaleContext'

/** Locked IA: Home · Explore · Library · Settings (Settings rightmost). */
const TABS = [
  { to: '/', end: true, key: 'home' as const },
  { to: '/explore', end: false, key: 'explore' as const },
  { to: '/library', end: false, key: 'library' as const },
  { to: '/settings', end: false, key: 'settings' as const },
]

export function BottomNav() {
  const { t } = useLocale()
  const { navLabels, glass } = useAppPrefs()

  return (
    <nav
      className={`bottom-nav bottom-nav--floating${glass === 'liquid' ? ' bottom-nav--glass' : ' bottom-nav--solid'}${navLabels ? '' : ' bottom-nav--icons-only'}`}
      aria-label={t.nav.label}
    >
      {TABS.map((tab) => (
        <NavLink
          key={tab.key}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            `bottom-nav-link${isActive ? ' is-active' : ''}`
          }
        >
          <span
            className={`bottom-nav-icon bottom-nav-icon--${tab.key}`}
            aria-hidden
          />
          {navLabels ? (
            <span className="bottom-nav-label">{t.nav[tab.key]}</span>
          ) : (
            <span className="visually-hidden">{t.nav[tab.key]}</span>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
