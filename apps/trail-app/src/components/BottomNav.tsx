import { NavLink } from 'react-router-dom'
import { useLocale } from '../i18n/LocaleContext'

/** Settings is bottom-left per locked IA; then Home · Explore · Library. */
const TABS = [
  { to: '/settings', end: false, key: 'settings' as const },
  { to: '/', end: true, key: 'home' as const },
  { to: '/explore', end: false, key: 'explore' as const },
  { to: '/library', end: false, key: 'library' as const },
]

export function BottomNav() {
  const { t } = useLocale()

  return (
    <nav className="bottom-nav" aria-label={t.nav.label}>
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
          <span className="bottom-nav-label">{t.nav[tab.key]}</span>
        </NavLink>
      ))}
    </nav>
  )
}
