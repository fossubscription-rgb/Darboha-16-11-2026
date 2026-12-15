import type { FollowTrail, LatLng, TripType } from '../data/trails'
import { fuzzyIncludes, fuzzyScore } from './fuzzySearch'
import { haversineKm } from './geo'

export type { TripType }

export type FeaturedMode = 'nearby' | 'seasonal'

export type RankedTrail = FollowTrail & {
  distanceKm?: number
}

const COAST_RE =
  /\b(coast|sea|beach|shore|qurum|muscat|marina|harbour|harbor|ironman|swim)\b|ساحل|بحر|شاطئ|قورم|مسقط/i
const WADI_RE = /\b(wadi|وادي)\b/i

/** Infer trip type from name/region until places have a dedicated field. */
export function inferTripType(trail: FollowTrail): TripType {
  const blob = `${trail.name} ${trail.nameAr} ${trail.region} ${trail.regionAr} ${trail.slug}`
  if (WADI_RE.test(blob)) return 'wadi'
  if (COAST_RE.test(blob)) return 'coast'
  return 'hike'
}

export function withTripType(trail: FollowTrail): FollowTrail {
  if (trail.tripType) return trail
  return { ...trail, tripType: inferTripType(trail) }
}

export function trailStart(trail: FollowTrail): LatLng | null {
  const wp = trail.waypoints.find((w) => w.kind === 'start') || trail.waypoints[0]
  if (wp) return { lat: wp.lat, lng: wp.lng }
  if (trail.path[0]) return trail.path[0]
  return null
}

/** Oman-friendly “good temp” months (cooler hiking window). */
export function isGoodTempMonth(month = new Date().getMonth() + 1): boolean {
  return month >= 10 || month <= 4
}

export function isInSeason(
  trail: FollowTrail,
  month = new Date().getMonth() + 1,
): boolean {
  if (!trail.seasonMonths?.length) return true
  return trail.seasonMonths.includes(month)
}

export function rankFeatured(
  trails: FollowTrail[],
  user: LatLng | null,
  limit = 6,
): { mode: FeaturedMode; trails: RankedTrail[] } {
  const tagged = trails.map(withTripType)

  if (user) {
    const ranked = tagged
      .map((trail) => {
        const start = trailStart(trail)
        const distanceKm = start ? haversineKm(user, start) : Number.POSITIVE_INFINITY
        return { ...trail, distanceKm }
      })
      .sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9))
    return { mode: 'nearby', trails: ranked.slice(0, limit) }
  }

  const month = new Date().getMonth() + 1
  const seasonal = tagged
    .map((trail) => {
      const inSeason = isInSeason(trail, month)
      const goodTemp = isGoodTempMonth(month) ? inSeason : inSeason
      const score =
        (goodTemp ? 0 : 2) +
        (inSeason ? 0 : 4) +
        (trail.source === 'live' ? 0 : 1)
      return { trail, score }
    })
    .sort((a, b) => a.score - b.score)
    .map(({ trail }) => trail)

  // Prefer in-season / good-temp; fall back to all if empty.
  const preferred = seasonal.filter((t) => isInSeason(t, month))
  const pool = preferred.length ? preferred : seasonal
  return { mode: 'seasonal', trails: pool.slice(0, limit) }
}

export type HomeFilters = {
  difficulty: string // 'all' | easy|moderate|hard|expert
  season: 'all' | 'now' | 'cool'
  tripType: 'all' | TripType
  query: string
}

export function filterTrails(
  trails: FollowTrail[],
  filters: HomeFilters,
): FollowTrail[] {
  const q = filters.query.trim()
  const month = new Date().getMonth() + 1

  const matched = trails.map(withTripType).filter((trail) => {
    if (filters.difficulty !== 'all') {
      const key = trail.difficultyKey?.toLowerCase() || ''
      if (key !== filters.difficulty) return false
    }

    if (filters.tripType !== 'all') {
      if ((trail.tripType || inferTripType(trail)) !== filters.tripType) {
        return false
      }
    }

    if (filters.season === 'now') {
      if (!isInSeason(trail, month)) return false
    } else if (filters.season === 'cool') {
      // Cool-season trails: overlap Oct–Apr
      const cool = [10, 11, 12, 1, 2, 3, 4]
      if (trail.seasonMonths?.length) {
        if (!trail.seasonMonths.some((m) => cool.includes(m))) return false
      }
    }

    if (q) {
      const hay = [
        trail.name,
        trail.nameAr,
        trail.region,
        trail.regionAr,
        trail.blurb,
        trail.blurbAr,
        trail.difficulty,
        trail.difficultyKey,
        trail.tripType || '',
        trail.slug,
        trail.season,
        trail.seasonAr || '',
      ].join(' ')
      if (!fuzzyIncludes(hay, q)) return false
    }

    return true
  })

  if (!q) return matched

  return [...matched].sort(
    (a, b) =>
      fuzzyScore(
        [a.name, a.nameAr, a.region, a.slug, a.tripType || ''].join(' '),
        q,
      ) -
      fuzzyScore(
        [b.name, b.nameAr, b.region, b.slug, b.tripType || ''].join(' '),
        q,
      ),
  )
}

export function coverUrl(trail: FollowTrail): string | null {
  return trail.photos.find((p) => p.isCover)?.url || trail.photos[0]?.url || null
}

export function formatDistanceKm(km: number | undefined, lang: 'en' | 'ar'): string {
  if (km == null || !Number.isFinite(km)) return ''
  if (km < 1) {
    const m = Math.round(km * 1000)
    return lang === 'ar' ? `≈ ${m} م` : `≈ ${m} m`
  }
  const rounded = km < 10 ? km.toFixed(1) : Math.round(km).toString()
  return lang === 'ar' ? `≈ ${rounded} كم` : `≈ ${rounded} km`
}
