import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { localizedTrailName } from '../data/trails'
import { useLocale } from '../i18n/LocaleContext'
import {
  coverUrl,
  formatDistanceKm,
  inferTripType,
  type RankedTrail,
} from '../lib/homeRanking'

/** Mid of 5–8s range. */
const INTERVAL_MS = 6500

type Props = {
  trails: RankedTrail[]
  title: string
  hint: string
}

/**
 * Full-bleed Best now hero (~30dvh). Crossfades every ~6.5s and loops forever.
 */
export function FeaturedCarousel({ trails, title, hint }: Props) {
  const { t, lang } = useLocale()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchX = useRef<number | null>(null)

  const count = trails.length
  const safeIndex = count ? ((index % count) + count) % count : 0

  useEffect(() => {
    setIndex(0)
  }, [trails])

  useEffect(() => {
    if (count < 2 || paused) return
    const id = window.setInterval(() => {
      setIndex((i) => i + 1)
    }, INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [count, paused])

  if (!count) {
    return (
      <section className="best-now" aria-labelledby="featured-heading">
        <div className="best-now-empty">
          <p className="best-now-eyebrow" id="featured-heading">
            {title}
          </p>
          <p>{t.home.emptyFeatured}</p>
        </div>
      </section>
    )
  }

  const active = trails[safeIndex]
  const trip = active.tripType || inferTripType(active)
  const dist = formatDistanceKm(active.distanceKm, lang)

  return (
    <section
      className="best-now"
      aria-roledescription="carousel"
      aria-label={title}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null
        setPaused(true)
      }}
      onTouchEnd={(e) => {
        const start = touchX.current
        touchX.current = null
        setPaused(false)
        if (start == null) return
        const end = e.changedTouches[0]?.clientX
        if (end == null) return
        const delta = end - start
        if (Math.abs(delta) < 40) return
        setIndex((i) => i + (delta < 0 ? 1 : -1))
      }}
    >
      <div className="best-now-track" aria-live="polite">
        {trails.map((trail, i) => {
          const cover = coverUrl(trail)
          const isActive = i === safeIndex
          return (
            <Link
              key={trail.id}
              to={`/trail/${trail.slug}`}
              className={`best-now-slide${isActive ? ' is-active' : ''}`}
              tabIndex={isActive ? 0 : -1}
              aria-hidden={!isActive}
            >
              <div
                className={`best-now-media${cover ? '' : ' best-now-media--empty'}`}
              >
                {cover ? <img src={cover} alt="" draggable={false} /> : null}
                <div className="best-now-shade" />
              </div>
            </Link>
          )
        })}
      </div>

      <div className="best-now-overlay">
        <p className="best-now-eyebrow" id="featured-heading">
          {title}
          {dist ? ` · ${dist}` : ` · ${t.tripType[trip]}`}
        </p>
        <h2 className="best-now-title">
          <Link to={`/trail/${active.slug}`}>
            {localizedTrailName(active, lang)}
          </Link>
        </h2>
        <p className="visually-hidden">{hint}</p>
      </div>

      {count > 1 ? (
        <div className="best-now-dots" role="tablist" aria-label={title}>
          {trails.map((trail, i) => (
            <button
              key={trail.id}
              type="button"
              role="tab"
              aria-selected={i === safeIndex}
              className={`best-now-dot${i === safeIndex ? ' is-active' : ''}`}
              onClick={() => setIndex(i)}
            >
              <span className="visually-hidden">
                {localizedTrailName(trail, lang)}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </section>
  )
}
