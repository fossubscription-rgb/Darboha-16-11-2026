type TrailMapVisualProps = {
  /** Photo under the route overlay */
  src?: string
  /** `dark` for navy How section; `light` for marketing subpages */
  tone?: 'dark' | 'light'
  className?: string
  /** Extra class on the outer figure (section-specific framing) */
  frameClassName?: string
}

/**
 * Atmosphere photo + full-bleed trail map overlay.
 * No floating card — the route sits in the image plane so the visual
 * reads as one composition with the surrounding section.
 */
export function TrailMapVisual({
  src = '/images/coast.jpg',
  tone = 'dark',
  className = '',
  frameClassName = '',
}: TrailMapVisualProps) {
  return (
    <figure
      className={`trail-map ${tone === 'light' ? 'trail-map--light' : 'trail-map--dark'} ${frameClassName} ${className}`.trim()}
    >
      <div className="trail-map-plane">
        <img
          className="trail-map-photo"
          src={src}
          alt=""
          width={2000}
          height={1333}
          loading="lazy"
        />
        <svg
          className="trail-map-svg"
          viewBox="0 0 200 140"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {/* Soft topo / grid feel — reads as map without tiles */}
          <g className="trail-map-grid" stroke="currentColor" fill="none">
            <path d="M0 28 H200 M0 56 H200 M0 84 H200 M0 112 H200" />
            <path d="M40 0 V140 M80 0 V140 M120 0 V140 M160 0 V140" />
            <path
              d="M8 128 C36 110, 52 96, 70 78 S108 42, 138 30 S172 18, 196 14"
              strokeWidth="0.6"
              opacity="0.35"
            />
            <path
              d="M4 48 C28 52, 44 66, 62 74 S102 88, 128 96 S168 112, 196 118"
              strokeWidth="0.6"
              opacity="0.28"
            />
          </g>

          {/* Active trail */}
          <path
            className="trail-map-route"
            d="M22 112 C48 96, 58 70, 78 58 S120 40, 148 28 S178 18, 188 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Start / end pins */}
          <g className="trail-map-pins" fill="currentColor">
            <circle cx="22" cy="112" r="5.5" />
            <circle
              cx="22"
              cy="112"
              r="9"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.55"
            />
            <circle cx="188" cy="22" r="5.5" />
            <circle
              cx="188"
              cy="22"
              r="9"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              opacity="0.55"
            />
          </g>
        </svg>
      </div>
    </figure>
  )
}
