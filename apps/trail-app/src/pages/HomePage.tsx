import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppChrome } from '../components/AppChrome'
import {
  localizedTrailBlurb,
  localizedTrailName,
  localizedTrailRegion,
} from '../data/trails'
import { useTrailCatalog } from '../hooks/useTrailCatalog'
import { useLocale } from '../i18n/LocaleContext'

const DIFFICULTY_KEYS = ['easy', 'moderate', 'hard', 'expert'] as const

export function HomePage() {
  const { t, lang } = useLocale()
  const { trails, liveCount, loading, liveError, supabaseConfigured } =
    useTrailCatalog()
  const [difficulty, setDifficulty] = useState('all')
  const [seasonMonth, setSeasonMonth] = useState('all')

  const filtered = useMemo(() => {
    return trails.filter((trail) => {
      if (difficulty !== 'all') {
        const key = trail.difficultyKey?.toLowerCase() || ''
        if (key !== difficulty) return false
      }
      if (seasonMonth !== 'all') {
        const m = Number(seasonMonth)
        if (trail.seasonMonths?.length) {
          if (!trail.seasonMonths.includes(m)) return false
        }
      }
      return true
    })
  }, [trails, difficulty, seasonMonth])

  return (
    <AppChrome brandHero meta={t.metaCatalog}>
      <div className="page catalog-page">
        <div className="page-hero">
          <h1>{t.catalog.title}</h1>
          <p>{t.catalog.lede}</p>
        </div>

        <div className="catalog-status" role="status">
          {loading ? (
            <p>{t.catalog.loading}</p>
          ) : supabaseConfigured ? (
            <p>
              {t.catalog.liveOn} · <strong>{t.catalog.liveCount(liveCount)}</strong>
              {liveError ? ` · ${liveError}` : ''}
            </p>
          ) : (
            <p>{t.catalog.liveOff}</p>
          )}
        </div>

        <div className="trail-filters">
          <label>
            {t.catalog.filterDifficulty}
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="all">{t.catalog.filterAll}</option>
              {DIFFICULTY_KEYS.map((key) => (
                <option key={key} value={key}>
                  {t.difficulty[key] || key}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.catalog.filterSeason}
            <select
              value={seasonMonth}
              onChange={(e) => setSeasonMonth(e.target.value)}
            >
              <option value="all">{t.catalog.filterAll}</option>
              {t.months.map((label, i) => (
                <option key={label} value={String(i + 1)}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {filtered.length === 0 ? (
          <p className="trail-empty" role="status">
            {t.catalog.emptyFiltered}
          </p>
        ) : (
          <ul className="trail-list">
            {filtered.map((trail) => (
              <li key={trail.id}>
                <article className="trail-card">
                  <div className="trail-card-top">
                    <p className="trail-region">
                      {localizedTrailRegion(trail, lang)}
                    </p>
                    <span className={`source-pill source-pill--${trail.source}`}>
                      {trail.source === 'live'
                        ? t.catalog.published
                        : t.catalog.stub}
                    </span>
                  </div>
                  <h2>{localizedTrailName(trail, lang)}</h2>
                  <p className="trail-blurb">
                    {localizedTrailBlurb(trail, lang)}
                  </p>
                  <ul className="trail-meta">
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
                      {lang === 'ar' && trail.seasonAr
                        ? trail.seasonAr
                        : trail.season}
                    </li>
                  </ul>
                  <div className="btn-row">
                    <Link
                      className="btn btn-primary"
                      to={`/trail/${trail.slug}`}
                    >
                      {t.catalog.open}
                    </Link>
                    <Link className="btn btn-ghost" to={`/follow/${trail.slug}`}>
                      {t.catalog.follow}
                    </Link>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppChrome>
  )
}
