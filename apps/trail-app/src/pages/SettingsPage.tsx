import { AppChrome } from '../components/AppChrome'
import { useLocale } from '../i18n/LocaleContext'

export function SettingsPage() {
  const { t, lang, toggleLang } = useLocale()

  return (
    <AppChrome meta={t.nav.settings}>
      <div className="page stub-page">
        <h1>{t.nav.settings}</h1>
        <p>{t.settings.lede}</p>
        <dl className="profile-facts">
          <div>
            <dt>{t.settings.language}</dt>
            <dd>{lang === 'ar' ? 'العربية' : 'English'}</dd>
          </div>
          <div>
            <dt>{t.settings.account}</dt>
            <dd>{t.settings.accountStub}</dd>
          </div>
          <div>
            <dt>{t.settings.units}</dt>
            <dd>{t.settings.unitsStub}</dd>
          </div>
        </dl>
        <button type="button" className="btn btn-ghost" onClick={toggleLang}>
          {t.langToggle}
        </button>
      </div>
    </AppChrome>
  )
}