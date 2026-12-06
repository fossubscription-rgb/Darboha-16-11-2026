import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import { TrailFollowMap } from '../components/TrailFollowMap'
import { getTrailBySlug, type LatLng } from '../data/trails'

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function positionAlongPath(path: LatLng[], t: number): LatLng {
  if (path.length === 0) return { lat: 0, lng: 0 }
  if (path.length === 1) return path[0]
  const clamped = Math.min(1, Math.max(0, t))
  const segCount = path.length - 1
  const scaled = clamped * segCount
  const i = Math.min(segCount - 1, Math.floor(scaled))
  const local = scaled - i
  const a = path[i]
  const b = path[i + 1]
  return {
    lat: lerp(a.lat, b.lat, local),
    lng: lerp(a.lng, b.lng, local),
  }
}

export function FollowTrailPage() {
  const { slug = '' } = useParams()
  const trail = getTrailBySlug(slug)

  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [waypointIndex, setWaypointIndex] = useState(0)

  useEffect(() => {
    setProgress(0)
    setPlaying(false)
    setWaypointIndex(0)
  }, [slug])

  useEffect(() => {
    if (!playing || !trail) return
    const id = window.setInterval(() => {
      setProgress((p) => {
        const next = Math.min(1, p + 0.008)
        if (next >= 1) setPlaying(false)
        return next
      })
    }, 120)
    return () => window.clearInterval(id)
  }, [playing, trail])

  const position = useMemo(
    () => (trail ? positionAlongPath(trail.path, progress) : { lat: 0, lng: 0 }),
    [trail, progress],
  )

  const activeWaypoint = trail?.waypoints[waypointIndex] ?? null

  if (!trail) {
    return (
      <AppChrome meta="Missing trail">
        <div className="page not-found">
          <h1>Trail not found</h1>
          <p>This prototype only ships the stub routes on the home list.</p>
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
              {trail.region} · {trail.lengthKm} km · simulated GPS
            </p>
          </div>
          <Link className="btn btn-ghost" to="/">
            All trails
          </Link>
        </div>

        <TrailFollowMap
          trail={trail}
          position={position}
          activeWaypoint={activeWaypoint}
          progress={progress}
        />

        <section className="follow-panel" aria-label="Follow controls">
          <h2>{activeWaypoint?.label ?? 'On route'}</h2>
          <p>
            {activeWaypoint?.note ??
              'Simulate walking the turquoise line. Real GPS + offline packs come later.'}
          </p>

          <ul className="waypoint-list">
            {trail.waypoints.map((wp, i) => (
              <li key={wp.id}>
                <button
                  type="button"
                  aria-current={i === waypointIndex ? 'true' : undefined}
                  onClick={() => {
                    setPlaying(false)
                    setWaypointIndex(i)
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
              onClick={() => {
                if (progress >= 1) {
                  setProgress(0)
                  setPlaying(true)
                  return
                }
                setPlaying((v) => !v)
              }}
            >
              {playing ? 'Pause walk' : progress >= 1 ? 'Restart walk' : 'Simulate walk'}
            </button>
            {progress >= 1 ? (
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
        </section>
      </div>
    </AppChrome>
  )
}
