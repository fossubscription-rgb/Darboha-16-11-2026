import { nearSame } from '../lib/geo'
import type { Lang } from '../i18n/copy'

export type LatLng = { lat: number; lng: number }

export type TrailWaypoint = LatLng & {
  id: string
  label: string
  labelAr?: string
  note?: string
  noteAr?: string
  kind?: 'start' | 'end' | 'point' | 'amenity'
}

export type TrailAmenity = LatLng & {
  id: string
  name: string
  nameAr?: string
  kind: string
  mapsUrl?: string
}

export type TrailPhoto = {
  url: string
  caption?: string
  captionAr?: string
  isCover?: boolean
}

export type TripType = 'hike' | 'wadi' | 'coast'

export type FollowTrail = {
  id: string
  slug: string
  name: string
  nameAr: string
  region: string
  regionAr: string
  difficulty: string
  difficultyKey: string
  /** Display length (may come from place field or path measure). */
  lengthKm: number
  lengthLabel: string
  durationLabel: string
  durationLabelAr?: string
  season: string
  seasonAr?: string
  /** Months 1–12 for catalog season filter. Empty = always show for season filter. */
  seasonMonths: number[]
  /** Trip category chip — hike / wadi / coast (inferred when missing). */
  tripType?: TripType
  blurb: string
  blurbAr: string
  source: 'stub' | 'live'
  path: LatLng[]
  /** How the follow polyline was built. */
  pathKind?: 'detailed' | 'ends'
  waypoints: TrailWaypoint[]
  amenities: TrailAmenity[]
  photos: TrailPhoto[]
  startLabel?: string
  startLabelAr?: string
  endLabel?: string
  endLabelAr?: string
}

function monthsInRange(from: number, to: number): number[] {
  const out: number[] = []
  let m = from
  for (let i = 0; i < 12; i++) {
    out.push(m)
    if (m === to) break
    m = m === 12 ? 1 : m + 1
  }
  return out
}

/**
 * Prototype-only stub trails. Not real published DA places.
 * Coords are approximate — replace with live data when published.
 */
export const STUB_TRAILS: FollowTrail[] = [
  {
    id: 'stub-wadi-glow',
    slug: 'wadi-glow-loop',
    name: 'Wadi Glow Loop',
    nameAr: 'حلقة توهج الوادي',
    region: 'Al Hajar foothills (stub)',
    regionAr: 'سفوح الحجر (عيّنة)',
    difficulty: 'Moderate',
    difficultyKey: 'moderate',
    lengthKm: 6.4,
    lengthLabel: '6.4 km',
    durationLabel: '~2.5 h',
    durationLabelAr: '~٢٫٥ س',
    season: 'Oct–Apr',
    seasonAr: 'أكتوبر–أبريل',
    seasonMonths: monthsInRange(10, 4),
    tripType: 'wadi',
    blurb:
      'Self-guided sample loop for the map companion. Follow the turquoise route — no tour guide required.',
    blurbAr:
      'حلقة عيّنة للإرشاد الذاتي على الخريطة. اتبع المسار التركوازي — دون مرشد سياحي.',
    source: 'stub',
    pathKind: 'detailed',
    path: [
      { lat: 23.12, lng: 57.52 },
      { lat: 23.128, lng: 57.528 },
      { lat: 23.136, lng: 57.534 },
      { lat: 23.144, lng: 57.54 },
      { lat: 23.15, lng: 57.548 },
      { lat: 23.154, lng: 57.558 },
      { lat: 23.152, lng: 57.568 },
      { lat: 23.144, lng: 57.574 },
      { lat: 23.134, lng: 57.57 },
      { lat: 23.126, lng: 57.56 },
      { lat: 23.122, lng: 57.548 },
      { lat: 23.12, lng: 57.534 },
      { lat: 23.12, lng: 57.52 },
    ],
    waypoints: [
      {
        id: 'start',
        lat: 23.12,
        lng: 57.52,
        label: 'Trailhead',
        labelAr: 'بداية الدرب',
        note: 'Park and check water before you start.',
        noteAr: 'اركن وتحقق من الماء قبل البدء.',
        kind: 'start',
      },
      {
        id: 'ridge',
        lat: 23.15,
        lng: 57.548,
        label: 'Ridge lookout',
        labelAr: 'مطلّ التل',
        note: 'Short pause — stay on the marked line.',
        noteAr: 'وقفة قصيرة — التزم بالمسار المحدد.',
        kind: 'point',
      },
      {
        id: 'end',
        lat: 23.12,
        lng: 57.52,
        label: 'Return',
        labelAr: 'العودة',
        note: 'Loop closes at the trailhead.',
        noteAr: 'تغلق الحلقة عند بداية الدرب.',
        kind: 'end',
      },
    ],
    amenities: [
      {
        id: 'water',
        lat: 23.136,
        lng: 57.534,
        name: 'Seasonal water note',
        nameAr: 'ملاحظة ماء موسمية',
        kind: 'water',
      },
    ],
    photos: [],
    startLabel: 'Trailhead',
    startLabelAr: 'بداية الدرب',
    endLabel: 'Return',
    endLabelAr: 'العودة',
  },
  {
    id: 'stub-coast-spur',
    slug: 'coast-spur',
    name: 'Coast Spur',
    nameAr: 'شعبة الساحل',
    region: 'Capital coast (stub)',
    regionAr: 'ساحل العاصمة (عيّنة)',
    difficulty: 'Easy',
    difficultyKey: 'easy',
    lengthKm: 3.2,
    lengthLabel: '3.2 km',
    durationLabel: '~1.25 h',
    durationLabelAr: '~١٫٢٥ س',
    season: 'Year-round*',
    seasonAr: 'طوال العام*',
    seasonMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    tripType: 'coast',
    blurb:
      'Shorter stub route to practice follow-along map mode. Heat caution still applies.',
    blurbAr:
      'مسار عيّنة أقصر للتدرّب على المتابعة على الخريطة. الحذر من الحر ما زال قائماً.',
    source: 'stub',
    pathKind: 'detailed',
    path: [
      { lat: 23.62, lng: 58.48 },
      { lat: 23.622, lng: 58.486 },
      { lat: 23.625, lng: 58.492 },
      { lat: 23.628, lng: 58.497 },
      { lat: 23.63, lng: 58.502 },
      { lat: 23.632, lng: 58.508 },
    ],
    waypoints: [
      {
        id: 'start',
        lat: 23.62,
        lng: 58.48,
        label: 'Start',
        labelAr: 'البداية',
        note: 'Easy spur — follow the sand-gold pins.',
        noteAr: 'شعبة سهلة — اتبع دبابيس الذهب الرملي.',
        kind: 'start',
      },
      {
        id: 'end',
        lat: 23.632,
        lng: 58.508,
        label: 'Turnaround',
        labelAr: 'نقطة العودة',
        note: 'Retrace or continue when live trails ship.',
        noteAr: 'ارجع أو تابع عند نشر الدروب الحية.',
        kind: 'end',
      },
    ],
    amenities: [],
    photos: [],
    startLabel: 'Start',
    startLabelAr: 'البداية',
    endLabel: 'Turnaround',
    endLabelAr: 'نقطة العودة',
  },
]

export function getStubTrailBySlug(slug: string): FollowTrail | undefined {
  return STUB_TRAILS.find((t) => t.slug === slug)
}

/** Build a follow polyline from start → amenity points → end (prototype). */
export function buildPathFromEnds(
  start: LatLng,
  end: LatLng,
  amenityPts: LatLng[] = [],
): LatLng[] {
  const mids = amenityPts.filter(
    (p) => !nearSame(p, start) && !nearSame(p, end),
  )
  return [start, ...mids, end]
}

export function localizedTrailName(trail: FollowTrail, lang: Lang): string {
  return lang === 'ar' && trail.nameAr ? trail.nameAr : trail.name
}

export function localizedTrailRegion(trail: FollowTrail, lang: Lang): string {
  return lang === 'ar' && trail.regionAr ? trail.regionAr : trail.region
}

export function localizedTrailBlurb(trail: FollowTrail, lang: Lang): string {
  return lang === 'ar' && trail.blurbAr ? trail.blurbAr : trail.blurb
}

export function localizedWaypointLabel(
  wp: TrailWaypoint,
  lang: Lang,
): string {
  return lang === 'ar' && wp.labelAr ? wp.labelAr : wp.label
}

export function localizedWaypointNote(
  wp: TrailWaypoint,
  lang: Lang,
): string | undefined {
  if (lang === 'ar' && wp.noteAr) return wp.noteAr
  return wp.note
}

export function monthsInSeasonRange(
  from: number | null,
  to: number | null,
): number[] {
  if (!from && !to) return []
  if (from && to) return monthsInRange(from, to)
  if (from) return [from]
  return to ? [to] : []
}

export { monthsInRange }
