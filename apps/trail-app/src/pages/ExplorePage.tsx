import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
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
  type TripType,
} from '../lib/homeRanking'

const DIFFICULTY_KEYS = ['easy', 'moderate', 'hard', 'expert'] as const
const TRIP_KEYS: TripType[] = ['hike', 'wadi', 'coast']

/** Explore = chip + search list (no featured carousel). */
export function ExplorePage() {
  const { t, lang } = useLocale()
  const { trails, loading } = useTrailCatalog()
  const [difficulty, setDifficulty] = useState('all')
  const [season, setSeason] = useState<HomeFilters['season']>('all')
  const [tripType, setTripType] = useState<HomeFilters['tripType']>('all')
  const [query, setQuery] = useState('')

  const filtered = useMemo(
    () => filterTrails(trails, { difficulty, season, tripType, query }),
    [trails, difficulty, season, tripType, query],
  )

  const chip = (active: boolean, label: string, onClick: () => void) => (
    <button
      type="button"
      className={`chip${active ? ' is-active' : ''}`}
      aria-pressed={active}
      onClick={onClick}
    >
      {label}
    </button>
  )

  return (
    <AppChrome
      showSearch
      searchValue={query}
      onSearchChange={setQuery}
      meta={t.nav.explore}
    >
      <div className="page home-page">
        <div className="section-head">
          <h1>{t.nav.explore}</h1>
          <p>{t.explore.lede}</p>
        </div>

        <div className="chip-groups">
          <div className="chip-row">
            {chip(difficulty === 'all', t.catalog.filterAll, () =>
              setDifficulty('all'),
            )}
            {DIFFICULTY_KEYS.map((key) =>
              chip(difficulty === key, t.difficulty[key], () =>
                setDifficulty(key),
              ),
            )}
          </div>
          <div className="chip-row">
            {chip(season === 'all', t.home.seasonAll, () => setSeason('all'))}
            {chip(season === 'now', t.home.seasonNow, () => setSeason('now'))}
            {chip(season === 'cool', t.home.seasonCool, () => setSeason('cool'))}
          </div>
          <div className="chip-row">
            {chip(tripType === 'all', t.catalog.filterAll, () =>
              setTripType('all'),
            )}
            {TRIP_KEYS.map((key) =>
              chip(tripType === key, t.tripType[key], () => setTripType(key)),
            )}
          </div>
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
