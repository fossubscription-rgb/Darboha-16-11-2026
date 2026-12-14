import { Link } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import { useLocale } from '../i18n/LocaleContext'

/** Favorites + trips already done — stub until account sync. */
export function LibraryPage() {
  const { t } = useLocale()

  return (
    <AppChrome meta={t.nav.library}>
      <div className="page stub-page">
        <h1>{t.nav.library}</h1>
        <p>{t.library.lede}</p>
        <ul className="stub-sections">
          <li>
            <h2>{t.library.favorites}</h2>
            <p className="trail-empty" role="status">
              {t.library.favoritesEmpty}
            </p>
          </li>
          <li>
            <h2>{t.library.done}</h2>
            <p className="trail-empty" role="status">
              {t.library.doneEmpty}
            </p>
          </li>
        </ul>
        <Link className="btn btn-primary" to="/">
          {t.library.backHome}
        </Link>
      </div>
    </AppChrome>
  )
}
