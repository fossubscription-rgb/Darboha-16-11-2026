type BrandLogoVariant = 'light' | 'dark'

type BrandLogoProps = {
  variant?: BrandLogoVariant
  className?: string
  alt?: string
  width?: number
  height?: number
  /** When true, keep PNG as `<img>` fallback after SVG `<source>`. */
  pngFallback?: boolean
}

/** Official Darboha mark — SVG primary, optional PNG fallback. */
export function BrandLogo({
  variant = 'dark',
  className,
  alt = '',
  width,
  height,
  pngFallback = true,
}: BrandLogoProps) {
  const svgSrc = `/branding/darboha-logo-${variant}.svg`
  const pngSrc = `/branding/darboha-logo-${variant}.png`

  if (!pngFallback) {
    return (
      <img
        className={className}
        src={svgSrc}
        alt={alt}
        width={width}
        height={height}
        decoding="async"
      />
    )
  }

  return (
    <picture>
      <source srcSet={svgSrc} type="image/svg+xml" />
      <img
        className={className}
        src={pngSrc}
        alt={alt}
        width={width}
        height={height}
        decoding="async"
      />
    </picture>
  )
}
