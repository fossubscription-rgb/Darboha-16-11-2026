import { useEffect, useState } from 'react'
import type { FollowTrail, LatLng, TrailAmenity } from '../data/trails'
import { trailStart } from '../lib/homeRanking'
import {
  buildJourneyStops,
  DEFAULT_HOME,
  type JourneyStop,
} from '../lib/journeyStops'
import { fetchCorridorAmenities } from '../lib/nearbyPois'
import { fetchDrivingRoute, type RoadRouteResult } from '../lib/roadRoute'
import { haversineKm } from '../lib/geo'

export type JourneyRoads = {
  home: LatLng
  there: RoadRouteResult | null
  back: RoadRouteResult | null
  /** Stops from place + OSM corridor + prototype fallback. */
  stopsOnRoad: JourneyStop[]
  /** True while roads and/or corridor POIs are loading. */
  loading: boolean
  stopsLoading: boolean
}

function pointAlong(path: LatLng[], t: number): LatLng {
  if (path.length === 0) return DEFAULT_HOME
  if (path.length === 1) return path[0]
  const clamped = Math.min(1, Math.max(0, t))
  const segLens: number[] = []
  let total = 0
  for (let i = 1; i < path.length; i++) {
    const d = haversineKm(path[i - 1], path[i])
    segLens.push(d)
    total += d
  }
  if (total <= 0) return path[0]
  let target = clamped * total
  for (let i = 0; i < segLens.length; i++) {
    if (target <= segLens[i] || i === segLens.length - 1) {
      const local = segLens[i] > 0 ? target / segLens[i] : 0
      const a = path[i]
      const b = path[i + 1]
      return {
        lat: a.lat + (b.lat - a.lat) * local,
        lng: a.lng + (b.lng - a.lng) * local,
      }
    }
    target -= segLens[i]
  }
  return path[path.length - 1]
}

/**
 * Keep real amenity coordinates. Only sample (prototype) pins sit on the road.
 */
function placeStops(
  trail: FollowTrail,
  home: LatLng,
  coords: LatLng | null,
  road: LatLng[] | null,
  extra: TrailAmenity[],
): JourneyStop[] {
  const base = buildJourneyStops(trail, coords, { extraAmenities: extra })
  if (!road || road.length < 2) return base
  return base.map((s) => {
    if (!s.prototype) return s
    const pt = pointAlong(road, s.along)
    return {
      ...s,
      lat: pt.lat,
      lng: pt.lng,
      distanceFromHomeKm: haversineKm(home, pt),
    }
  })
}

/**
 * Road routes are home ↔ trailhead only (real streets via OSRM).
 * Stops merge published amenities + free OSM corridor POIs; prototype last.
 */
export function useJourneyRoads(
  trail: FollowTrail | null | undefined,
  coords: LatLng | null,
): JourneyRoads {
  const home = coords ?? DEFAULT_HOME
  const [there, setThere] = useState<RoadRouteResult | null>(null)
  const [back, setBack] = useState<RoadRouteResult | null>(null)
  const [stopsOnRoad, setStopsOnRoad] = useState<JourneyStop[]>([])
  const [loading, setLoading] = useState(false)
  const [stopsLoading, setStopsLoading] = useState(false)

  useEffect(() => {
    if (!trail) {
      setThere(null)
      setBack(null)
      setStopsOnRoad([])
      setLoading(false)
      setStopsLoading(false)
      return
    }
    const head = trailStart(trail)
    if (!head) {
      setThere(null)
      setBack(null)
      setStopsOnRoad(buildJourneyStops(trail, coords))
      setLoading(false)
      setStopsLoading(false)
      return
    }

    const ac = new AbortController()
    setLoading(true)
    setStopsLoading(true)
    // Immediate place-only stops so the list isn't empty while OSM loads
    setStopsOnRoad(buildJourneyStops(trail, coords, { allowPrototype: true }))

    void (async () => {
      try {
        const [thereRoute, backRoute, osmAmenities] = await Promise.all([
          fetchDrivingRoute([home, head], ac.signal),
          fetchDrivingRoute([head, home], ac.signal),
          fetchCorridorAmenities(home, head, ac.signal),
        ])
        if (ac.signal.aborted) return
        setThere(thereRoute)
        setBack(backRoute)
        setStopsOnRoad(
          placeStops(
            trail,
            home,
            coords,
            thereRoute?.path ?? null,
            osmAmenities,
          ),
        )
      } finally {
        if (!ac.signal.aborted) {
          setLoading(false)
          setStopsLoading(false)
        }
      }
    })()

    return () => {
      ac.abort()
    }
  }, [trail, coords, home.lat, home.lng])

  return { home, there, back, stopsOnRoad, loading, stopsLoading }
}
