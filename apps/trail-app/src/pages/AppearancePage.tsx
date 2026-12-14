import { Link } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import {
  GLASS_OPACITY_MAX,
  GLASS_OPACITY_MIN,
  useAppPrefs,
} from '../i18n/AppPrefsContext'
import { useLocale } from '../i18n/LocaleContext'

export function AppearancePage() {
  const { t } = useLocale()
  const {
    theme,
    glass,
    glassOpacity,
    navLabels,
    setTheme,
    setGlass,
    setGlassOpacity,
    setNavLabels,
  } = useAppPrefs()

  return (
    <AppChrome meta={t.settings.appearance}>
      <div className="page settings-page appearance-page">
        <div className="settings-subhead">
          <Link className="settings-back" to="/settings">
            {t.settings.back}
          </Link>
          <h1>{t.settings.appearance}</h1>
          <p className="settings-hint">{t.settings.appearanceHint}</p>
        </div>

        <section className="settings-block" aria-labelledby="appearance-labels">
          <h2 id="appearance-labels" className="visually-hidden">
            {t.settings.navLabels}
          </h2>
          <label className="settings-row">
            <span>
              <strong>{t.settings.navLabels}</strong>
              <span className="settings-row-desc">{t.settings.navLabelsHint}</span>
            </span>
            <button
              type="button"
              className={`settings-toggle${navLabels ? ' is-on' : ''}`}
              role="switch"
              aria-checked={navLabels}
              onClick={() => setNavLabels(!navLabels)}
            >
              <span className="settings-toggle-knob" />
            </button>
          </label>
        </section>

        <section className="settings-block" aria-labelledby="appearance-theme">
          <h2 id="appearance-theme">{t.settings.theme}</h2>
          <div className="settings-segment" role="group">
            <button
              type="button"
              className={`settings-seg${theme === 'light' ? ' is-active' : ''}`}
              aria-pressed={theme === 'light'}
              onClick={() => setTheme('light')}
            >
              {t.settings.themeLight}
            </button>
            <button
              type="button"
              className={`settings-seg${theme === 'dark' ? ' is-active' : ''}`}
              aria-pressed={theme === 'dark'}
              onClick={() => setTheme('dark')}
            >
              {t.settings.themeDark}
            </button>
          </div>
        </section>

        <section className="settings-block" aria-labelledby="appearance-glass">
          <h2 id="appearance-glass">{t.settings.glass}</h2>
          <div className="settings-segment" role="group">
            <button
              type="button"
              className={`settings-seg${glass === 'liquid' ? ' is-active' : ''}`}
              aria-pressed={glass === 'liquid'}
              onClick={() => setGlass('liquid')}
            >
              {t.settings.glassLiquid}
            </button>
            <button
              type="button"
              className={`settings-seg${glass === 'solid' ? ' is-active' : ''}`}
              aria-pressed={glass === 'solid'}
              onClick={() => setGlass('solid')}
            >
              {t.settings.glassSolid}
            </button>
          </div>

          <div
            className={`settings-field glass-opacity-field${glass === 'solid' ? ' is-disabled' : ''}`}
          >
            <div className="settings-field-label-row">
              <p className="settings-field-label">{t.settings.glassOpacity}</p>
              <span className="glass-opacity-value" aria-live="polite">
                {glassOpacity}%
              </span>
            </div>
            <p className="settings-row-desc">{t.settings.glassOpacityHint}</p>
            <input
              className="glass-opacity-slider"
              type="range"
              min={GLASS_OPACITY_MIN}
              max={GLASS_OPACITY_MAX}
              step={1}
              value={glassOpacity}
              disabled={glass === 'solid'}
              aria-label={t.settings.glassOpacity}
              onChange={(e) => setGlassOpacity(Number(e.target.value))}
            />
            <div className="glass-opacity-ends" aria-hidden>
              <span>{t.settings.glassMoreClear}</span>
              <span>{t.settings.glassMoreSolid}</span>
            </div>
          </div>
        </section>
      </div>
    </AppChrome>
  )
}
