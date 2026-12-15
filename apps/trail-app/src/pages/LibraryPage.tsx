import { useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import {
  localizedTrailName,
  localizedTrailRegion,
} from '../data/trails'
import { useTrailCatalog } from '../hooks/useTrailCatalog'
import { useLocale } from '../i18n/LocaleContext'
import { coverUrl } from '../lib/homeRanking'
import { loadSavedSlugs } from '../lib/savedTrails'

/** Favorites from Save on trail pages + trips done stub. */
export function LibraryPage() {
  const { t, lang } = useLocale()
  const { trails, loading } = useTrailCatalog()
  // Re-read when navigating back to Library after Save on a trail page.
  const location = useLocation()
  const savedSlugs = useMemo(() => loadSavedSlugs(), [location.key])

  const saved = useMemo(
    () => trails.filter((tr) => savedSlugs.has(tr.slug)),
    [trails, savedSlugs],
  )

  return (
    <AppChrome meta={t.nav.library}>
      <div className="page stub-page">
        <h1>{t.nav.library}</h1>
        <p>{t.library.lede}</p>
        <ul className="stub-sections">
          <li>
            <h2>{t.library.favorites}</h2>
            {loading ? (
              <p className="muted">{t.catalog.loading}</p>
            ) : saved.length === 0 ? (
              <p className="trail-empty" role="status">
                {t.library.favoritesEmpty}
              </p>
            ) : (
              <ul className="trail-rows">
                {saved.map((trail) => {
                  const cover = coverUrl(trail)
                  return (
                    <li key={trail.id}>
                      <Link className="trail-row" to={`/trail/${trail.slug}`}>
                        <div
                          className={`trail-row-cover${cover ? '' : ' trail-row-cover--empty'}`}
                        >
                          {cover ? (
                            <img src={cover} alt="" loading="lazy" />
                          ) : null}
                        </div>
                        <div className="trail-row-body">
                          <p className="trail-region">
                            {localizedTrailRegion(trail, lang)}
                          </p>
                          <h2>{localizedTrailName(trail, lang)}</h2>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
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
