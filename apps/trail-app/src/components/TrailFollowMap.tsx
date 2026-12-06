import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import type { LatLng, StubTrail, TrailWaypoint } from '../data/trails'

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
  trail: StubTrail
  position: LatLng
  activeWaypoint: TrailWaypoint | null
  progress: number
}

export function TrailFollowMap({
  trail,
  position,
  activeWaypoint,
  progress,
}: Props) {
  const mapEl = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const youRef = useRef<L.Marker | null>(null)
  const routeRef = useRef<L.Polyline | null>(null)

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return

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
    const route = L.polyline(latlngs, {
      color: '#2A9D8F',
      weight: 5,
      opacity: 0.92,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(map)
    routeRef.current = route

    for (const wp of trail.waypoints) {
      L.circleMarker([wp.lat, wp.lng], {
        radius: 7,
        color: '#264653',
        weight: 2,
        fillColor: '#E9C46A',
        fillOpacity: 1,
      })
        .bindPopup(`<strong>${wp.label}</strong>${wp.note ? `<br/>${wp.note}` : ''}`)
        .addTo(map)
    }

    const you = L.marker([position.lat, position.lng], {
      icon: youIcon,
      zIndexOffset: 500,
      title: 'You (simulated)',
    }).addTo(map)
    youRef.current = you

    mapRef.current = map

    const fit = () => {
      map.invalidateSize()
      map.fitBounds(route.getBounds().pad(0.22))
    }
    fit()
    // Layout may settle after first paint (flex map stage)
    const raf = window.requestAnimationFrame(fit)
    const t = window.setTimeout(fit, 120)

    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(t)
      map.remove()
      mapRef.current = null
      youRef.current = null
      routeRef.current = null
    }
    // trail identity is stable per mount
  }, [trail.id])

  useEffect(() => {
    youRef.current?.setLatLng([position.lat, position.lng])
  }, [position.lat, position.lng])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !activeWaypoint) return
    map.panTo([activeWaypoint.lat, activeWaypoint.lng], { animate: true })
  }, [activeWaypoint])

  const pct = Math.round(progress * 100)

  return (
    <div className="map-stage" aria-label={`Map for ${trail.name}`}>
      <div ref={mapEl} style={{ width: '100%', height: '100%' }} />
      <div className="map-hud">
        <div className="hud-chip">
          Following · <strong>{pct}%</strong> along route
        </div>
        {activeWaypoint ? (
          <div className="hud-chip">
            Next: <strong>{activeWaypoint.label}</strong>
          </div>
        ) : null}
      </div>
    </div>
  )
}
