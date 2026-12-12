import { useEffect, useState } from 'react'
import { STUB_TRAILS, type FollowTrail } from '../data/trails'
import { listLiveFollowTrails } from '../lib/publishedPlaces'

export type CatalogState = {
  trails: FollowTrail[]
  liveCount: number
  loading: boolean
  liveError: string | null
  supabaseConfigured: boolean
}

export function useTrailCatalog(): CatalogState {
  const [live, setLive] = useState<FollowTrail[]>([])
  const [loading, setLoading] = useState(true)
  const [liveError, setLiveError] = useState<string | null>(null)
  const [supabaseConfigured, setConfigured] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void listLiveFollowTrails()
      .then((res) => {
        if (cancelled) return
        setConfigured(res.configured)
        setLiveError(res.error)
        setLive(res.trails)
      })
      .catch((err) => {
        if (cancelled) return
        setConfigured(true)
        setLiveError(err instanceof Error ? err.message : 'Load failed')
        setLive([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const stubSlugs = new Set(STUB_TRAILS.map((t) => t.slug))
  const liveUnique = live.filter((t) => !stubSlugs.has(t.slug))
  const trails = [...liveUnique, ...STUB_TRAILS]

  return {
    trails,
    liveCount: liveUnique.length,
    loading,
    liveError,
    supabaseConfigured,
  }
}

export function findTrailInList(
  trails: FollowTrail[],
  slug: string,
): FollowTrail | undefined {
  return trails.find((t) => t.slug === slug || t.id === slug)
}
