import { Link } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import { STUB_TRAILS } from '../data/trails'

export function HomePage() {
  return (
    <AppChrome meta="Choose a trail">
      <div className="page">
        <div className="page-hero">
          <h1>Follow the path yourself</h1>
          <p>
            Prototype for Darboha’s self-guided companion — open a stub trail and
            walk the map without a tour guide. Live places will replace these samples
            later. Bilingual EN/AR comes next.
          </p>
        </div>

        <ul className="trail-list">
          {STUB_TRAILS.map((trail) => (
            <li key={trail.id}>
              <article className="trail-card">
                <p className="trail-region">{trail.region}</p>
                <h2>{trail.name}</h2>
                <p className="trail-blurb">{trail.blurb}</p>
                <ul className="trail-meta">
                  <li>{trail.difficulty}</li>
                  <li>{trail.lengthKm} km</li>
                  <li>~{trail.estHours} h</li>
                  <li>{trail.season}</li>
                </ul>
                <div className="btn-row">
                  <Link className="btn btn-primary" to={`/follow/${trail.slug}`}>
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
