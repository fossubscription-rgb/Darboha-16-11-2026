import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLocale } from '../i18n/LocaleContext'

type Props = {
  slug: string
  saved: boolean
  onToggleSave: () => void
}

/**
 * Sticky trail footer: Save · Trail · ⋯ more
 * Replaces the main app tabs while on a place page.
 */
export function TrailActionBar({ slug, saved, onToggleSave }: Props) {
  const { t } = useLocale()
  const [moreOpen, setMoreOpen] = useState(false)
  const menuId = useId()
  const wrapRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!moreOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false)
    }
    const onPointer = (e: MouseEvent | TouchEvent) => {
      const el = wrapRef.current
      if (!el || !(e.target instanceof Node) || el.contains(e.target)) return
      setMoreOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onPointer)
    window.addEventListener('touchstart', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onPointer)
      window.removeEventListener('touchstart', onPointer)
    }
  }, [moreOpen])

  return (
    <div className="trail-action-wrap" ref={wrapRef}>
      {moreOpen ? (
        <div
          id={menuId}
          className="trail-more-menu"
          role="menu"
          aria-label={t.journey.more}
        >
          <Link
            role="menuitem"
            className="trail-more-item"
            to={`/follow/${slug}?leg=there`}
            onClick={() => setMoreOpen(false)}
          >
            {t.journey.guideThere}
          </Link>
          <Link
            role="menuitem"
            className="trail-more-item"
            to={`/follow/${slug}?leg=back`}
            onClick={() => setMoreOpen(false)}
          >
            {t.journey.guideBack}
          </Link>
          <a
            role="menuitem"
            className="trail-more-item"
            href={`#trail-details`}
            onClick={() => setMoreOpen(false)}
          >
            {t.journey.moreTrailDetails}
          </a>
          <Link
            role="menuitem"
            className="trail-more-item"
            to="/"
            onClick={() => setMoreOpen(false)}
          >
            {t.detail.all}
          </Link>
          <button
            type="button"
            role="menuitem"
            className="trail-more-item"
            onClick={() => {
              setMoreOpen(false)
              // Prototype stub — share sheet later
            }}
          >
            {t.journey.moreShare}
          </button>
        </div>
      ) : null}

      <nav className="trail-action-bar" aria-label={t.journey.actionBar}>
        <button
          type="button"
          className={`trail-action${saved ? ' is-active' : ''}`}
          aria-pressed={saved}
          onClick={onToggleSave}
        >
          <span
            className={`trail-action-icon trail-action-icon--save${saved ? ' is-on' : ''}`}
            aria-hidden
          />
          <span className="trail-action-label">
            {saved ? t.journey.saved : t.journey.save}
          </span>
        </button>

        <Link
          className="trail-action trail-action--primary"
          to={`/follow/${slug}`}
        >
          <span className="trail-action-icon trail-action-icon--trail" aria-hidden />
          <span className="trail-action-label">{t.journey.tabTrail}</span>
        </Link>

        <button
          type="button"
          className={`trail-action${moreOpen ? ' is-active' : ''}`}
          aria-expanded={moreOpen}
          aria-controls={menuId}
          aria-haspopup="menu"
          onClick={() => setMoreOpen((v) => !v)}
        >
          <span className="trail-action-icon trail-action-icon--more" aria-hidden />
          <span className="trail-action-label">{t.journey.more}</span>
        </button>
      </nav>
    </div>
  )
}
