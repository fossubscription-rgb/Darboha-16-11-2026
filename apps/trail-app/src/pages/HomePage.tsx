import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import { FeaturedCarousel } from '../components/FeaturedCarousel'
import { TrailFilters } from '../components/TrailFilters'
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
} from '../lib/homeRanking'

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

export function HomePage() {
  const { t } = useLocale()
  const { trails, liveCount, loading, liveError, supabaseConfigured } =
    useTrailCatalog()
  const { coords, status: gpsStatus } = useUserLocation(true)

  const [difficulty, setDifficulty] = useState('all')
  const [season, setSeason] = useState<HomeFilters['season']>('all')
  const [tripType, setTripType] = useState<HomeFilters['tripType']>('all')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const filters: HomeFilters = useMemo(
    () => ({ difficulty, season, tripType, query: '' }),
    [difficulty, season, tripType],
  )

  const featured = useMemo(
    () => rankFeatured(trails, coords, 6),
    [trails, coords],
  )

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

  return (
    <AppChrome bare meta={t.metaCatalog}>
      <div className="home-page home-page--bare">
        <FeaturedCarousel
          trails={featured.trails}
          title={featuredTitle}
          hint={featuredHint}
        />

        <div className="home-body">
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

          <section className="home-section" aria-labelledby="list-heading">
            <div className="section-head section-head--compact section-head--with-filter">
              <div>
                <h2 id="list-heading">{t.home.listTitle}</h2>
                <p>{t.home.listCount(filtered.length)}</p>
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
      </div>
    </AppChrome>
  )
}
