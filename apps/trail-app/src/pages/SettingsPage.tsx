import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import { ONBOARDING_REPLAY_EVENT } from '../components/OnboardingSheet'
import { useLocale } from '../i18n/LocaleContext'
import { resetOnboardingSeen } from '../lib/onboarding'

export function SettingsPage() {
  const { t, lang, setLang } = useLocale()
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

        <section className="settings-block" aria-labelledby="settings-appearance">
          <h2 id="settings-appearance" className="visually-hidden">
            {t.settings.appearance}
          </h2>
          <Link
            className="settings-link-row"
            to="/settings/appearance"
          >
            <span>
              <strong>{t.settings.appearance}</strong>
              <span className="settings-row-desc">{t.settings.appearanceHint}</span>
            </span>
            <span className="settings-link-chevron" aria-hidden>
              ›
            </span>
          </Link>
        </section>

        <section className="settings-block" aria-labelledby="settings-units">
          <h2 id="settings-units">{t.settings.units}</h2>
          <p className="settings-static">{t.settings.unitsStub}</p>
        </section>

        <section className="settings-block" aria-labelledby="settings-privacy">
          <h2 id="settings-privacy">{t.settings.privacy}</h2>
          <p className="settings-static">{t.settings.privacyStub}</p>
        </section>

        <section className="settings-block" aria-labelledby="settings-intro">
          <h2 id="settings-intro" className="visually-hidden">
            {t.settings.replayOnboarding}
          </h2>
          <button
            type="button"
            className="settings-link-row settings-link-row--btn"
            onClick={() => {
              resetOnboardingSeen()
              window.dispatchEvent(new Event(ONBOARDING_REPLAY_EVENT))
            }}
          >
            <span>
              <strong>{t.settings.replayOnboarding}</strong>
            </span>
            <span className="settings-link-chevron" aria-hidden>
              ›
            </span>
          </button>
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
