import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import { TrailFollowMap } from '../components/TrailFollowMap'
import { getStubTrailBySlug, type FollowTrail, type LatLng } from '../data/trails'
import {
  bearingDegrees,
  compassLabel,
  formatKm,
  haversineKm,
  pathLengthKm,
  pathPrefix,
  positionAlongPath,
} from '../lib/geo'
import { fetchLiveFollowTrailBySlug } from '../lib/publishedPlaces'

export function FollowTrailPage() {
  const { slug = '' } = useParams()
  const [trail, setTrail] = useState<FollowTrail | null | undefined>(undefined)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [waypointIndex, setWaypointIndex] = useState(0)
  const [followMe, setFollowMe] = useState(true)
  const [gpsMode, setGpsMode] = useState(false)
  const [gpsPos, setGpsPos] = useState<LatLng | null>(null)
  const [gpsError, setGpsError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setTrail(undefined)
    setLoadError(null)
    setProgress(0)
    setPlaying(false)
    setWaypointIndex(0)
    setGpsMode(false)
    setGpsPos(null)
    setGpsError(null)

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
        setLoadError(err instanceof Error ? err.message : 'Failed to load')
        setTrail(null)
      })

    return () => {
      cancelled = true
    }
  }, [slug])

  useEffect(() => {
    if (!playing || !trail || gpsMode) return
    const id = window.setInterval(() => {
      setProgress((p) => {
        const next = Math.min(1, p + 0.008)
        if (next >= 1) setPlaying(false)
        return next
      })
    }, 120)
    return () => window.clearInterval(id)
  }, [playing, trail, gpsMode])

  useEffect(() => {
    if (!gpsMode || !trail) return
    if (!navigator.geolocation) {
      setGpsError('Geolocation not available in this browser.')
      setGpsMode(false)
      return
    }
    setGpsError(null)
    const watch = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsPos({ lat: pos.coords.latitude, lng: pos.coords.longitude })
      },
      (err) => {
        setGpsError(err.message || 'GPS permission denied')
        setGpsMode(false)
      },
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 12000 },
    )
    return () => navigator.geolocation.clearWatch(watch)
  }, [gpsMode, trail])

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
          Math.min(
            ...trail.path.map((p) => haversineKm(gpsPos, p) * 1000),
          ),
        )
      : null

  if (trail === undefined) {
    return (
      <AppChrome meta="Loading">
        <div className="page">
          <p className="muted">Loading map…</p>
        </div>
      </AppChrome>
    )
  }

  if (!trail) {
    return (
      <AppChrome meta="Missing trail">
        <div className="page not-found">
          <h1>Trail not found</h1>
          <p>{loadError || 'No stub or published map trail for this slug.'}</p>
          <Link className="btn btn-primary" to="/">
            Back to trails
          </Link>
        </div>
      </AppChrome>
    )
  }

  return (
    <AppChrome meta="Map follow mode">
      <div className="follow-layout">
        <div className="follow-toolbar">
          <div>
            <h1>{trail.name}</h1>
            <p className="sub">
              {trail.region} · {trail.lengthLabel} ·{' '}
              {gpsMode ? 'device GPS' : 'simulated walk'}
              {trail.source === 'live' ? ' · published' : ' · stub'}
            </p>
          </div>
          <div className="toolbar-actions">
            <Link className="btn btn-ghost" to={`/trail/${trail.slug}`}>
              Details
            </Link>
            <Link className="btn btn-ghost" to="/">
              All
            </Link>
          </div>
        </div>

        <TrailFollowMap
          trail={trail}
          position={position}
          activeWaypoint={activeWaypoint}
          progress={gpsMode ? Math.min(0.99, progress) : progress}
          remainingLabel={stats.remainingLabel}
          bearingLabel={stats.bearingLabel}
          followMe={followMe}
          modeLabel={gpsMode ? 'GPS' : 'Sim'}
        />

        <section className="follow-panel" aria-label="Follow controls">
          <h2>{activeWaypoint?.label ?? 'On route'}</h2>
          <p>
            {activeWaypoint?.note ??
              'Walk the route on the map. Turquoise = covered; sky = remaining.'}
          </p>

          {gpsError ? <p className="follow-warn">{gpsError}</p> : null}
          {offRouteM != null ? (
            <p className="follow-hint">
              Nearest path point ≈ {offRouteM} m away
              {offRouteM > 250 ? ' (you may be off the prototype line)' : ''}.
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
                  {wp.label}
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
                ? 'Sim paused (GPS on)'
                : playing
                  ? 'Pause walk'
                  : progress >= 1
                    ? 'Restart walk'
                    : 'Simulate walk'}
            </button>
            <button
              type="button"
              className={`btn ${followMe ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFollowMe((v) => !v)}
            >
              {followMe ? 'Follow me on' : 'Follow me off'}
            </button>
            <button
              type="button"
              className={`btn ${gpsMode ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => {
                setPlaying(false)
                setGpsMode((v) => !v)
              }}
            >
              {gpsMode ? 'Use simulate' : 'Try device GPS'}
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
                Reset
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
            Covered {formatKm(stats.doneKm)} of ~{formatKm(stats.totalKm)}. Offline
            trail packs come later.
          </p>
        </section>
      </div>
    </AppChrome>
  )
}
