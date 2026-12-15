import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import { TrailFilters } from '../components/TrailFilters'
import {
  localizedTrailName,
  localizedTrailRegion,
} from '../data/trails'
import { useTrailCatalog } from '../hooks/useTrailCatalog'
import { useLocale } from '../i18n/LocaleContext'
import {
  coverUrl,
  filterTrails,
  inferTripType,
  type HomeFilters,
} from '../lib/homeRanking'

/** Explore = search + hidden filters (no featured carousel). */
export function ExplorePage() {
  const { t, lang } = useLocale()
  const { trails, loading } = useTrailCatalog()
  const [difficulty, setDifficulty] = useState('all')
  const [season, setSeason] = useState<HomeFilters['season']>('all')
  const [tripType, setTripType] = useState<HomeFilters['tripType']>('all')
  const [query, setQuery] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const filtered = useMemo(
    () => filterTrails(trails, { difficulty, season, tripType, query }),
    [trails, difficulty, season, tripType, query],
  )

  return (
    <AppChrome
      showSearch
      searchValue={query}
      onSearchChange={setQuery}
      meta={t.nav.explore}
    >
      <div className="page home-page">
        <div className="section-head section-head--with-filter">
          <div>
            <h1>{t.nav.explore}</h1>
            <p>{t.explore.lede}</p>
          </div>
          <TrailFilters
            difficulty={difficulty}
            season={season}
            tripType={tripType}
            open={filtersOpen}
            onOpenChange={setFiltersOpen}
            onDifficulty={setDifficulty}
            onSeason={setSeason}
            onTripType={setTripType}
          />
        </div>

        {loading ? (
          <p className="muted">{t.catalog.loading}</p>
        ) : filtered.length === 0 ? (
          <p className="trail-empty" role="status">
            {t.catalog.emptyFiltered}
          </p>
        ) : (
          <ul className="trail-rows">
            {filtered.map((trail) => {
              const cover = coverUrl(trail)
              const trip = trail.tripType || inferTripType(trail)
              return (
                <li key={trail.id}>
                  <Link className="trail-row" to={`/trail/${trail.slug}`}>
                    <div
                      className={`trail-row-cover${cover ? '' : ' trail-row-cover--empty'}`}
                    >
                      {cover ? <img src={cover} alt="" loading="lazy" /> : null}
                    </div>
                    <div className="trail-row-body">
                      <p className="trail-region">
                        {localizedTrailRegion(trail, lang)}
                      </p>
                      <h2>{localizedTrailName(trail, lang)}</h2>
                      <ul className="trail-meta trail-meta--compact">
                        <li>
                          {t.difficulty[trail.difficultyKey] || trail.difficulty}
                        </li>
                        <li>{t.tripType[trip]}</li>
                        <li>
                          {lang === 'ar' && trail.seasonAr
                            ? trail.seasonAr
                            : trail.season}
                        </li>
                      </ul>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </AppChrome>
  )
}
