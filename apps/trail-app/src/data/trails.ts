import { nearSame } from '../lib/geo'

export type LatLng = { lat: number; lng: number }

export type TrailWaypoint = LatLng & {
  id: string
  label: string
  note?: string
  kind?: 'start' | 'end' | 'point' | 'amenity'
}

export type TrailAmenity = LatLng & {
  id: string
  name: string
  kind: string
  mapsUrl?: string
}

export type TrailPhoto = {
  url: string
  caption?: string
  isCover?: boolean
}

export type FollowTrail = {
  id: string
  slug: string
  name: string
  region: string
  difficulty: string
  /** Display length (may come from place field or path measure). */
  lengthKm: number
  lengthLabel: string
  durationLabel: string
  season: string
  blurb: string
  source: 'stub' | 'live'
  path: LatLng[]
  waypoints: TrailWaypoint[]
  amenities: TrailAmenity[]
  photos: TrailPhoto[]
  startLabel?: string
  endLabel?: string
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
    region: 'Al Hajar foothills (stub)',
    difficulty: 'Moderate',
    lengthKm: 6.4,
    lengthLabel: '6.4 km',
    durationLabel: '~2.5 h',
    season: 'Oct–Apr',
    blurb:
      'Self-guided sample loop for the map companion. Follow the turquoise route — no tour guide required.',
    source: 'stub',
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
        note: 'Park and check water before you start.',
        kind: 'start',
      },
      {
        id: 'ridge',
        lat: 23.15,
        lng: 57.548,
        label: 'Ridge lookout',
        note: 'Short pause — stay on the marked line.',
        kind: 'point',
      },
      {
        id: 'end',
        lat: 23.12,
        lng: 57.52,
        label: 'Return',
        note: 'Loop closes at the trailhead.',
        kind: 'end',
      },
    ],
    amenities: [
      {
        id: 'water',
        lat: 23.136,
        lng: 57.534,
        name: 'Seasonal water note',
        kind: 'water',
      },
    ],
    photos: [],
    startLabel: 'Trailhead',
    endLabel: 'Return',
  },
  {
    id: 'stub-coast-spur',
    slug: 'coast-spur',
    name: 'Coast Spur',
    region: 'Capital coast (stub)',
    difficulty: 'Easy',
    lengthKm: 3.2,
    lengthLabel: '3.2 km',
    durationLabel: '~1.25 h',
    season: 'Year-round*',
    blurb:
      'Shorter stub route to practice follow-along map mode. Heat caution still applies.',
    source: 'stub',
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
        note: 'Easy spur — follow the sand-gold pins.',
        kind: 'start',
      },
      {
        id: 'end',
        lat: 23.632,
        lng: 58.508,
        label: 'Turnaround',
        note: 'Retrace or continue when live trails ship.',
        kind: 'end',
      },
    ],
    amenities: [],
    photos: [],
    startLabel: 'Start',
    endLabel: 'Turnaround',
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
