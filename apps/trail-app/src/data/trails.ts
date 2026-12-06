export type LatLng = { lat: number; lng: number }

export type TrailWaypoint = LatLng & {
  id: string
  label: string
  note?: string
}

export type StubTrail = {
  id: string
  slug: string
  name: string
  region: string
  difficulty: 'Easy' | 'Moderate' | 'Hard'
  lengthKm: number
  estHours: number
  season: string
  blurb: string
  /** Stub polyline — fictional demo route near Muscat foothills */
  path: LatLng[]
  waypoints: TrailWaypoint[]
}

/**
 * Prototype-only stub trails. Not real published DA places.
 * Coords are approximate foothill stubs for map UX — replace with live data later.
 */
export const STUB_TRAILS: StubTrail[] = [
  {
    id: 'stub-wadi-glow',
    slug: 'wadi-glow-loop',
    name: 'Wadi Glow Loop',
    region: 'Al Hajar foothills (stub)',
    difficulty: 'Moderate',
    lengthKm: 6.4,
    estHours: 2.5,
    season: 'Oct–Apr',
    blurb:
      'Self-guided sample loop for the map companion. Follow the turquoise route — no tour guide required.',
    // Inland stub near Nizwa/Jebel area — fictional polyline for UX only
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
      },
      {
        id: 'ridge',
        lat: 23.15,
        lng: 57.548,
        label: 'Ridge lookout',
        note: 'Short pause — stay on the marked line.',
      },
      {
        id: 'end',
        lat: 23.12,
        lng: 57.52,
        label: 'Return',
        note: 'Loop closes at the trailhead.',
      },
    ],
  },
  {
    id: 'stub-coast-spur',
    slug: 'coast-spur',
    name: 'Coast Spur',
    region: 'Capital coast (stub)',
    difficulty: 'Easy',
    lengthKm: 3.2,
    estHours: 1.25,
    season: 'Year-round*',
    blurb:
      'Shorter stub route to practice follow-along map mode. Heat caution still applies.',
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
      },
      {
        id: 'end',
        lat: 23.632,
        lng: 58.508,
        label: 'Turnaround',
        note: 'Retrace or continue when live trails ship.',
      },
    ],
  },
]

export function getTrailBySlug(slug: string): StubTrail | undefined {
  return STUB_TRAILS.find((t) => t.slug === slug)
}
