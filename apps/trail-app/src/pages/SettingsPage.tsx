import { useState } from 'react'
import { AppChrome } from '../components/AppChrome'
import { useAppPrefs } from '../i18n/AppPrefsContext'
import { useLocale } from '../i18n/LocaleContext'

export function SettingsPage() {
  const { t, lang, setLang } = useLocale()
  const { theme, glass, navLabels, setTheme, setGlass, setNavLabels } =
    useAppPrefs()
  const [signedOutNote, setSignedOutNote] = useState<string | null>(null)

  return (
    <AppChrome meta={t.nav.settings}>
      <div className="page settings-page">
        <h1>{t.nav.settings}</h1>

        <section className="settings-block" aria-labelledby="settings-profile">
          <h2 id="settings-profile">{t.settings.profile}</h2>
          <div className="settings-profile-card">
            <div className="settings-avatar" aria-hidden>
              D
            </div>
            <div>
              <p className="settings-profile-name">{t.settings.profileName}</p>
              <p className="settings-profile-meta">{t.settings.accountStub}</p>
            </div>
          </div>
        </section>

        <section className="settings-block" aria-labelledby="settings-language">
          <h2 id="settings-language">{t.settings.language}</h2>
          <div className="settings-segment" role="group">
            <button
              type="button"
              className={`settings-seg${lang === 'en' ? ' is-active' : ''}`}
              aria-pressed={lang === 'en'}
              onClick={() => setLang('en')}
            >
              English
            </button>
            <button
              type="button"
              className={`settings-seg${lang === 'ar' ? ' is-active' : ''}`}
              aria-pressed={lang === 'ar'}
              onClick={() => setLang('ar')}
            >
              العربية
            </button>
          </div>
        </section>

        <section
          className="settings-block"
          aria-labelledby="settings-appearance"
        >
          <h2 id="settings-appearance">{t.settings.appearance}</h2>
          <p className="settings-hint">{t.settings.appearanceHint}</p>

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

          <div className="settings-field">
            <p className="settings-field-label">{t.settings.theme}</p>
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
          </div>

          <div className="settings-field">
            <p className="settings-field-label">{t.settings.glass}</p>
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
          </div>
        </section>

        <section className="settings-block" aria-labelledby="settings-units">
          <h2 id="settings-units">{t.settings.units}</h2>
          <p className="settings-static">{t.settings.unitsStub}</p>
        </section>

        <section className="settings-block" aria-labelledby="settings-privacy">
          <h2 id="settings-privacy">{t.settings.privacy}</h2>
          <p className="settings-static">{t.settings.privacyStub}</p>
        </section>

        <div className="settings-footer">
          <section
            className="settings-block settings-block--foot"
            aria-labelledby="settings-about"
          >
            <h2 id="settings-about">{t.settings.about}</h2>
            <dl className="settings-about">
              <div>
                <dt>{t.settings.appName}</dt>
                <dd>Darboha Trail</dd>
              </div>
              <div>
                <dt>{t.settings.version}</dt>
                <dd>0.0.1 · prototype</dd>
              </div>
              <div>
                <dt>{t.settings.buildNote}</dt>
                <dd>{t.settings.buildNoteValue}</dd>
              </div>
            </dl>
          </section>

          <button
            type="button"
            className="btn btn-signout"
            onClick={() => setSignedOutNote(t.settings.signOutStub)}
          >
            {t.settings.signOut}
          </button>
          {signedOutNote ? (
            <p className="settings-signout-note" role="status">
              {signedOutNote}
            </p>
          ) : null}
        </div>
      </div>
    </AppChrome>
  )
}
