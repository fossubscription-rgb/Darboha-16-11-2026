import { useEffect, useState } from 'react'
import type { LatLng } from '../data/trails'

export type UserLocationState = {
  coords: LatLng | null
  status: 'idle' | 'pending' | 'ready' | 'denied' | 'unavailable'
  error: string | null
}

/**
 * Best-effort device GPS for “Nearby” featured ranking.
 * Never blocks the UI — Home falls back to seasonal picks.
 */
export function useUserLocation(enabled = true): UserLocationState {
  const [coords, setCoords] = useState<LatLng | null>(null)
  const [status, setStatus] = useState<UserLocationState['status']>('idle')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) return
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('unavailable')
      setError('Geolocation unavailable')
      return
    }

    setStatus('pending')
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        })
        setStatus('ready')
        setError(null)
      },
      (err) => {
        setCoords(null)
        setStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable')
        setError(err.message || 'Location denied')
      },
      {
        enableHighAccuracy: false,
        maximumAge: 60_000,
        timeout: 12_000,
      },
    )

    return () => {
      navigator.geolocation.clearWatch(watchId)
    }
  }, [enabled])

  return { coords, status, error }
}
