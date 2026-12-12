import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import {
  getStubTrailBySlug,
  localizedTrailBlurb,
  localizedTrailName,
  localizedTrailRegion,
  type FollowTrail,
} from '../data/trails'
import { pathLengthKm } from '../lib/geo'
import { fetchLiveFollowTrailBySlug } from '../lib/publishedPlaces'
import { useLocale } from '../i18n/LocaleContext'

export function TrailDetailPage() {
  const { slug = '' } = useParams()
  const { t, lang } = useLocale()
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
      <AppChrome meta={t.metaLoading}>
        <div className="page">
          <p className="muted">{t.detail.loading}</p>
        </div>
      </AppChrome>
    )
  }

  if (!trail) {
    return (
      <AppChrome meta={t.metaMissing}>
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

  return (
    <AppChrome
      meta={
        trail.source === 'live' ? t.catalog.published : t.catalog.stub
      }
    >
      <div className="page detail-page">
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
          <section className="detail-section">
            <h2>{t.detail.nearby}</h2>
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
          </section>
        ) : null}

        <p className="detail-note">
          {trail.pathKind === 'detailed' ? t.detail.noteDetailed : t.detail.note}
        </p>

        <div className="btn-row">
          <Link className="btn btn-primary" to={`/follow/${trail.slug}`}>
            {t.detail.follow}
          </Link>
          <Link className="btn btn-ghost" to="/">
            {t.detail.all}
          </Link>
        </div>
      </div>
    </AppChrome>
  )
}
