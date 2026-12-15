import {
  getPathAssetBySlug,
  normalizeFollowPoints,
} from '../data/pathAssets'
import {
  buildPathFromEnds,
  monthsInSeasonRange,
  type FollowTrail,
  type TrailAmenity,
  type TrailPhoto,
  type TrailWaypoint,
} from '../data/trails'
import { pathLengthKm } from './geo'
import { inferTripType } from './homeRanking'
import { isSupabaseConfigured, supabase } from './supabase'

/**
 * Marketing-safe + map fields only.
 * Never select place_safety, created_by, ownership, or admin notes.
 * follow_path / follow_path_meta are public geometry for published places.
 */
const TRAIL_PLACE_SELECT = [
  'id',
  'slug',
  'name_en',
  'name_ar',
  'summary_en',
  'summary_ar',
  'region',
  'difficulty',
  'season_from',
  'season_to',
  'distance_km',
  'duration_text',
  'photos',
  'start_place_en',
  'start_place_ar',
  'start_place_lat',
  'start_place_lng',
  'end_place_en',
  'end_place_ar',
  'end_place_lat',
  'end_place_lng',
  'nearby_amenities',
  'follow_path',
  'follow_path_meta',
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
  summary_ar: string
  region: string
  difficulty: string
  season_from: number | null
  season_to: number | null
  distance_km: string
  duration_text: string
  photos: PhotoRow[] | null
  start_place_en: string
  start_place_ar: string
  start_place_lat: number | null
  start_place_lng: number | null
  end_place_en: string
  end_place_ar: string
  end_place_lat: number | null
  end_place_lng: number | null
  nearby_amenities: AmenityRow[] | null
  follow_path: unknown
  follow_path_meta: unknown
  updated_at: string
}

const MONTHS_EN = [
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

const MONTHS_AR = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
]

function seasonLabel(
  from: number | null,
  to: number | null,
  months: string[],
): string {
  if (!from && !to) return '—'
  if (from && to) return `${months[from - 1]}–${months[to - 1]}`
  if (from) return months[from - 1]
  return months[(to as number) - 1]
}

function mapPhotos(raw: PhotoRow[] | null): TrailPhoto[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((p) => typeof p?.url === 'string' && p.url.startsWith('http'))
    .map((p) => ({
      url: p.url!,
      caption: p.captionEn || undefined,
      captionAr: p.captionAr || undefined,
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
      nameAr: (a.nameAr || a.nameEn || a.kind || '').trim() || undefined,
      kind: a.kind || 'other',
      mapsUrl: a.mapsUrl || undefined,
    }))
}

function slugOrId(row: PlaceRow): string {
  const s = row.slug?.trim()
  return s || row.id
}

function difficultyKey(raw: string): string {
  const v = raw.trim().toLowerCase()
  if (v.includes('easy') || v.includes('سهل')) return 'easy'
  if (v.includes('moderate') || v.includes('متوسط')) return 'moderate'
  if (v.includes('hard') || v.includes('صعب')) return 'hard'
  if (v.includes('expert') || v.includes('خبير')) return 'expert'
  return v || 'varies'
}

function resolveFollowPath(
  row: PlaceRow,
): { path: FollowTrail['path']; pathKind: NonNullable<FollowTrail['pathKind']> } {
  const fromDb = normalizeFollowPoints(row.follow_path)
  if (fromDb) return { path: fromDb, pathKind: 'detailed' }

  const asset = getPathAssetBySlug(slugOrId(row))
  const fromAsset = asset ? normalizeFollowPoints(asset.points) : null
  if (fromAsset) return { path: fromAsset, pathKind: 'detailed' }

  const start = {
    lat: row.start_place_lat as number,
    lng: row.start_place_lng as number,
  }
  const end = {
    lat: row.end_place_lat as number,
    lng: row.end_place_lng as number,
  }
  const amenities = mapAmenities(row.nearby_amenities)
  return {
    path: buildPathFromEnds(
      start,
      end,
      amenities.map((a) => ({ lat: a.lat, lng: a.lng })),
    ),
    pathKind: 'ends',
  }
}

/**
 * Map a published place into a followable trail when start+end coords exist.
 * Prefers dense follow_path (DB or slug asset); falls back to start → amenities → end.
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
  const { path, pathKind } = resolveFollowPath(row)
  const measured = pathLengthKm(path)
  const declared = Number.parseFloat(String(row.distance_km).replace(',', '.'))
  const lengthKm =
    Number.isFinite(declared) && declared > 0 ? declared : measured || 1

  const startLabel = row.start_place_en?.trim() || 'Start'
  const startLabelAr = row.start_place_ar?.trim() || startLabel
  const endLabel = row.end_place_en?.trim() || 'End'
  const endLabelAr = row.end_place_ar?.trim() || endLabel
  const difficulty = row.difficulty?.trim() || '—'

  const short = (s: string, n = 42) =>
    s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s

  const waypoints: TrailWaypoint[] = [
    {
      id: 'start',
      ...start,
      label: short(startLabel, 36),
      labelAr: short(startLabelAr, 36),
      note: startLabel,
      noteAr: startLabelAr,
      kind: 'start',
    },
    ...amenities.slice(0, 6).map((a) => ({
      id: a.id,
      lat: a.lat,
      lng: a.lng,
      label: short(a.name, 28),
      labelAr: short(a.nameAr || a.name, 28),
      note: `${a.kind} · ${a.name}`,
      noteAr: `${a.kind} · ${a.nameAr || a.name}`,
      kind: 'amenity' as const,
    })),
    {
      id: 'end',
      ...end,
      label: short(endLabel, 36),
      labelAr: short(endLabelAr, 36),
      note: endLabel,
      noteAr: endLabelAr,
      kind: 'end',
    },
  ]

  const draft: FollowTrail = {
    id: row.id,
    slug: slugOrId(row),
    name: row.name_en?.trim() || row.name_ar?.trim() || 'Published place',
    nameAr: row.name_ar?.trim() || row.name_en?.trim() || 'مكان منشور',
    region: row.region?.trim() || 'Oman',
    regionAr: row.region?.trim() || 'عُمان',
    difficulty,
    difficultyKey: difficultyKey(difficulty),
    lengthKm,
    lengthLabel: row.distance_km?.trim()
      ? `${row.distance_km.trim()} km`
      : `${measured.toFixed(1)} km`,
    durationLabel: row.duration_text?.trim() || 'Time TBD',
    durationLabelAr: row.duration_text?.trim() || 'الوقت لاحقاً',
    season: seasonLabel(row.season_from, row.season_to, MONTHS_EN),
    seasonAr: seasonLabel(row.season_from, row.season_to, MONTHS_AR),
    seasonMonths: monthsInSeasonRange(row.season_from, row.season_to),
    blurb:
      row.summary_en?.trim() ||
      'Published place — follow the map path (prototype).',
    blurbAr:
      row.summary_ar?.trim() ||
      'مكان منشور — تابع المسار على الخريطة (نموذج أولي).',
    source: 'live',
    path,
    pathKind,
    waypoints,
    amenities,
    photos: mapPhotos(row.photos),
    startLabel,
    startLabelAr,
    endLabel,
    endLabelAr,
  }
  draft.tripType = inferTripType(draft)
  return draft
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
