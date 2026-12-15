import type { LatLng, TrailAmenity } from '../data/trails'
import { haversineKm } from './geo'
import {
  normalizeAmenityKind,
  type JourneyStopKind,
} from './journeyStops'

/**
 * Free OSM POIs along the approach corridor via public Overpass mirrors.
 * No Google billing. Abortable + short in-memory cache. Graceful empty on failure.
 *
 * Note: overpass-api.de bans some cloud egress IPs — prefer mirrors first.
 */
const OVERPASS_ENDPOINTS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.osm.ch/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
]

const CACHE_TTL_MS = 12 * 60 * 1000
const MAX_PER_KIND = 3
const MAX_TOTAL = 12

type CacheEntry = { at: number; amenities: TrailAmenity[] }

const memoryCache = new Map<string, CacheEntry>()

const OSM_KIND_MAP: Array<{ re: RegExp; kind: JourneyStopKind }> = [
  { re: /^(hospital|clinic|doctors|dentist|pharmacy)$/i, kind: 'clinic' },
  { re: /^(cafe|coffee_shop|bakery)$/i, kind: 'cafe' },
  { re: /^(restaurant|fast_food|food_court)$/i, kind: 'restaurant' },
  {
    re: /^(supermarket|convenience|mall|department_store|general|greengrocer)$/i,
    kind: 'store',
  },
]

function osmTagToKind(tags: Record<string, string>): JourneyStopKind | null {
  const amenity = tags.amenity || ''
  const shop = tags.shop || ''
  for (const { re, kind } of OSM_KIND_MAP) {
    if (re.test(amenity) || re.test(shop)) return kind
  }
  return (
    normalizeAmenityKind(amenity) ||
    normalizeAmenityKind(shop) ||
    normalizeAmenityKind(tags.name || '')
  )
}

function cacheKey(home: LatLng, trailhead: LatLng): string {
  const r = (n: number) => n.toFixed(3)
  return `${r(home.lat)},${r(home.lng)}→${r(trailhead.lat)},${r(trailhead.lng)}`
}

function midpoint(a: LatLng, b: LatLng): LatLng {
  return { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 }
}

/** Distance from point P to segment AB (km), approx. */
function distToSegmentKm(p: LatLng, a: LatLng, b: LatLng): number {
  const ab = haversineKm(a, b)
  if (ab < 0.05) return haversineKm(p, a)
  // Project in lon/lat degrees (good enough at city scale)
  const ax = a.lng
  const ay = a.lat
  const bx = b.lng
  const by = b.lat
  const px = p.lng
  const py = p.lat
  const dx = bx - ax
  const dy = by - ay
  const t = Math.max(
    0,
    Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)),
  )
  return haversineKm(p, { lat: ay + t * dy, lng: ax + t * dx })
}

function buildQuery(center: LatLng, radiusM: number): string {
  const { lat, lng } = center
  const r = Math.round(radiusM)
  return `[out:json][timeout:20];
(
  node["amenity"="cafe"](around:${r},${lat},${lng});
  node["amenity"="restaurant"](around:${r},${lat},${lng});
  node["amenity"="fast_food"](around:${r},${lat},${lng});
  node["amenity"="pharmacy"](around:${r},${lat},${lng});
  node["amenity"="hospital"](around:${r},${lat},${lng});
  node["amenity"="clinic"](around:${r},${lat},${lng});
  node["amenity"="doctors"](around:${r},${lat},${lng});
  node["shop"="supermarket"](around:${r},${lat},${lng});
  node["shop"="convenience"](around:${r},${lat},${lng});
  node["shop"="mall"](around:${r},${lat},${lng});
);
out body 64;`
}

type OverpassElement = {
  type?: string
  id?: number
  lat?: number
  lon?: number
  center?: { lat?: number; lon?: number }
  tags?: Record<string, string>
}

function parseElements(
  elements: OverpassElement[],
  home: LatLng,
  trailhead: LatLng,
): TrailAmenity[] {
  const corridorKm = Math.max(haversineKm(home, trailhead), 0.4)
  const maxOff = Math.min(2.8, Math.max(0.9, corridorKm * 0.55))
  const byKind: Record<JourneyStopKind, TrailAmenity[]> = {
    clinic: [],
    cafe: [],
    restaurant: [],
    store: [],
  }

  for (const el of elements) {
    const tags = el.tags || {}
    const kind = osmTagToKind(tags)
    if (!kind) continue
    const lat = el.lat ?? el.center?.lat
    const lng = el.lon ?? el.center?.lon
    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng)
    ) {
      continue
    }
    const pt = { lat, lng }
    if (distToSegmentKm(pt, home, trailhead) > maxOff) continue
    const name =
      tags['name:en'] ||
      tags.name ||
      tags['name:ar'] ||
      tags.brand ||
      ''
    // Skip unnamed POIs — prefer real storefront labels on the phone list
    if (!String(name).trim()) continue
    const nameAr = tags['name:ar'] || tags.name || name
    const osmId = `${el.type || 'node'}/${el.id ?? `${lat},${lng}`}`
    const amenity: TrailAmenity = {
      id: `osm-${osmId}`,
      lat,
      lng,
      name: String(name).trim(),
      nameAr: String(nameAr).trim(),
      kind,
      mapsUrl: `https://www.openstreetmap.org/${osmId}`,
    }
    byKind[kind].push(amenity)
  }

  // Prefer closer to the corridor midpoint for variety
  const mid = midpoint(home, trailhead)
  const pick = (list: TrailAmenity[]) =>
    [...list]
      .sort((a, b) => haversineKm(mid, a) - haversineKm(mid, b))
      .slice(0, MAX_PER_KIND)

  const out = [
    ...pick(byKind.clinic),
    ...pick(byKind.cafe),
    ...pick(byKind.restaurant),
    ...pick(byKind.store),
  ]
  return out.slice(0, MAX_TOTAL)
}

async function postOverpass(
  endpoint: string,
  query: string,
  signal?: AbortSignal,
): Promise<OverpassElement[] | null> {
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      },
      body: `data=${encodeURIComponent(query)}`,
      signal,
    })
    if (!res.ok) return null
    const data = (await res.json()) as {
      elements?: OverpassElement[]
      error?: string
    }
    if (data.error || !Array.isArray(data.elements)) return null
    return data.elements
  } catch {
    return null
  }
}

/**
 * Fetch real clinic/café/restaurant/store POIs near home → trailhead.
 * Returns [] on abort, ban, or empty — callers keep published/prototype fallbacks.
 */
export async function fetchCorridorAmenities(
  home: LatLng,
  trailhead: LatLng,
  signal?: AbortSignal,
): Promise<TrailAmenity[]> {
  const key = cacheKey(home, trailhead)
  const hit = memoryCache.get(key)
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return hit.amenities
  }

  const spanKm = Math.max(haversineKm(home, trailhead), 0.8)
  // Short corridors (e.g. Muscat IRONMAN) still need a city-block radius
  const radiusM = Math.min(
    10000,
    Math.max(3500, Math.round(spanKm * 1000 * 0.9 + 2500)),
  )
  const center = midpoint(home, trailhead)
  const query = buildQuery(center, radiusM)

  for (const endpoint of OVERPASS_ENDPOINTS) {
    if (signal?.aborted) return []
    const elements = await postOverpass(endpoint, query, signal)
    if (!elements || elements.length === 0) continue
    const amenities = parseElements(elements, home, trailhead)
    if (amenities.length === 0) continue
    memoryCache.set(key, { at: Date.now(), amenities })
    return amenities
  }

  // Soft miss — do not cache empty forever; retry next mount
  return []
}
