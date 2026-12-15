import { useEffect, useId, useRef } from 'react'
import { useLocale } from '../i18n/LocaleContext'
import type { HomeFilters, TripType } from '../lib/homeRanking'

const DIFFICULTY_KEYS = ['easy', 'moderate', 'hard', 'expert'] as const
const TRIP_KEYS: TripType[] = ['hike', 'wadi', 'coast']

type Props = {
  difficulty: string
  season: HomeFilters['season']
  tripType: HomeFilters['tripType']
  open: boolean
  onOpenChange: (open: boolean) => void
  onDifficulty: (value: string) => void
  onSeason: (value: HomeFilters['season']) => void
  onTripType: (value: HomeFilters['tripType']) => void
  /** Optional anchor class for layout (list toolbar vs explore). */
  className?: string
}

export function activeFilterCount(
  difficulty: string,
  season: HomeFilters['season'],
  tripType: HomeFilters['tripType'],
): number {
  let n = 0
  if (difficulty !== 'all') n += 1
  if (season !== 'all') n += 1
  if (tripType !== 'all') n += 1
  return n
}

export function TrailFilters({
  difficulty,
  season,
  tripType,
  open,
  onOpenChange,
  onDifficulty,
  onSeason,
  onTripType,
  className = '',
}: Props) {
  const { t } = useLocale()
  const panelId = useId()
  const panelRef = useRef<HTMLDivElement | null>(null)
  const active = activeFilterCount(difficulty, season, tripType)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false)
    }
    const onPointer = (e: MouseEvent | TouchEvent) => {
      const el = panelRef.current
      const target = e.target as Node | null
      if (!el || !target) return
      if (el.contains(target)) return
      const btn = (e.target as HTMLElement | null)?.closest?.(
        '[data-filter-toggle]',
      )
      if (btn) return
      onOpenChange(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onPointer)
    window.addEventListener('touchstart', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onPointer)
      window.removeEventListener('touchstart', onPointer)
    }
  }, [open, onOpenChange])

  const chip = (isActive: boolean, label: string, onClick: () => void) => (
    <button
      type="button"
      className={`chip${isActive ? ' is-active' : ''}`}
      aria-pressed={isActive}
      onClick={onClick}
    >
      {label}
    </button>
  )

  return (
    <div className={`trail-filter-anchor${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        className={`filter-toggle${open ? ' is-open' : ''}${active ? ' has-active' : ''}`}
        data-filter-toggle
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => onOpenChange(!open)}
      >
        <span className="filter-toggle-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M4 6h16M7 12h10M10 18h4"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span className="filter-toggle-label">{t.home.filterToggle}</span>
        {active > 0 ? (
          <span className="filter-toggle-badge" aria-hidden="true">
            {active}
          </span>
        ) : null}
        <span className="visually-hidden">
          {active
            ? t.home.filterActiveCount(active)
            : t.home.filterToggleHidden}
        </span>
      </button>

      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          className="filter-panel"
          role="dialog"
          aria-label={t.home.categories}
        >
          <div className="filter-panel-head">
            <h2>{t.home.categories}</h2>
            <p>{t.home.categoriesHint}</p>
          </div>
          <div className="chip-groups">
            <div className="chip-row" aria-label={t.catalog.filterDifficulty}>
              {chip(difficulty === 'all', t.catalog.filterAll, () =>
                onDifficulty('all'),
              )}
              {DIFFICULTY_KEYS.map((key) =>
                chip(difficulty === key, t.difficulty[key], () =>
                  onDifficulty(key),
                ),
              )}
            </div>
            <div className="chip-row" aria-label={t.catalog.filterSeason}>
              {chip(season === 'all', t.home.seasonAll, () => onSeason('all'))}
              {chip(season === 'now', t.home.seasonNow, () => onSeason('now'))}
              {chip(season === 'cool', t.home.seasonCool, () =>
                onSeason('cool'),
              )}
            </div>
            <div className="chip-row" aria-label={t.home.tripTypeLabel}>
              {chip(tripType === 'all', t.catalog.filterAll, () =>
                onTripType('all'),
              )}
              {TRIP_KEYS.map((key) =>
                chip(tripType === key, t.tripType[key], () => onTripType(key)),
              )}
            </div>
          </div>
          {active > 0 ? (
            <button
              type="button"
              className="filter-clear"
              onClick={() => {
                onDifficulty('all')
                onSeason('all')
                onTripType('all')
              }}
            >
              {t.home.filterClear}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
