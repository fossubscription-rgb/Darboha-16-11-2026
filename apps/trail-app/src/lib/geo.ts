import type { LatLng } from '../data/trails'

const R_KM = 6371

export function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * R_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function pathLengthKm(path: LatLng[]): number {
  let sum = 0
  for (let i = 1; i < path.length; i++) {
    sum += haversineKm(path[i - 1], path[i])
  }
  return sum
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

/** Progress 0–1 along polyline by segment count (UI sim). */
export function positionAlongPath(path: LatLng[], t: number): LatLng {
  if (path.length === 0) return { lat: 0, lng: 0 }
  if (path.length === 1) return path[0]
  const clamped = Math.min(1, Math.max(0, t))
  const segCount = path.length - 1
  const scaled = clamped * segCount
  const i = Math.min(segCount - 1, Math.floor(scaled))
  const local = scaled - i
  const a = path[i]
  const b = path[i + 1]
  return {
    lat: lerp(a.lat, b.lat, local),
    lng: lerp(a.lng, b.lng, local),
  }
}

/** Slice of path from start through progress t (0–1). */
export function pathPrefix(path: LatLng[], t: number): LatLng[] {
  if (path.length === 0) return []
  const pos = positionAlongPath(path, t)
  if (path.length === 1) return [path[0]]
  const clamped = Math.min(1, Math.max(0, t))
  const segCount = path.length - 1
  const scaled = clamped * segCount
  const i = Math.min(segCount - 1, Math.floor(scaled))
  return [...path.slice(0, i + 1), pos]
}

export function formatKm(km: number): string {
  if (!Number.isFinite(km) || km <= 0) return '0 km'
  if (km < 1) return `${Math.round(km * 1000)} m`
  return `${km.toFixed(km < 10 ? 1 : 0)} km`
}

export function bearingDegrees(from: LatLng, to: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const toDeg = (r: number) => (r * 180) / Math.PI
  const φ1 = toRad(from.lat)
  const φ2 = toRad(to.lat)
  const Δλ = toRad(to.lng - from.lng)
  const y = Math.sin(Δλ) * Math.cos(φ2)
  const x =
    Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ)
  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

export function compassLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  const i = Math.round(deg / 45) % 8
  return dirs[i]
}

export function nearSame(a: LatLng, b: LatLng, eps = 0.00035): boolean {
  return Math.abs(a.lat - b.lat) < eps && Math.abs(a.lng - b.lng) < eps
}
