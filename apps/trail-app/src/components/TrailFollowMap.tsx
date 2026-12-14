import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import type { FollowTrail, LatLng, TrailWaypoint } from '../data/trails'
import { pathLengthKm, pathPrefix } from '../lib/geo'

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})
L.Marker.prototype.options.icon = DefaultIcon

/** Street-level zoom so you can see the path under your feet. */
const WALK_ZOOM = 16
const OVERVIEW_MAX_KM = 8

const youIcon = L.divIcon({
  className: 'you-marker',
  html: `<span class="you-marker-pulse" aria-hidden="true"></span><span class="you-marker-dot" aria-hidden="true"></span>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
})

type Props = {
  trail: FollowTrail
  position: LatLng
  activeWaypoint: TrailWaypoint | null
  progress: number
  remainingLabel: string
  bearingLabel: string
  followMe: boolean
  modeLabel: string
  focusLabel?: string
  labels: { left: string; bearing: string; focus: string; recenter: string }
  onRecenter?: () => void
}

function keepWalkerInView(
  map: L.Map,
  lat: number,
  lng: number,
  animate = true,
) {
  const zoom = map.getZoom()
  if (zoom < WALK_ZOOM - 0.4) {
    map.setView([lat, lng], WALK_ZOOM, { animate })
  } else {
    map.panTo([lat, lng], { animate })
  }
}

export function TrailFollowMap({
  trail,
  position,
  activeWaypoint,
  progress,
  remainingLabel,
  bearingLabel,
  followMe,
  modeLabel,
  focusLabel,
  labels,
  onRecenter,
}: Props) {
  const mapEl = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const youRef = useRef<L.Marker | null>(null)
  const routeRef = useRef<L.Polyline | null>(null)
  const doneRef = useRef<L.Polyline | null>(null)
  const followMeRef = useRef(followMe)
  followMeRef.current = followMe

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return
    if (!trail.path.length) return

    const routeKm = pathLengthKm(trail.path)
    const useWalkZoom =
      routeKm > OVERVIEW_MAX_KM || trail.pathKind === 'detailed'

    const map = L.map(mapEl.current, {
      center: [position.lat, position.lng],
      zoom: useWalkZoom ? WALK_ZOOM : 14,
      zoomControl: false,
      attributionControl: true,
    })
    L.control.zoom({ position: 'topright' }).addTo(map)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map)

    const latlngs: L.LatLngExpression[] = trail.path.map((p) => [p.lat, p.lng])
    // Navy underlay keeps dense courses readable on pale OSM water/tiles.
    L.polyline(latlngs, {
      color: '#264653',
      weight: 10,
      opacity: 0.3,
      lineCap: 'round',
      lineJoin: 'round',
      interactive: false,
    }).addTo(map)
    const route = L.polyline(latlngs, {
      color: '#2A9D8F',
      weight: 6,
      opacity: 0.95,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map)
    routeRef.current = route

    const done = L.polyline([], {
      color: '#E9C46A',
      weight: 6,
      opacity: 1,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map)
    doneRef.current = done

    for (const wp of trail.waypoints) {
      const fill =
        wp.kind === 'start'
          ? '#2A9D8F'
          : wp.kind === 'end'
            ? '#E9C46A'
            : wp.kind === 'amenity'
              ? '#F5F5F5'
              : '#E9C46A'
      L.circleMarker([wp.lat, wp.lng], {
        radius: wp.kind === 'amenity' ? 7 : 9,
        color: '#264653',
        weight: 2,
        fillColor: fill,
        fillOpacity: 1,
      })
        .bindPopup(
          `<strong>${wp.label}</strong>${wp.note ? `<br/>${wp.note}` : ''}`,
        )
        .addTo(map)
    }

    for (const a of trail.amenities) {
      const already = trail.waypoints.some(
        (w) => Math.abs(w.lat - a.lat) < 1e-5 && Math.abs(w.lng - a.lng) < 1e-5,
      )
      if (already) continue
      L.circleMarker([a.lat, a.lng], {
        radius: 6,
        color: '#264653',
        weight: 1.5,
        fillColor: '#A8DADC',
        fillOpacity: 0.95,
      })
        .bindPopup(`<strong>${a.name}</strong><br/>${a.kind}`)
        .addTo(map)
    }

    const you = L.marker([position.lat, position.lng], {
      icon: youIcon,
      zIndexOffset: 1000,
      title: 'You',
    }).addTo(map)
    youRef.current = you

    mapRef.current = map

    const frame = () => {
      map.invalidateSize({ animate: false })
      if (useWalkZoom) {
        map.setView([position.lat, position.lng], WALK_ZOOM, { animate: false })
      } else {
        map.fitBounds(route.getBounds().pad(0.18), { animate: false })
      }
    }
    frame()
    const raf = window.requestAnimationFrame(frame)
    const t = window.setTimeout(frame, 120)
    const t2 = window.setTimeout(frame, 400)

    const ro =
      typeof ResizeObserver !== 'undefined' && mapEl.current
        ? new ResizeObserver(() => {
            map.invalidateSize({ animate: false })
            if (followMeRef.current) {
              keepWalkerInView(map, position.lat, position.lng, false)
            }
          })
        : null
    if (ro && mapEl.current) ro.observe(mapEl.current)

    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(t)
      window.clearTimeout(t2)
      ro?.disconnect()
      map.remove()
      mapRef.current = null
      youRef.current = null
      routeRef.current = null
      doneRef.current = null
    }
    // Intentionally only re-init when trail changes; position is updated below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trail.id])

  useEffect(() => {
    youRef.current?.setLatLng([position.lat, position.lng])
    const prefix = pathPrefix(trail.path, progress).map(
      (p) => [p.lat, p.lng] as L.LatLngExpression,
    )
    doneRef.current?.setLatLngs(prefix)
    const map = mapRef.current
    if (followMe && map) {
      keepWalkerInView(map, position.lat, position.lng, true)
    }
  }, [position.lat, position.lng, progress, followMe, trail.path])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !followMe) return
    // Recenter / follow-on: snap to walking zoom so the path is readable again.
    map.setView([position.lat, position.lng], WALK_ZOOM, { animate: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when followMe toggles on
  }, [followMe])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !activeWaypoint || followMe) return
    map.panTo([activeWaypoint.lat, activeWaypoint.lng], { animate: true })
  }, [activeWaypoint, followMe])

  const pct = Math.round(progress * 100)

  return (
    <div className="map-stage" aria-label={`Map for ${trail.name}`}>
      <div ref={mapEl} style={{ width: '100%', height: '100%' }} />
      <div className="map-hud">
        <div className="hud-chip">
          {modeLabel} · <strong>{pct}%</strong>
        </div>
        <div className="hud-chip">
          {labels.left} · <strong>{remainingLabel}</strong>
        </div>
        <div className="hud-chip">
          {labels.bearing} · <strong>{bearingLabel}</strong>
        </div>
        {focusLabel ? (
          <div className="hud-chip">
            {labels.focus} · <strong>{focusLabel}</strong>
          </div>
        ) : null}
        {!followMe && onRecenter ? (
          <button
            type="button"
            className="hud-chip hud-chip--btn"
            onClick={onRecenter}
          >
            {labels.recenter}
          </button>
        ) : null}
      </div>
    </div>
  )
}
