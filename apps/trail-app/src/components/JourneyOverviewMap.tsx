import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { FollowTrail, LatLng } from '../data/trails'
import type { JourneyStop } from '../lib/journeyStops'

type Props = {
  trail: FollowTrail
  home: LatLng
  roadThere: LatLng[] | null
  roadBack: LatLng[] | null
  stops: JourneyStop[]
  labels: {
    map: string
    roads: string
    trail: string
    home: string
    trailhead: string
  }
}

/**
 * Detail-page overview: road approach/return + the trail path itself.
 */
export function JourneyOverviewMap({
  trail,
  home,
  roadThere,
  roadBack,
  stops,
  labels,
}: Props) {
  const mapEl = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return

    const map = L.map(mapEl.current, {
      center: [home.lat, home.lng],
      zoom: 11,
      zoomControl: false,
      attributionControl: true,
    })
    L.control.zoom({ position: 'topright' }).addTo(map)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [home.lat, home.lng])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const layer = L.layerGroup().addTo(map)
    const bounds = L.latLngBounds([])

    const addLine = (
      pts: LatLng[],
      style: L.PolylineOptions,
    ) => {
      if (pts.length < 2) return
      const line = L.polyline(
        pts.map((p) => [p.lat, p.lng] as L.LatLngExpression),
        style,
      ).addTo(layer)
      bounds.extend(line.getBounds())
    }

    // Return roads (lighter) under approach
    if (roadBack && roadBack.length > 1) {
      addLine(roadBack, {
        color: '#A8DADC',
        weight: 5,
        opacity: 0.65,
        lineCap: 'round',
        lineJoin: 'round',
        dashArray: '8 10',
      })
    }

    if (roadThere && roadThere.length > 1) {
      addLine(roadThere, {
        color: '#E9C46A',
        weight: 6,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      })
    }

    if (trail.path.length > 1) {
      addLine(trail.path, {
        color: '#264653',
        weight: 9,
        opacity: 0.25,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      })
      addLine(trail.path, {
        color: '#2A9D8F',
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      })
    }

    L.circleMarker([home.lat, home.lng], {
      radius: 7,
      color: '#264653',
      weight: 2,
      fillColor: '#E9C46A',
      fillOpacity: 1,
    })
      .bindPopup(labels.home)
      .addTo(layer)
    bounds.extend([home.lat, home.lng])

    const head = trail.path[0] || trail.waypoints[0]
    if (head) {
      L.circleMarker([head.lat, head.lng], {
        radius: 8,
        color: '#264653',
        weight: 2,
        fillColor: '#2A9D8F',
        fillOpacity: 1,
      })
        .bindPopup(labels.trailhead)
        .addTo(layer)
      bounds.extend([head.lat, head.lng])
    }

    for (const s of stops) {
      L.circleMarker([s.lat, s.lng], {
        radius: 5,
        color: '#264653',
        weight: 1.5,
        fillColor: '#F5F5F5',
        fillOpacity: 1,
      })
        .bindPopup(s.name)
        .addTo(layer)
      bounds.extend([s.lat, s.lng])
    }

    // Prefer fitting the road journey (home → trailhead). Long courses
    // like Ironman would otherwise zoom so far out that roads disappear.
    const journeyBounds = L.latLngBounds([])
    journeyBounds.extend([home.lat, home.lng])
    if (head) journeyBounds.extend([head.lat, head.lng])
    for (const s of stops) journeyBounds.extend([s.lat, s.lng])
    if (roadThere && roadThere.length > 1) {
      for (const p of roadThere) journeyBounds.extend([p.lat, p.lng])
    }
    // Include only the first ~3 km of the trail so the start is visible.
    if (trail.path.length > 1) {
      let walked = 0
      journeyBounds.extend([trail.path[0].lat, trail.path[0].lng])
      for (let i = 1; i < trail.path.length && walked < 3; i++) {
        const a = trail.path[i - 1]
        const b = trail.path[i]
        const dLat = b.lat - a.lat
        const dLng = b.lng - a.lng
        // rough km
        walked += Math.sqrt(dLat * dLat + dLng * dLng) * 111
        journeyBounds.extend([b.lat, b.lng])
      }
    }

    const frame = () => {
      map.invalidateSize({ animate: false })
      const fit = journeyBounds.isValid() ? journeyBounds : bounds
      if (fit.isValid()) {
        map.fitBounds(fit.pad(0.22), { animate: false, maxZoom: 14 })
      }
    }
    frame()
    const t = window.setTimeout(frame, 120)
    const t2 = window.setTimeout(frame, 400)

    return () => {
      window.clearTimeout(t)
      window.clearTimeout(t2)
      layer.remove()
    }
  }, [trail, home, roadThere, roadBack, stops, labels])

  return (
    <div className="journey-map" aria-label={labels.map}>
      <div ref={mapEl} className="journey-map-canvas" />
      <ul className="journey-map-legend" aria-label={labels.map}>
        <li>
          <span className="journey-map-swatch journey-map-swatch--road" />
          {labels.roads}
        </li>
        <li>
          <span className="journey-map-swatch journey-map-swatch--trail" />
          {labels.trail}
        </li>
      </ul>
    </div>
  )
}
