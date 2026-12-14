import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import type { FollowTrail, LatLng, TrailWaypoint } from '../data/trails'
import { pathPrefix } from '../lib/geo'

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

const youIcon = L.divIcon({
  className: '',
  html: `<span style="
    display:block;width:16px;height:16px;border-radius:50%;
    background:#2A9D8F;border:3px solid #fff;
    box-shadow:0 0 0 2px #264653, 0 4px 12px rgba(38,70,83,.35);
  "></span>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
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

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return
    if (!trail.path.length) return

    const map = L.map(mapEl.current, {
      center: [trail.path[0].lat, trail.path[0].lng],
      zoom: 14,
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
      weight: 8,
      opacity: 0.28,
      lineCap: 'round',
      lineJoin: 'round',
      interactive: false,
    }).addTo(map)
    const route = L.polyline(latlngs, {
      color: '#2A9D8F',
      weight: 5,
      opacity: 0.92,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map)
    routeRef.current = route

    const done = L.polyline([], {
      color: '#E9C46A',
      weight: 5,
      opacity: 0.98,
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
        radius: wp.kind === 'amenity' ? 6 : 8,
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
        radius: 5,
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
      zIndexOffset: 500,
      title: 'You',
    }).addTo(map)
    youRef.current = you

    mapRef.current = map

    const fit = () => {
      map.invalidateSize()
      map.fitBounds(route.getBounds().pad(0.18), { animate: false })
    }
    fit()
    const raf = window.requestAnimationFrame(fit)
    const t = window.setTimeout(fit, 120)
    const t2 = window.setTimeout(fit, 400)

    const ro =
      typeof ResizeObserver !== 'undefined' && mapEl.current
        ? new ResizeObserver(() => {
            map.invalidateSize({ animate: false })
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
  }, [trail.id])

  useEffect(() => {
    youRef.current?.setLatLng([position.lat, position.lng])
    const prefix = pathPrefix(trail.path, progress).map(
      (p) => [p.lat, p.lng] as L.LatLngExpression,
    )
    doneRef.current?.setLatLngs(prefix)
    if (followMe && mapRef.current) {
      mapRef.current.panTo([position.lat, position.lng], { animate: true })
    }
  }, [position.lat, position.lng, progress, followMe, trail.path])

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
