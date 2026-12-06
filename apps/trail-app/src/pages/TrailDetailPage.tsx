import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import { getStubTrailBySlug, type FollowTrail } from '../data/trails'
import { pathLengthKm } from '../lib/geo'
import { fetchLiveFollowTrailBySlug } from '../lib/publishedPlaces'

export function TrailDetailPage() {
  const { slug = '' } = useParams()
  const [trail, setTrail] = useState<FollowTrail | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setTrail(undefined)
    setError(null)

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

  if (trail === undefined) {
    return (
      <AppChrome meta="Loading">
        <div className="page">
          <p className="muted">Loading trail…</p>
        </div>
      </AppChrome>
    )
  }

  if (!trail) {
    return (
      <AppChrome meta="Missing trail">
        <div className="page not-found">
          <h1>Trail not found</h1>
          <p>
            {error ||
              'No stub or published place matched this slug (published rows need start + end map coords).'}
          </p>
          <Link className="btn btn-primary" to="/">
            Back to trails
          </Link>
        </div>
      </AppChrome>
    )
  }

  const cover =
    trail.photos.find((p) => p.isCover)?.url || trail.photos[0]?.url || null
  const measured = pathLengthKm(trail.path)
  const pathKm = measured > 0.05 ? measured : trail.lengthKm

  return (
    <AppChrome meta={trail.source === 'live' ? 'Published place' : 'Stub trail'}>
      <div className="page detail-page">
        {cover ? (
          <figure className="detail-cover">
            <img src={cover} alt="" />
          </figure>
        ) : (
          <div className="detail-cover detail-cover--empty" aria-hidden="true" />
        )}

        <div className="detail-head">
          <p className="trail-region">{trail.region}</p>
          <span className={`source-pill source-pill--${trail.source}`}>
            {trail.source === 'live' ? 'Published' : 'Stub'}
          </span>
        </div>
        <h1>{trail.name}</h1>
        <p className="trail-blurb detail-blurb">{trail.blurb}</p>

        <ul className="trail-meta detail-meta">
          <li>{trail.difficulty}</li>
          <li>{trail.lengthLabel}</li>
          <li>{trail.durationLabel}</li>
          <li>{trail.season}</li>
          <li>Map path ~{pathKm.toFixed(1)} km</li>
        </ul>

        <dl className="detail-ends">
          <div>
            <dt>Start</dt>
            <dd>{trail.startLabel || trail.waypoints[0]?.label || '—'}</dd>
          </div>
          <div>
            <dt>End</dt>
            <dd>
              {trail.endLabel ||
                trail.waypoints[trail.waypoints.length - 1]?.label ||
                '—'}
            </dd>
          </div>
        </dl>

        {trail.amenities.length > 0 ? (
          <section className="detail-section">
            <h2>Nearby on the map</h2>
            <ul className="amenity-list">
              {trail.amenities.map((a) => (
                <li key={a.id}>
                  <span className="amenity-kind">{a.kind}</span>
                  <span>{a.name}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <p className="detail-note">
          Prototype path uses start → amenity pins → end (not a surveyed GPX).
          Offline pack download comes later. This companion does not load safety
          admin fields.
        </p>

        <div className="btn-row">
          <Link className="btn btn-primary" to={`/follow/${trail.slug}`}>
            Follow on map
          </Link>
          <Link className="btn btn-ghost" to="/">
            All trails
          </Link>
        </div>
      </div>
    </AppChrome>
  )
}
