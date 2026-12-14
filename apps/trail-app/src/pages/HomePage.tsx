import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import {
  localizedTrailName,
  localizedTrailRegion,
  type FollowTrail,
} from '../data/trails'
import { useTrailCatalog } from '../hooks/useTrailCatalog'
import { useUserLocation } from '../hooks/useUserLocation'
import { useLocale } from '../i18n/LocaleContext'
import {
  coverUrl,
  filterTrails,
  formatDistanceKm,
  inferTripType,
  rankFeatured,
  type HomeFilters,
  type RankedTrail,
  type TripType,
} from '../lib/homeRanking'

const DIFFICULTY_KEYS = ['easy', 'moderate', 'hard', 'expert'] as const
const TRIP_KEYS: TripType[] = ['hike', 'wadi', 'coast']

function TrailRow({
  trail,
  distanceKm,
}: {
  trail: FollowTrail
  distanceKm?: number
}) {
  const { t, lang } = useLocale()
  const cover = coverUrl(trail)
  const trip = trail.tripType || inferTripType(trail)
  const seasonHint =
    lang === 'ar' && trail.seasonAr ? trail.seasonAr : trail.season
  const difficulty =
    t.difficulty[trail.difficulty] ||
    t.difficulty[trail.difficultyKey] ||
    trail.difficulty
  const dist = formatDistanceKm(distanceKm, lang)

  return (
    <li>
      <Link className="trail-row" to={`/trail/${trail.slug}`}>
        <div
          className={`trail-row-cover${cover ? '' : ' trail-row-cover--empty'}`}
        >
          {cover ? (
            <img src={cover} alt="" loading="lazy" />
          ) : (
            <span aria-hidden />
          )}
        </div>
        <div className="trail-row-body">
          <p className="trail-region">{localizedTrailRegion(trail, lang)}</p>
          <h2>{localizedTrailName(trail, lang)}</h2>
          <ul className="trail-meta trail-meta--compact">
            <li>{difficulty}</li>
            <li>{t.tripType[trip]}</li>
            <li>{seasonHint}</li>
            {dist ? <li>{dist}</li> : null}
          </ul>
        </div>
      </Link>
    </li>
  )
}

function FeaturedCard({ trail }: { trail: RankedTrail }) {
  const { t, lang } = useLocale()
  const cover = coverUrl(trail)
  const trip = trail.tripType || inferTripType(trail)
  const dist = formatDistanceKm(trail.distanceKm, lang)

  return (
    <Link className="featured-card" to={`/trail/${trail.slug}`}>
      <div
        className={`featured-card-media${cover ? '' : ' featured-card-media--empty'}`}
      >
        {cover ? <img src={cover} alt="" loading="lazy" /> : null}
        <div className="featured-card-shade" />
        <div className="featured-card-copy">
          <p className="featured-card-kicker">
            {t.tripType[trip]}
            {dist ? ` · ${dist}` : ''}
          </p>
          <h3>{localizedTrailName(trail, lang)}</h3>
          <p className="featured-card-meta">
            {t.difficulty[trail.difficultyKey] || trail.difficulty}
            {' · '}
            {lang === 'ar' && trail.seasonAr ? trail.seasonAr : trail.season}
          </p>
        </div>
      </div>
    </Link>
  )
}

export function HomePage() {
  const { t } = useLocale()
  const { trails, liveCount, loading, liveError, supabaseConfigured } =
    useTrailCatalog()
  const { coords, status: gpsStatus } = useUserLocation(true)

  const [difficulty, setDifficulty] = useState('all')
  const [season, setSeason] = useState<HomeFilters['season']>('all')
  const [tripType, setTripType] = useState<HomeFilters['tripType']>('all')
  const [query, setQuery] = useState('')

  const filters: HomeFilters = useMemo(
    () => ({ difficulty, season, tripType, query }),
    [difficulty, season, tripType, query],
  )

  const featured = useMemo(
    () => rankFeatured(trails, coords, 6),
    [trails, coords],
  )

  const featuredRailRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const rail = featuredRailRef.current
    if (!rail) return
    rail.scrollLeft = 0
  }, [featured.trails])

  const filtered = useMemo(
    () => filterTrails(trails, filters),
    [trails, filters],
  )

  const featuredTitle =
    featured.mode === 'nearby' ? t.home.featuredNearby : t.home.featuredSeasonal
  const featuredHint =
    featured.mode === 'nearby'
      ? t.home.featuredNearbyHint
      : gpsStatus === 'pending'
        ? t.home.featuredGpsPending
        : t.home.featuredSeasonalHint

  const chip = (
    active: boolean,
    label: string,
    onClick: () => void,
  ) => (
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
      meta={t.metaCatalog}
    >
      <div className="page home-page">
        <div className="home-status" role="status">
          {loading ? (
            <p>{t.catalog.loading}</p>
          ) : supabaseConfigured ? (
            <p>
              {t.catalog.liveOn} ·{' '}
              <strong>{t.catalog.liveCount(liveCount)}</strong>
              {liveError ? ` · ${liveError}` : ''}
            </p>
          ) : (
            <p>{t.catalog.liveOff}</p>
          )}
        </div>

        <section className="home-section" aria-labelledby="featured-heading">
          <div className="section-head">
            <h1 id="featured-heading">{featuredTitle}</h1>
            <p>{featuredHint}</p>
          </div>
          {featured.trails.length === 0 ? (
            <p className="trail-empty" role="status">
              {t.home.emptyFeatured}
            </p>
          ) : (
            <div className="featured-rail" role="list" ref={featuredRailRef}>
              {featured.trails.map((trail) => (
                <div key={trail.id} role="listitem">
                  <FeaturedCard trail={trail} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="home-section" aria-labelledby="chips-heading">
          <div className="section-head section-head--compact">
            <h2 id="chips-heading">{t.home.categories}</h2>
            <p>{t.home.categoriesHint}</p>
          </div>

          <div className="chip-groups">
            <div className="chip-row" aria-label={t.catalog.filterDifficulty}>
              {chip(difficulty === 'all', t.catalog.filterAll, () =>
                setDifficulty('all'),
              )}
              {DIFFICULTY_KEYS.map((key) =>
                chip(difficulty === key, t.difficulty[key], () =>
                  setDifficulty(key),
                ),
              )}
            </div>
            <div className="chip-row" aria-label={t.catalog.filterSeason}>
              {chip(season === 'all', t.home.seasonAll, () => setSeason('all'))}
              {chip(season === 'now', t.home.seasonNow, () => setSeason('now'))}
              {chip(season === 'cool', t.home.seasonCool, () =>
                setSeason('cool'),
              )}
            </div>
            <div className="chip-row" aria-label={t.home.tripTypeLabel}>
              {chip(tripType === 'all', t.catalog.filterAll, () =>
                setTripType('all'),
              )}
              {TRIP_KEYS.map((key) =>
                chip(tripType === key, t.tripType[key], () => setTripType(key)),
              )}
            </div>
          </div>
        </section>

        <section className="home-section" aria-labelledby="list-heading">
          <div className="section-head section-head--compact">
            <h2 id="list-heading">{t.home.listTitle}</h2>
            <p>{t.home.listCount(filtered.length)}</p>
          </div>

          {filtered.length === 0 ? (
            <p className="trail-empty" role="status">
              {t.catalog.emptyFiltered}
            </p>
          ) : (
            <ul className="trail-rows">
              {filtered.map((trail) => {
                const featuredMatch = featured.trails.find(
                  (f) => f.id === trail.id,
                )
                return (
                  <TrailRow
                    key={trail.id}
                    trail={trail}
                    distanceKm={featuredMatch?.distanceKm}
                  />
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </AppChrome>
  )
}
