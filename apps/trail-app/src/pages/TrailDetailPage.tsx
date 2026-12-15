import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import { JourneyOverviewMap } from '../components/JourneyOverviewMap'
import { TrailActionBar } from '../components/TrailActionBar'
import {
  getStubTrailBySlug,
  localizedTrailBlurb,
  localizedTrailName,
  localizedTrailRegion,
  type FollowTrail,
} from '../data/trails'
import { useJourneyRoads } from '../hooks/useJourneyRoads'
import { useUserLocation } from '../hooks/useUserLocation'
import { useLocale } from '../i18n/LocaleContext'
import { formatKm, pathLengthKm } from '../lib/geo'
import { formatDistanceKm } from '../lib/homeRanking'
import {
  buildJourneyStops,
  distanceHomeToTrailKm,
  estimateDriveMinutes,
  type JourneyStopKind,
} from '../lib/journeyStops'
import { fetchLiveFollowTrailBySlug } from '../lib/publishedPlaces'
import { isSlugSaved, toggleSavedSlug } from '../lib/savedTrails'

export function TrailDetailPage() {
  const { slug = '' } = useParams()
  const { t, lang } = useLocale()
  const { coords, status: gpsStatus } = useUserLocation(true)
  const [trail, setTrail] = useState<FollowTrail | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let cancelled = false
    setTrail(undefined)
    setError(null)
    setSaved(isSlugSaved(slug))

    const stub = getStubTrailBySlug(slug)
    if (stub) {
      setTrail(stub)
      return
    }

    void fetchLiveFollowTrailBySlug(slug)
      .then((live) => {
        if (cancelled) return
        setTrail(live)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Failed to load')
        setTrail(null)
      })

    return () => {
      cancelled = true
    }
  }, [slug])

  const roads = useJourneyRoads(trail, coords)
  const stops = roads.stopsOnRoad.length
    ? roads.stopsOnRoad
    : trail
      ? buildJourneyStops(trail, coords)
      : []

  const homeKm = useMemo(() => {
    if (!trail) return null
    if (roads.there?.distanceKm != null) return roads.there.distanceKm
    return distanceHomeToTrailKm(trail, coords)
  }, [trail, coords, roads.there])

  if (trail === undefined) {
    return (
      <AppChrome meta={t.metaLoading} hideBottomNav>
        <div className="page">
          <p className="muted">{t.detail.loading}</p>
        </div>
      </AppChrome>
    )
  }

  if (!trail) {
    return (
      <AppChrome meta={t.metaMissing} hideBottomNav>
        <div className="page not-found">
          <h1>{t.detail.notFound}</h1>
          <p>{error || t.detail.notFoundBody}</p>
          <Link className="btn btn-primary" to="/">
            {t.detail.back}
          </Link>
        </div>
      </AppChrome>
    )
  }

  const cover =
    trail.photos.find((p) => p.isCover)?.url || trail.photos[0]?.url || null
  const measured = pathLengthKm(trail.path)
  const pathKm = measured > 0.05 ? measured : trail.lengthKm
  const start =
    lang === 'ar' && trail.startLabelAr
      ? trail.startLabelAr
      : trail.startLabel || trail.waypoints[0]?.label || '—'
  const end =
    lang === 'ar' && trail.endLabelAr
      ? trail.endLabelAr
      : trail.endLabel ||
        trail.waypoints[trail.waypoints.length - 1]?.label ||
        '—'

  const homeLabel =
    gpsStatus === 'ready' && coords
      ? t.journey.fromHome
      : gpsStatus === 'pending'
        ? t.journey.fromHomePending
        : gpsStatus === 'denied' || gpsStatus === 'unavailable'
          ? t.journey.fromHomeDenied
          : t.journey.fromDefaultHome

  const distLabel = homeKm != null ? formatDistanceKm(homeKm, lang) : null
  const driveMins =
    roads.there?.durationMin ??
    (homeKm != null ? estimateDriveMinutes(homeKm) : null)
  const trailPathKmLabel = formatKm(pathKm)

  const stopKindLabel = (kind: JourneyStopKind) => {
    switch (kind) {
      case 'clinic':
        return t.journey.stopClinic
      case 'restaurant':
        return t.journey.stopRestaurant
      case 'cafe':
        return t.journey.stopCafe
      case 'store':
        return t.journey.stopStore
    }
  }

  return (
    <AppChrome
      meta={trail.source === 'live' ? t.catalog.published : t.catalog.stub}
      hideBottomNav
    >
      <div className="page detail-page detail-page--journey">
        {cover ? (
          <figure className="detail-cover">
            <img src={cover} alt="" />
          </figure>
        ) : (
          <div className="detail-cover detail-cover--empty" aria-hidden="true" />
        )}

        <div className="detail-head">
          <p className="trail-region">{localizedTrailRegion(trail, lang)}</p>
          <span className={`source-pill source-pill--${trail.source}`}>
            {trail.source === 'live' ? t.catalog.published : t.catalog.stub}
          </span>
        </div>
        <h1>{localizedTrailName(trail, lang)}</h1>
        <p className="trail-blurb detail-blurb">{t.journey.lede}</p>

        <div className="home-distance" role="status">
          <p className="home-distance-label">{homeLabel}</p>
          {distLabel ? (
            <p className="home-distance-value">
              <strong>{distLabel}</strong>
              {driveMins != null ? (
                <span> · {t.journey.driveHint(driveMins)}</span>
              ) : null}
            </p>
          ) : (
            <p className="home-distance-value muted">{t.journey.noTrailhead}</p>
          )}
        </div>

        <section className="detail-section journey-paths">
          <h2>{t.journey.pathsTitle}</h2>
          <p className="journey-stops-hint">{t.journey.pathsHint}</p>
          {roads.loading ? (
            <p className="muted">{t.journey.pathsLoading}</p>
          ) : null}
          {!roads.loading && !roads.there ? (
            <p className="muted">{t.journey.pathsFallback}</p>
          ) : null}
          <ul className="path-stats">
            {roads.there ? (
              <li>
                {t.journey.pathsRoadKm(
                  formatKm(roads.there.distanceKm),
                  roads.there.durationMin,
                )}
              </li>
            ) : null}
            <li>{t.journey.pathsTrailKm(trailPathKmLabel)}</li>
          </ul>
          <JourneyOverviewMap
            trail={trail}
            home={roads.home}
            roadThere={roads.there?.path ?? null}
            roadBack={roads.back?.path ?? null}
            stops={stops}
            labels={{
              map: t.journey.mapLabel,
              roads: t.journey.legendRoads,
              trail: t.journey.legendTrail,
              home: t.journey.legendHome,
              trailhead: t.journey.legendTrailhead,
            }}
          />
        </section>

        <section className="detail-section journey-leg">
          <h2>{t.journey.thereTitle}</h2>
          <p>{t.journey.thereHint}</p>
          <div className="btn-row">
            <Link
              className="btn btn-primary"
              to={`/follow/${trail.slug}?leg=there`}
            >
              {t.journey.guideThere}
            </Link>
          </div>
        </section>

        <section className="detail-section">
          <h2>{t.journey.stopsTitle}</h2>
          <p className="journey-stops-hint">{t.journey.stopsHint}</p>
          {roads.stopsLoading ? (
            <p className="muted">{t.journey.stopsLoading}</p>
          ) : null}
          <ul className="journey-stops">
            {stops.map((s) => {
              const sourceLabel = s.prototype
                ? t.journey.prototypeStop
                : s.source === 'osm'
                  ? t.journey.osmStop
                  : t.journey.realStop
              return (
                <li key={s.id} className="journey-stop">
                  <span
                    className={`journey-stop-kind journey-stop-kind--${s.kind}`}
                  >
                    {stopKindLabel(s.kind)}
                  </span>
                  <div className="journey-stop-body">
                    <strong>{lang === 'ar' ? s.nameAr : s.name}</strong>
                    <p>
                      {t.journey.alongWay(formatKm(s.distanceFromHomeKm))}
                      {` · ${sourceLabel}`}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="detail-section journey-leg">
          <h2>{t.journey.backTitle}</h2>
          <p>{t.journey.backHint}</p>
          <div className="btn-row">
            <Link
              className="btn btn-ghost"
              to={`/follow/${trail.slug}?leg=back`}
            >
              {t.journey.guideBack}
            </Link>
          </div>
        </section>

        <section
          id="trail-details"
          className="detail-section trail-details-block"
        >
          <h2>{t.detail.trailSection}</h2>
          <p className="trail-blurb detail-blurb">
            {localizedTrailBlurb(trail, lang)}
          </p>

          <ul className="trail-meta detail-meta">
            <li>
              {t.difficulty[trail.difficulty] ||
                t.difficulty[trail.difficultyKey] ||
                trail.difficulty}
            </li>
            <li>{trail.lengthLabel}</li>
            <li>
              {lang === 'ar' && trail.durationLabelAr
                ? trail.durationLabelAr
                : trail.durationLabel}
            </li>
            <li>
              {lang === 'ar' && trail.seasonAr ? trail.seasonAr : trail.season}
            </li>
            <li>
              {t.detail.mapPath} ~{pathKm.toFixed(1)} km
            </li>
          </ul>

          <dl className="detail-ends">
            <div>
              <dt>{t.detail.start}</dt>
              <dd>{start}</dd>
            </div>
            <div>
              <dt>{t.detail.end}</dt>
              <dd>{end}</dd>
            </div>
          </dl>

          {trail.amenities.length > 0 ? (
            <>
              <h3 className="detail-subhead">{t.detail.nearby}</h3>
              <ul className="amenity-list">
                {trail.amenities.map((a) => (
                  <li key={a.id}>
                    <span className="amenity-kind">{a.kind}</span>
                    <span>
                      {lang === 'ar' && a.nameAr ? a.nameAr : a.name}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          <p className="detail-note">
            {trail.pathKind === 'detailed'
              ? t.detail.noteDetailed
              : t.detail.note}
          </p>
        </section>
      </div>

      <TrailActionBar
        slug={trail.slug}
        saved={saved}
        onToggleSave={() => setSaved(toggleSavedSlug(trail.slug))}
      />
    </AppChrome>
  )
}
