import { Link } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import { useTrailCatalog } from '../hooks/useTrailCatalog'

export function HomePage() {
  const { trails, liveCount, loading, liveError, supabaseConfigured } =
    useTrailCatalog()

  return (
    <AppChrome meta="Choose a trail">
      <div className="page">
        <div className="page-hero">
          <h1>Follow the path yourself</h1>
          <p>
            Self-guided companion prototype — open a trail, review the path, then
            follow on the map without a tour guide. Stubs always work; published
            places load when Supabase env is set.
          </p>
        </div>

        <div className="catalog-status" role="status">
          {loading ? (
            <p>Checking for published places…</p>
          ) : supabaseConfigured ? (
            <p>
              Live source on ·{' '}
              <strong>
                {liveCount} published
                {liveCount === 1 ? ' trail' : ' trails'}
              </strong>{' '}
              with map coords
              {liveError ? ` · ${liveError}` : ''}
            </p>
          ) : (
            <p>
              Live source off · showing stubs only. Add{' '}
              <code>VITE_SUPABASE_URL</code> + <code>VITE_SUPABASE_ANON_KEY</code>{' '}
              in <code>.env.local</code> to pull published places (anon, published
              rows only).
            </p>
          )}
        </div>

        <ul className="trail-list">
          {trails.map((trail) => (
            <li key={trail.id}>
              <article className="trail-card">
                <div className="trail-card-top">
                  <p className="trail-region">{trail.region}</p>
                  <span
                    className={`source-pill source-pill--${trail.source}`}
                  >
                    {trail.source === 'live' ? 'Published' : 'Stub'}
                  </span>
                </div>
                <h2>{trail.name}</h2>
                <p className="trail-blurb">{trail.blurb}</p>
                <ul className="trail-meta">
                  <li>{trail.difficulty}</li>
                  <li>{trail.lengthLabel}</li>
                  <li>{trail.durationLabel}</li>
                  <li>{trail.season}</li>
                </ul>
                <div className="btn-row">
                  <Link className="btn btn-primary" to={`/trail/${trail.slug}`}>
                    Open trail
                  </Link>
                  <Link className="btn btn-ghost" to={`/follow/${trail.slug}`}>
                    Follow on map
                  </Link>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </AppChrome>
  )
}
