import type { LatLng } from '../data/trails'

/**
 * Driving geometry via public OSRM (OpenStreetMap roads).
 * No Google Maps key / billing — fine for the private prototype.
 * Swap to Google Directions or a self-hosted OSRM later if needed.
 */
const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving'

export type RoadRouteResult = {
  path: LatLng[]
  distanceKm: number
  durationMin: number
  source: 'osrm'
}

function toOsrmCoords(points: LatLng[]): string {
  // OSRM wants lon,lat
  return points.map((p) => `${p.lng},${p.lat}`).join(';')
}

export async function fetchDrivingRoute(
  points: LatLng[],
  signal?: AbortSignal,
): Promise<RoadRouteResult | null> {
  if (points.length < 2) return null
  // OSRM public demo: keep waypoint count modest
  const clipped = points.slice(0, 8)
  const url = `${OSRM_BASE}/${toOsrmCoords(clipped)}?overview=full&geometries=geojson`

  try {
    const res = await fetch(url, { signal })
    if (!res.ok) return null
    const data = (await res.json()) as {
      code?: string
      routes?: Array<{
        distance?: number
        duration?: number
        geometry?: { coordinates?: [number, number][] }
      }>
    }
    if (data.code !== 'Ok' || !data.routes?.[0]?.geometry?.coordinates?.length) {
      return null
    }
    const route = data.routes[0]
    const path = route.geometry!.coordinates!.map(([lng, lat]) => ({ lat, lng }))
    return {
      path,
      distanceKm: (route.distance ?? 0) / 1000,
      durationMin: Math.max(1, Math.round((route.duration ?? 0) / 60)),
      source: 'osrm',
    }
  } catch {
    return null
  }
}

/** Straight fallback when OSRM is unreachable. */
export function straightPath(points: LatLng[]): LatLng[] {
  return points.filter(
    (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng),
  )
}
