import { useEffect, useState } from 'react'
import type { FollowTrail, LatLng } from '../data/trails'
import { trailStart } from '../lib/homeRanking'
import {
  buildJourneyStops,
  DEFAULT_HOME,
  type JourneyStop,
} from '../lib/journeyStops'
import { fetchDrivingRoute, type RoadRouteResult } from '../lib/roadRoute'
import { haversineKm } from '../lib/geo'

export type JourneyRoads = {
  home: LatLng
  there: RoadRouteResult | null
  back: RoadRouteResult | null
  /** Stops snapped onto the road geometry when available. */
  stopsOnRoad: JourneyStop[]
  loading: boolean
}

function pointAlong(path: LatLng[], t: number): LatLng {
  if (path.length === 0) return DEFAULT_HOME
  if (path.length === 1) return path[0]
  const clamped = Math.min(1, Math.max(0, t))
  // Distance-weighted along polyline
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

function snapStopsToRoad(
  trail: FollowTrail,
  home: LatLng,
  coords: LatLng | null,
  road: LatLng[] | null,
): JourneyStop[] {
  const base = buildJourneyStops(trail, coords)
  if (!road || road.length < 2) return base
  return base.map((s) => {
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
 * Stops are placed along that road path so they don’t yank the route off-network.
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

  useEffect(() => {
    if (!trail) {
      setThere(null)
      setBack(null)
      setStopsOnRoad([])
      setLoading(false)
      return
    }
    const head = trailStart(trail)
    if (!head) {
      setThere(null)
      setBack(null)
      setStopsOnRoad(buildJourneyStops(trail, coords))
      setLoading(false)
      return
    }

    const ac = new AbortController()
    setLoading(true)
    void (async () => {
      try {
        const [thereRoute, backRoute] = await Promise.all([
          fetchDrivingRoute([home, head], ac.signal),
          fetchDrivingRoute([head, home], ac.signal),
        ])
        if (ac.signal.aborted) return
        setThere(thereRoute)
        setBack(backRoute)
        setStopsOnRoad(
          snapStopsToRoad(trail, home, coords, thereRoute?.path ?? null),
        )
      } finally {
        if (!ac.signal.aborted) setLoading(false)
      }
    })()

    return () => {
      ac.abort()
    }
  }, [trail, coords, home.lat, home.lng])

  return { home, there, back, stopsOnRoad, loading }
}
