import type { LatLng } from './trails'
import ironmanOmanMuscat from './paths/experience-oman-ironman-oman-muscat.json'

type PathAsset = {
  slug: string
  placeId?: string
  points: LatLng[]
  lengthKmApprox?: number
  pointCount?: number
  sources?: unknown
  disclaimer?: string
}

const BY_SLUG: Record<string, PathAsset> = {
  [ironmanOmanMuscat.slug]: ironmanOmanMuscat as PathAsset,
}

/** Prototype path packs keyed by place slug (fallback when DB column empty). */
export function getPathAssetBySlug(slug: string): PathAsset | undefined {
  const key = slug.trim()
  if (!key) return undefined
  return BY_SLUG[key]
}

export function normalizeFollowPoints(raw: unknown): LatLng[] | null {
  if (!Array.isArray(raw) || raw.length < 2) return null
  const out: LatLng[] = []
  for (const row of raw) {
    if (!row || typeof row !== 'object') continue
    const lat = (row as { lat?: unknown }).lat
    const lng = (row as { lng?: unknown }).lng
    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng)
    ) {
      continue
    }
    out.push({ lat, lng })
  }
  return out.length >= 2 ? out : null
}
