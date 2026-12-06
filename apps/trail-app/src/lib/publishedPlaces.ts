import {
  buildPathFromEnds,
  type FollowTrail,
  type TrailAmenity,
  type TrailPhoto,
  type TrailWaypoint,
} from '../data/trails'
import { pathLengthKm } from './geo'
import { isSupabaseConfigured, supabase } from './supabase'

/**
 * Marketing-safe + map fields only.
 * Never select place_safety, created_by, ownership, or admin notes.
 */
const TRAIL_PLACE_SELECT = [
  'id',
  'slug',
  'name_en',
  'name_ar',
  'summary_en',
  'region',
  'difficulty',
  'season_from',
  'season_to',
  'distance_km',
  'duration_text',
  'photos',
  'start_place_en',
  'start_place_lat',
  'start_place_lng',
  'end_place_en',
  'end_place_lat',
  'end_place_lng',
  'nearby_amenities',
  'updated_at',
].join(', ')

type AmenityRow = {
  id?: string
  kind?: string
  nameEn?: string
  nameAr?: string
  lat?: number | null
  lng?: number | null
  mapsUrl?: string
  placeId?: string
}

type PhotoRow = {
  url?: string
  isCover?: boolean
  captionEn?: string
  captionAr?: string
}

type PlaceRow = {
  id: string
  slug: string | null
  name_en: string
  name_ar: string
  summary_en: string
  region: string
  difficulty: string
  season_from: number | null
  season_to: number | null
  distance_km: string
  duration_text: string
  photos: PhotoRow[] | null
  start_place_en: string
  start_place_lat: number | null
  start_place_lng: number | null
  end_place_en: string
  end_place_lat: number | null
  end_place_lng: number | null
  nearby_amenities: AmenityRow[] | null
  updated_at: string
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function seasonLabel(from: number | null, to: number | null): string {
  if (!from && !to) return 'Season TBD'
  if (from && to) return `${MONTHS[from - 1]}–${MONTHS[to - 1]}`
  if (from) return `From ${MONTHS[from - 1]}`
  return `Until ${MONTHS[(to as number) - 1]}`
}

function mapPhotos(raw: PhotoRow[] | null): TrailPhoto[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((p) => typeof p?.url === 'string' && p.url.startsWith('http'))
    .map((p) => ({
      url: p.url!,
      caption: p.captionEn || p.captionAr || undefined,
      isCover: Boolean(p.isCover),
    }))
}

function mapAmenities(raw: AmenityRow[] | null): TrailAmenity[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(
      (a) =>
        typeof a?.lat === 'number' &&
        typeof a?.lng === 'number' &&
        Number.isFinite(a.lat) &&
        Number.isFinite(a.lng),
    )
    .map((a, i) => ({
      id: a.id || `amenity-${i}`,
      lat: a.lat as number,
      lng: a.lng as number,
      name: (a.nameEn || a.nameAr || a.kind || 'Stop').trim(),
      kind: a.kind || 'other',
      mapsUrl: a.mapsUrl || undefined,
    }))
}

function slugOrId(row: PlaceRow): string {
  const s = row.slug?.trim()
  return s || row.id
}

/**
 * Map a published place into a followable trail when start+end coords exist.
 * Path is a prototype polyline (start → amenity pins → end), not a surveyed GPX.
 */
export function placeRowToFollowTrail(row: PlaceRow): FollowTrail | null {
  const startLat = row.start_place_lat
  const startLng = row.start_place_lng
  const endLat = row.end_place_lat
  const endLng = row.end_place_lng
  if (
    startLat == null ||
    startLng == null ||
    endLat == null ||
    endLng == null ||
    !Number.isFinite(startLat) ||
    !Number.isFinite(startLng) ||
    !Number.isFinite(endLat) ||
    !Number.isFinite(endLng)
  ) {
    return null
  }

  const start = { lat: startLat, lng: startLng }
  const end = { lat: endLat, lng: endLng }
  const amenities = mapAmenities(row.nearby_amenities)
  const path = buildPathFromEnds(
    start,
    end,
    amenities.map((a) => ({ lat: a.lat, lng: a.lng })),
  )
  const measured = pathLengthKm(path)
  const declared = Number.parseFloat(String(row.distance_km).replace(',', '.'))
  const lengthKm =
    Number.isFinite(declared) && declared > 0 ? declared : measured || 1

  const startLabel = row.start_place_en?.trim() || 'Start'
  const endLabel = row.end_place_en?.trim() || 'End'

  const short = (s: string, n = 42) =>
    s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s

  const waypoints: TrailWaypoint[] = [
    {
      id: 'start',
      ...start,
      label: short(startLabel, 36),
      note: startLabel,
      kind: 'start',
    },
    ...amenities.slice(0, 6).map((a) => ({
      id: a.id,
      lat: a.lat,
      lng: a.lng,
      label: short(a.name, 28),
      note: `${a.kind} · ${a.name}`,
      kind: 'amenity' as const,
    })),
    {
      id: 'end',
      ...end,
      label: short(endLabel, 36),
      note: endLabel,
      kind: 'end',
    },
  ]

  return {
    id: row.id,
    slug: slugOrId(row),
    name: row.name_en?.trim() || row.name_ar?.trim() || 'Published place',
    region: row.region?.trim() || 'Oman',
    difficulty: row.difficulty?.trim() || '—',
    lengthKm,
    lengthLabel: row.distance_km?.trim()
      ? `${row.distance_km.trim()} km`
      : `${measured.toFixed(1)} km`,
    durationLabel: row.duration_text?.trim() || 'Time TBD',
    season: seasonLabel(row.season_from, row.season_to),
    blurb:
      row.summary_en?.trim() ||
      'Published place — follow start → pins → end on the map (prototype path).',
    source: 'live',
    path,
    waypoints,
    amenities,
    photos: mapPhotos(row.photos),
    startLabel,
    endLabel,
  }
}

export async function listLiveFollowTrails(): Promise<{
  trails: FollowTrail[]
  error: string | null
  configured: boolean
}> {
  if (!isSupabaseConfigured() || !supabase) {
    return { trails: [], error: null, configured: false }
  }

  const { data, error } = await supabase
    .from('places')
    .select(TRAIL_PLACE_SELECT)
    .eq('status', 'published')
    .order('updated_at', { ascending: false })

  if (error) {
    return {
      trails: [],
      error: error.message || 'Could not load published places',
      configured: true,
    }
  }

  const trails = ((data ?? []) as unknown as PlaceRow[])
    .map(placeRowToFollowTrail)
    .filter((t): t is FollowTrail => Boolean(t))

  return { trails, error: null, configured: true }
}

export async function fetchLiveFollowTrailBySlug(
  slug: string,
): Promise<FollowTrail | null> {
  if (!isSupabaseConfigured() || !supabase || !slug.trim()) return null
  const value = slug.trim()

  const bySlug = await supabase
    .from('places')
    .select(TRAIL_PLACE_SELECT)
    .eq('status', 'published')
    .eq('slug', value)
    .maybeSingle()

  if (bySlug.error) throw bySlug.error
  if (bySlug.data) {
    return placeRowToFollowTrail(bySlug.data as unknown as PlaceRow)
  }

  const uuidLike =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  if (!uuidLike) return null

  const byId = await supabase
    .from('places')
    .select(TRAIL_PLACE_SELECT)
    .eq('status', 'published')
    .eq('id', value)
    .maybeSingle()

  if (byId.error) throw byId.error
  if (!byId.data) return null
  return placeRowToFollowTrail(byId.data as unknown as PlaceRow)
}
