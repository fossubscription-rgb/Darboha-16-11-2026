import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import { TrailFollowMap } from '../components/TrailFollowMap'
import {
  getStubTrailBySlug,
  localizedTrailName,
  localizedTrailRegion,
  localizedWaypointLabel,
  localizedWaypointNote,
  type FollowTrail,
  type LatLng,
} from '../data/trails'
import { useJourneyRoads } from '../hooks/useJourneyRoads'
import { useUserLocation } from '../hooks/useUserLocation'
import {
  bearingDegrees,
  compassLabel,
  formatKm,
  haversineKm,
  pathLengthKm,
  pathPrefix,
  positionAlongPath,
} from '../lib/geo'
import { journeyAsFollowTrail } from '../lib/journeyStops'
import { fetchLiveFollowTrailBySlug } from '../lib/publishedPlaces'
import { useLocale } from '../i18n/LocaleContext'

/** Default walk is slow; Faster is for quick demos of long courses. */
const SIM_SPEED = {
  slow: { intervalMs: 200, step: 0.0009 }, // ~3.5 min full route
  fast: { intervalMs: 100, step: 0.012 }, // ~8 s full route
} as const

type SimSpeed = keyof typeof SIM_SPEED

export function FollowTrailPage() {
  const { slug = '' } = useParams()
  const [searchParams] = useSearchParams()
  const legParam = searchParams.get('leg')
  const journeyLeg =
    legParam === 'there' || legParam === 'back' ? legParam : null
  const { t, lang } = useLocale()
  const { coords: homeCoords } = useUserLocation(Boolean(journeyLeg))
  const [baseTrail, setBaseTrail] = useState<FollowTrail | null | undefined>(
    undefined,
  )
  const [loadError, setLoadError] = useState<string | null>(null)
  const roads = useJourneyRoads(
    journeyLeg ? baseTrail : null,
    homeCoords,
  )

  const trail = useMemo(() => {
    if (!baseTrail) return baseTrail
    if (!journeyLeg) return baseTrail
    const road = journeyLeg === 'there' ? roads.there : roads.back
    // When we have road geometry, follow the streets; stop pins snap along it.
    const overlay = journeyAsFollowTrail(
      baseTrail,
      homeCoords,
      journeyLeg,
      road?.path,
      road
        ? { distanceKm: road.distanceKm, durationMin: road.durationMin }
        : null,
    )
    if (roads.stopsOnRoad.length) {
      return {
        ...overlay,
        waypoints: overlay.waypoints.map((wp) => {
          const hit = roads.stopsOnRoad.find((s) => s.id === wp.id)
          return hit ? { ...wp, lat: hit.lat, lng: hit.lng } : wp
        }),
        amenities: roads.stopsOnRoad.map((s) => ({
          id: s.id,
          lat: s.lat,
          lng: s.lng,
          name: s.name,
          nameAr: s.nameAr,
          kind: s.kind,
          mapsUrl: s.mapsUrl,
        })),
      }
    }
    return overlay
  }, [
    baseTrail,
    homeCoords,
    journeyLeg,
    roads.there,
    roads.back,
    roads.stopsOnRoad,
  ])

  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [simSpeed, setSimSpeed] = useState<SimSpeed>('slow')
  const [waypointIndex, setWaypointIndex] = useState(0)
  const [followMe, setFollowMe] = useState(true)
  const [gpsMode, setGpsMode] = useState(false)
  const [gpsPos, setGpsPos] = useState<LatLng | null>(null)
  const [gpsError, setGpsError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setBaseTrail(undefined)
    setLoadError(null)
    setProgress(0)
    setPlaying(false)
    setSimSpeed('slow')
    setWaypointIndex(0)
    setGpsMode(false)
    setGpsPos(null)
    setGpsError(null)

    const stub = getStubTrailBySlug(slug)
    if (stub) {
      setBaseTrail(stub)
      return
    }

    void fetchLiveFollowTrailBySlug(slug)
      .then((live) => {
        if (cancelled) return
        setBaseTrail(live)
      })
      .catch((err) => {
        if (cancelled) return
        setLoadError(err instanceof Error ? err.message : 'Failed to load')
        setBaseTrail(null)
      })

    return () => {
      cancelled = true
    }
  }, [slug])

  // Reset sim when switching there / trail / back
  useEffect(() => {
    setProgress(0)
    setPlaying(false)
    setWaypointIndex(0)
    setFollowMe(true)
  }, [journeyLeg])

  useEffect(() => {
    if (!playing || !trail || gpsMode) return
    const { intervalMs, step } = SIM_SPEED[simSpeed]
    const id = window.setInterval(() => {
      setProgress((p) => {
        const next = Math.min(1, p + step)
        if (next >= 1) setPlaying(false)
        return next
      })
    }, intervalMs)
    return () => window.clearInterval(id)
  }, [playing, trail, gpsMode, simSpeed])

  useEffect(() => {
    if (!gpsMode || !trail) return
    if (!navigator.geolocation) {
      setGpsError(t.follow.gpsUnavailable)
      setGpsMode(false)
      return
    }
    setGpsError(null)
    const watch = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsPos({ lat: pos.coords.latitude, lng: pos.coords.longitude })
      },
      (err) => {
        setGpsError(err.message || t.follow.gpsUnavailable)
        setGpsMode(false)
      },
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 12000 },
    )
    return () => navigator.geolocation.clearWatch(watch)
  }, [gpsMode, trail, t.follow.gpsUnavailable])

  const simPosition = useMemo(
    () => (trail ? positionAlongPath(trail.path, progress) : { lat: 0, lng: 0 }),
    [trail, progress],
  )

  const position = gpsMode && gpsPos ? gpsPos : simPosition
  const activeWaypoint = trail?.waypoints[waypointIndex] ?? null

  const stats = useMemo(() => {
    if (!trail || trail.path.length < 2) {
      return {
        remainingLabel: '—',
        bearingLabel: '—',
        doneKm: 0,
        totalKm: 0,
      }
    }
    const totalKm = pathLengthKm(trail.path)
    const doneKm = pathLengthKm(pathPrefix(trail.path, progress))
    const remainingKm = Math.max(0, totalKm - doneKm)
    const lookAhead = positionAlongPath(trail.path, Math.min(1, progress + 0.04))
    const bearing = bearingDegrees(position, lookAhead)
    return {
      remainingLabel: formatKm(remainingKm),
      bearingLabel: `${compassLabel(bearing)} ${Math.round(bearing)}°`,
      doneKm,
      totalKm,
    }
  }, [trail, progress, position])

  const offRouteM =
    gpsMode && gpsPos && trail
      ? Math.round(
          Math.min(...trail.path.map((p) => haversineKm(gpsPos, p) * 1000)),
        )
      : null

  if (trail === undefined) {
    return (
      <AppChrome meta={t.metaLoading} hideBottomNav>
        <div className="page">
          <p className="muted">{t.follow.loading}</p>
        </div>
      </AppChrome>
    )
  }

  if (!trail) {
    return (
      <AppChrome meta={t.metaMissing} hideBottomNav>
        <div className="page not-found">
          <h1>{t.follow.notFound}</h1>
          <p>{loadError || t.follow.notFoundBody}</p>
          <Link className="btn btn-primary" to="/">
            {t.detail.back}
          </Link>
        </div>
      </AppChrome>
    )
  }

  const wpLabel = activeWaypoint
    ? localizedWaypointLabel(activeWaypoint, lang)
    : t.follow.onRoute
  const wpNote = activeWaypoint
    ? localizedWaypointNote(activeWaypoint, lang)
    : t.follow.defaultNote

  return (
    <AppChrome meta={t.metaFollow} hideBottomNav>
      <div className="follow-layout">
        <div className="follow-toolbar">
          <div>
            <h1>{localizedTrailName(trail, lang)}</h1>
            <p className="sub">
              {localizedTrailRegion(trail, lang)} · {trail.lengthLabel} ·{' '}
              {gpsMode ? t.follow.deviceGps : t.follow.simulated}
              {' · '}
              {trail.source === 'live' ? t.follow.published : t.follow.stub}
            </p>
          </div>
          <div className="toolbar-actions">
            {journeyLeg ? (
              <Link className="btn btn-ghost" to={`/follow/${slug}`}>
                {t.journey.startTrail}
              </Link>
            ) : null}
            <Link className="btn btn-ghost" to={`/trail/${slug}`}>
              {t.follow.details}
            </Link>
            <Link className="btn btn-ghost" to="/">
              {t.follow.all}
            </Link>
          </div>
        </div>

        <TrailFollowMap
          key={`${trail.id}-${journeyLeg ?? 'trail'}-${roads.there || roads.back ? 'roads' : 'line'}`}
          trail={trail}
          position={position}
          activeWaypoint={activeWaypoint}
          progress={gpsMode ? Math.min(0.99, progress) : progress}
          remainingLabel={stats.remainingLabel}
          bearingLabel={stats.bearingLabel}
          followMe={followMe}
          modeLabel={gpsMode ? t.map.gps : t.map.sim}
          focusLabel={
            activeWaypoint
              ? localizedWaypointLabel(activeWaypoint, lang)
              : undefined
          }
          labels={{
            left: t.map.left,
            bearing: t.map.bearing,
            focus: t.map.focus,
            recenter: t.map.recenter,
          }}
          onRecenter={() => setFollowMe(true)}
        />

        <section className="follow-panel" aria-label="Follow controls">
          <h2>{wpLabel}</h2>
          <p>{wpNote || t.follow.defaultNote}</p>

          {gpsError ? <p className="follow-warn">{gpsError}</p> : null}
          {offRouteM != null ? (
            <p className="follow-hint">
              {t.follow.nearest(offRouteM)}
              {offRouteM > 250 ? t.follow.nearestOff : ''}
            </p>
          ) : null}

          <ul className="waypoint-list">
            {trail.waypoints.map((wp, i) => (
              <li key={`${wp.id}-${i}`}>
                <button
                  type="button"
                  aria-current={i === waypointIndex ? 'true' : undefined}
                  onClick={() => {
                    setPlaying(false)
                    setWaypointIndex(i)
                    setFollowMe(false)
                  }}
                >
                  {localizedWaypointLabel(wp, lang)}
                </button>
              </li>
            ))}
          </ul>

          <div className="sim-row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={gpsMode}
              onClick={() => {
                if (progress >= 1) {
                  setProgress(0)
                  setPlaying(true)
                  return
                }
                setPlaying((v) => !v)
              }}
            >
              {gpsMode
                ? t.follow.simPausedGps
                : playing
                  ? t.follow.pause
                  : progress >= 1
                    ? t.follow.restart
                    : t.follow.simulate}
            </button>
            <button
              type="button"
              className={`btn ${simSpeed === 'fast' ? 'btn-primary' : 'btn-ghost'}`}
              disabled={gpsMode}
              aria-pressed={simSpeed === 'fast'}
              onClick={() =>
                setSimSpeed((s) => (s === 'slow' ? 'fast' : 'slow'))
              }
            >
              {simSpeed === 'slow' ? t.follow.faster : t.follow.slower}
            </button>
            <button
              type="button"
              className={`btn ${followMe ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFollowMe((v) => !v)}
            >
              {followMe ? t.follow.followMeOn : t.follow.followMeOff}
            </button>
            <button
              type="button"
              className={`btn ${gpsMode ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => {
                setPlaying(false)
                setGpsMode((v) => !v)
              }}
            >
              {gpsMode ? t.follow.useSim : t.follow.tryGps}
            </button>
            {progress > 0 && !gpsMode ? (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setProgress(0)
                  setPlaying(false)
                }}
              >
                {t.follow.reset}
              </button>
            ) : null}
            <div
              className="progress-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
              aria-label="Route progress"
            >
              <span style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
          <p className="follow-hint">
            {t.follow.covered(
              formatKm(stats.doneKm),
              formatKm(stats.totalKm),
            )}
          </p>
        </section>
      </div>
    </AppChrome>
  )
}
