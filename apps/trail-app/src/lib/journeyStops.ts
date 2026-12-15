import type { FollowTrail, LatLng, TrailAmenity } from '../data/trails'
import { haversineKm } from './geo'
import { trailStart } from './homeRanking'

/** Stop categories for the whole journey (there & back), not just the trail. */
export type JourneyStopKind = 'clinic' | 'restaurant' | 'cafe' | 'store'

export type JourneyStop = {
  id: string
  kind: JourneyStopKind
  name: string
  nameAr: string
  lat: number
  lng: number
  /** Fraction 0–1 along home → trailhead (or reverse). */
  along: number
  distanceFromHomeKm: number
  /** Synthesized for the prototype when live amenity data is thin. */
  prototype: boolean
  /** Where the pin came from when not a sample. */
  source?: 'place' | 'osm'
  mapsUrl?: string
}

export type JourneyLeg = 'there' | 'back' | 'trail'

/** Default “home” when GPS is off — Muscat / Qurum area for the prototype. */
export const DEFAULT_HOME: LatLng = { lat: 23.615, lng: 58.49 }

const KIND_ALIASES: Record<JourneyStopKind, RegExp> = {
  clinic:
    /\b(clinic|hospital|medical|pharmacy|doctor|dentist|health|صيدل|عياد|مستشفى|طبي|صحة)\b/i,
  restaurant:
    /\b(restaurant|dining|food|fast[_\s-]?food|مطعم|مأكول|طعام)\b/i,
  cafe: /\b(cafe|café|coffee|bakery|مقهى|قهوة|مخبز)\b/i,
  store:
    /\b(store|shop|market|mall|supermarket|convenience|grocery|متجر|سوق|مول|بقالة)\b/i,
}

/** Exact OSM / admin kind tags → journey category. */
const KIND_EXACT: Record<string, JourneyStopKind> = {
  clinic: 'clinic',
  hospital: 'clinic',
  pharmacy: 'clinic',
  doctors: 'clinic',
  dentist: 'clinic',
  medical: 'clinic',
  cafe: 'cafe',
  café: 'cafe',
  coffee: 'cafe',
  bakery: 'cafe',
  restaurant: 'restaurant',
  fast_food: 'restaurant',
  food_court: 'restaurant',
  dining: 'restaurant',
  store: 'store',
  shop: 'store',
  supermarket: 'store',
  convenience: 'store',
  mall: 'store',
  market: 'store',
  department_store: 'store',
}

const PROTOTYPE_STOPS: Array<{
  kind: JourneyStopKind
  name: string
  nameAr: string
  along: number
}> = [
  {
    kind: 'clinic',
    name: 'Qurum Medical Clinic',
    nameAr: 'عيادة القرم الطبية',
    along: 0.22,
  },
  {
    kind: 'cafe',
    name: 'Shatti Roastery',
    nameAr: 'محمصة الشاطئ',
    along: 0.4,
  },
  {
    kind: 'restaurant',
    name: 'Coast Kitchen',
    nameAr: 'مطبخ الساحل',
    along: 0.58,
  },
  {
    kind: 'store',
    name: 'Muscat Goods Market',
    nameAr: 'سوق مسقط للبضائع',
    along: 0.78,
  },
]

const MAX_PER_KIND = 3
const MAX_TOTAL = 10

function lerpLatLng(a: LatLng, b: LatLng, t: number): LatLng {
  return {
    lat: a.lat + (b.lat - a.lat) * t,
    lng: a.lng + (b.lng - a.lng) * t,
  }
}

export function normalizeAmenityKind(kind: string): JourneyStopKind | null {
  const raw = kind.trim().toLowerCase()
  if (!raw) return null
  if (KIND_EXACT[raw]) return KIND_EXACT[raw]
  // strip punctuation for alias match
  const spaced = raw.replace(/[_-]+/g, ' ')
  for (const [key, re] of Object.entries(KIND_ALIASES) as [
    JourneyStopKind,
    RegExp,
  ][]) {
    if (re.test(spaced) || re.test(kind)) return key
  }
  return null
}

function alongFraction(home: LatLng, trailhead: LatLng, pt: LatLng): number {
  const total = Math.max(haversineKm(home, trailhead), 0.001)
  // Project onto home→trailhead for a stable 0–1, not just distance from home
  const ax = home.lng
  const ay = home.lat
  const bx = trailhead.lng
  const by = trailhead.lat
  const dx = bx - ax
  const dy = by - ay
  const denom = dx * dx + dy * dy
  if (denom <= 0) return Math.min(1, Math.max(0, haversineKm(home, pt) / total))
  const t = ((pt.lng - ax) * dx + (pt.lat - ay) * dy) / denom
  return Math.min(1, Math.max(0, t))
}

function fromAmenity(
  a: TrailAmenity,
  home: LatLng,
  trailhead: LatLng,
  source: 'place' | 'osm',
): JourneyStop | null {
  const kind =
    normalizeAmenityKind(a.kind) ||
    normalizeAmenityKind(a.name) ||
    normalizeAmenityKind(a.nameAr || '')
  if (!kind) return null
  return {
    id: a.id,
    kind,
    name: a.name,
    nameAr: a.nameAr || a.name,
    lat: a.lat,
    lng: a.lng,
    along: alongFraction(home, trailhead, a),
    distanceFromHomeKm: haversineKm(home, a),
    prototype: false,
    source,
    mapsUrl: a.mapsUrl,
  }
}

function nearDuplicate(a: JourneyStop, b: JourneyStop): boolean {
  if (a.kind !== b.kind) return false
  if (haversineKm(a, b) < 0.12) return true
  const na = a.name.trim().toLowerCase()
  const nb = b.name.trim().toLowerCase()
  return Boolean(na && nb && na === nb && haversineKm(a, b) < 0.6)
}

function capByKind(stops: JourneyStop[]): JourneyStop[] {
  const counts: Partial<Record<JourneyStopKind, number>> = {}
  const out: JourneyStop[] = []
  for (const s of stops) {
    const n = counts[s.kind] ?? 0
    if (n >= MAX_PER_KIND) continue
    counts[s.kind] = n + 1
    out.push(s)
    if (out.length >= MAX_TOTAL) break
  }
  return out
}

export type BuildJourneyStopsOptions = {
  /** Extra real POIs (e.g. Overpass along the corridor). */
  extraAmenities?: TrailAmenity[]
  /** When false, skip synthesized sample pins. Default true. */
  allowPrototype?: boolean
}

/** Build journey stops between home and the trailhead. */
export function buildJourneyStops(
  trail: FollowTrail,
  home: LatLng | null,
  options: BuildJourneyStopsOptions = {},
): JourneyStop[] {
  const origin = home ?? DEFAULT_HOME
  const trailhead = trailStart(trail)
  if (!trailhead) return []

  const { extraAmenities = [], allowPrototype = true } = options

  const fromPlace = trail.amenities
    .map((a) => fromAmenity(a, origin, trailhead, 'place'))
    .filter((s): s is JourneyStop => Boolean(s))

  const fromOsm = extraAmenities
    .map((a) => fromAmenity(a, origin, trailhead, 'osm'))
    .filter((s): s is JourneyStop => Boolean(s))

  const merged: JourneyStop[] = []
  for (const s of [...fromPlace, ...fromOsm]) {
    if (merged.some((m) => nearDuplicate(m, s))) continue
    merged.push(s)
  }
  merged.sort((a, b) => a.along - b.along)

  const have = new Set(merged.map((s) => s.kind))
  const synthesized: JourneyStop[] =
    allowPrototype
      ? PROTOTYPE_STOPS.filter((p) => !have.has(p.kind)).map((p) => {
          const pt = lerpLatLng(origin, trailhead, p.along)
          return {
            id: `proto-${p.kind}`,
            kind: p.kind,
            name: p.name,
            nameAr: p.nameAr,
            lat: pt.lat,
            lng: pt.lng,
            along: p.along,
            distanceFromHomeKm: haversineKm(origin, pt),
            prototype: true,
          }
        })
      : []

  return capByKind([...merged, ...synthesized].sort((a, b) => a.along - b.along))
}

export function distanceHomeToTrailKm(
  trail: FollowTrail,
  home: LatLng | null,
): number | null {
  const trailhead = trailStart(trail)
  if (!trailhead) return null
  return haversineKm(home ?? DEFAULT_HOME, trailhead)
}

/** Rough drive estimate — not routing. */
export function estimateDriveMinutes(km: number): number {
  if (!Number.isFinite(km) || km <= 0) return 0
  return Math.max(5, Math.round((km / 35) * 60))
}

/** FollowTrail overlay for approach / return legs on the map. */
export function journeyAsFollowTrail(
  trail: FollowTrail,
  home: LatLng | null,
  leg: 'there' | 'back',
  /** Prefer real road geometry (OSRM) when provided. */
  roadPath?: LatLng[] | null,
  roadMeta?: { distanceKm?: number; durationMin?: number } | null,
  stopsOverride?: JourneyStop[] | null,
): FollowTrail {
  const origin = home ?? DEFAULT_HOME
  const trailhead = trailStart(trail) ?? trail.path[0]
  const stops = stopsOverride ?? buildJourneyStops(trail, home)
  const ordered =
    leg === 'there'
      ? stops
      : [...stops].sort((a, b) => b.along - a.along)

  const start = leg === 'there' ? origin : trailhead
  const end = leg === 'there' ? trailhead : origin
  const path: LatLng[] =
    roadPath && roadPath.length > 1
      ? roadPath
      : [start, ...ordered.map((s) => ({ lat: s.lat, lng: s.lng })), end]

  const waypoints = [
    {
      id: 'journey-start',
      ...start,
      label: leg === 'there' ? 'Home' : trail.startLabel || 'Trailhead',
      labelAr: leg === 'there' ? 'المنزل' : trail.startLabelAr || 'بداية الدرب',
      note:
        leg === 'there'
          ? 'Start from home — stops along the way.'
          : 'Leave the trail — return with stops.',
      noteAr:
        leg === 'there'
          ? 'ابدأ من المنزل — توقفات في الطريق.'
          : 'غادر الدرب — العودة مع توقفات.',
      kind: 'start' as const,
    },
    ...ordered.map((s) => ({
      id: s.id,
      lat: s.lat,
      lng: s.lng,
      label: s.name,
      labelAr: s.nameAr,
      note: s.kind,
      kind: 'amenity' as const,
    })),
    {
      id: 'journey-end',
      ...end,
      label: leg === 'there' ? trail.startLabel || 'Trailhead' : 'Home',
      labelAr:
        leg === 'there' ? trail.startLabelAr || 'بداية الدرب' : 'المنزل',
      note: leg === 'there' ? 'Arrive and start the trail.' : 'Back home.',
      noteAr: leg === 'there' ? 'الوصول وبدء الدرب.' : 'العودة إلى المنزل.',
      kind: 'end' as const,
    },
  ]

  const km = roadMeta?.distanceKm ?? haversineKm(start, end)
  const mins = roadMeta?.durationMin ?? estimateDriveMinutes(km)
  const onRoads = Boolean(roadPath && roadPath.length > 1)
  return {
    ...trail,
    id: `${trail.id}-journey-${leg}${onRoads ? '-roads' : ''}`,
    name:
      leg === 'there'
        ? `${trail.name} — getting there`
        : `${trail.name} — way back`,
    nameAr:
      leg === 'there'
        ? `${trail.nameAr} — الطريق إليه`
        : `${trail.nameAr} — طريق العودة`,
    lengthKm: km,
    lengthLabel: `${km < 10 ? km.toFixed(1) : Math.round(km)} km`,
    durationLabel: `~${mins} min`,
    durationLabelAr: `~${mins} د`,
    blurb:
      leg === 'there'
        ? onRoads
          ? 'Road approach in the app: home → stops → trailhead (OpenStreetMap roads).'
          : 'In-app approach: home → clinics, cafés, restaurants, stores → trailhead.'
        : onRoads
          ? 'Road return in the app: trailhead → stops → home (OpenStreetMap roads).'
          : 'In-app return: trailhead → stops → home.',
    blurbAr:
      leg === 'there'
        ? onRoads
          ? 'الوصول على الطرق عبر التطبيق: المنزل ← توقفات ← بداية الدرب (طرق OpenStreetMap).'
          : 'الوصول عبر التطبيق: المنزل ← عيادات ومقاهٍ ومطاعم ومتاجر ← بداية الدرب.'
        : onRoads
          ? 'العودة على الطرق عبر التطبيق: بداية الدرب ← توقفات ← المنزل (طرق OpenStreetMap).'
          : 'العودة عبر التطبيق: بداية الدرب ← توقفات ← المنزل.',
    path,
    pathKind: onRoads ? 'detailed' : 'ends',
    waypoints,
    amenities: ordered.map((s) => ({
      id: s.id,
      lat: s.lat,
      lng: s.lng,
      name: s.name,
      nameAr: s.nameAr,
      kind: s.kind,
      mapsUrl: s.mapsUrl,
    })),
    startLabel: waypoints[0].label,
    startLabelAr: waypoints[0].labelAr,
    endLabel: waypoints[waypoints.length - 1].label,
    endLabelAr: waypoints[waypoints.length - 1].labelAr,
  }
}
