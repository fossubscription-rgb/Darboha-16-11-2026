import { supabase } from './supabase'
import { isUuidParam, slugifyPlaceName } from './placeUrls'
import { normalizePlacePhotos } from '../admin/photos'
import type {
  PlaceAmenity,
  PlacePhoto,
  VehicleAccessValue,
} from '../admin/types'

/** Public safety highlights (marketing-safe; published places only). */
export type PublicPlaceSafety = {
  hazards: string
  heat: string
  flood: string
  water: string
  signal: string
  whenNotToGo: string
  kit: string
  emergencyContacts: string
  nearestClinic: string
  nearestClinicMapsUrl: string
  notesEn: string
  notesAr: string
}

/** Marketing-safe published place fields (no ownership / DA notes). */
export type PublicPlace = {
  id: string
  slug: string | null
  nameEn: string
  nameAr: string
  summaryEn: string
  summaryAr: string
  region: string
  difficulty: string
  seasonFrom: number | null
  seasonTo: number | null
  distanceKm: string
  durationText: string
  photos: PlacePhoto[]
  updatedAt: string
  fragile: boolean
  vehicleAccess: VehicleAccessValue
  accessNotesEn: string
  accessNotesAr: string
  trailheadNotesEn: string
  trailheadNotesAr: string
  startPlaceEn: string
  startPlaceAr: string
  endPlaceEn: string
  endPlaceAr: string
  startPlaceMapsUrl: string
  endPlaceMapsUrl: string
  nearbyAmenities: PlaceAmenity[]
  amenitiesNotesEn: string
  amenitiesNotesAr: string
  safety: PublicPlaceSafety | null
}

type PublicSafetyRow = {
  hazards: string | null
  heat: string | null
  flood: string | null
  water: string | null
  signal: string | null
  when_not_to_go: string | null
  kit: string | null
  emergency_contacts: string | null
  nearest_clinic: string | null
  nearest_clinic_maps_url: string | null
  notes_en: string | null
  notes_ar: string | null
}

type PublicPlaceRow = {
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
  photos: PlacePhoto[] | null
  updated_at: string
  fragile: boolean | null
  vehicle_access: VehicleAccessValue | null
  access_notes_en: string | null
  access_notes_ar: string | null
  trailhead_notes_en: string | null
  trailhead_notes_ar: string | null
  start_place_en: string | null
  start_place_ar: string | null
  end_place_en: string | null
  end_place_ar: string | null
  start_place_maps_url: string | null
  end_place_maps_url: string | null
  nearby_amenities: PlaceAmenity[] | null
  amenities_notes_en: string | null
  amenities_notes_ar: string | null
  place_safety?: PublicSafetyRow | PublicSafetyRow[] | null
}

const PUBLIC_PLACE_LIST_SELECT =
  'id, slug, name_en, name_ar, summary_en, summary_ar, region, difficulty, season_from, season_to, distance_km, duration_text, photos, updated_at, fragile'

const PUBLIC_PLACE_DETAIL_SELECT = `${PUBLIC_PLACE_LIST_SELECT}, vehicle_access, access_notes_en, access_notes_ar, trailhead_notes_en, trailhead_notes_ar, start_place_en, start_place_ar, end_place_en, end_place_ar, start_place_maps_url, end_place_maps_url, nearby_amenities, amenities_notes_en, amenities_notes_ar, place_safety(hazards, heat, flood, water, signal, when_not_to_go, kit, emergency_contacts, nearest_clinic, nearest_clinic_maps_url, notes_en, notes_ar)`

function mapAmenities(raw: PlaceAmenity[] | null | undefined): PlaceAmenity[] {
  if (!Array.isArray(raw)) return []
  return raw.map((item) => ({
    id: item.id || crypto.randomUUID(),
    kind: item.kind || 'other',
    nameEn: item.nameEn || '',
    nameAr: item.nameAr || '',
    placeId: item.placeId || '',
    lat: typeof item.lat === 'number' ? item.lat : null,
    lng: typeof item.lng === 'number' ? item.lng : null,
    mapsUrl: item.mapsUrl || '',
    notesEn: item.notesEn,
    notesAr: item.notesAr,
  }))
}

function mapSafety(
  raw: PublicSafetyRow | PublicSafetyRow[] | null | undefined,
): PublicPlaceSafety | null {
  const row = Array.isArray(raw) ? raw[0] : raw
  if (!row) return null
  return {
    hazards: row.hazards ?? '',
    heat: row.heat ?? '',
    flood: row.flood ?? '',
    water: row.water ?? '',
    signal: row.signal ?? '',
    whenNotToGo: row.when_not_to_go ?? '',
    kit: row.kit ?? '',
    emergencyContacts: row.emergency_contacts ?? '',
    nearestClinic: row.nearest_clinic ?? '',
    nearestClinicMapsUrl: row.nearest_clinic_maps_url ?? '',
    notesEn: row.notes_en ?? '',
    notesAr: row.notes_ar ?? '',
  }
}

function mapPublicPlace(row: PublicPlaceRow): PublicPlace {
  return {
    id: row.id,
    slug: row.slug?.trim() || null,
    nameEn: row.name_en ?? '',
    nameAr: row.name_ar ?? '',
    summaryEn: row.summary_en ?? '',
    summaryAr: row.summary_ar ?? '',
    region: row.region ?? '',
    difficulty: row.difficulty ?? '',
    seasonFrom: row.season_from,
    seasonTo: row.season_to,
    distanceKm: row.distance_km ?? '',
    durationText: row.duration_text ?? '',
    photos: normalizePlacePhotos(Array.isArray(row.photos) ? row.photos : []),
    updatedAt: row.updated_at,
    fragile: Boolean(row.fragile),
    vehicleAccess: row.vehicle_access ?? '',
    accessNotesEn: row.access_notes_en ?? '',
    accessNotesAr: row.access_notes_ar ?? '',
    trailheadNotesEn: row.trailhead_notes_en ?? '',
    trailheadNotesAr: row.trailhead_notes_ar ?? '',
    startPlaceEn: row.start_place_en ?? '',
    startPlaceAr: row.start_place_ar ?? '',
    endPlaceEn: row.end_place_en ?? '',
    endPlaceAr: row.end_place_ar ?? '',
    startPlaceMapsUrl: row.start_place_maps_url ?? '',
    endPlaceMapsUrl: row.end_place_maps_url ?? '',
    nearbyAmenities: mapAmenities(row.nearby_amenities),
    amenitiesNotesEn: row.amenities_notes_en ?? '',
    amenitiesNotesAr: row.amenities_notes_ar ?? '',
    safety: mapSafety(row.place_safety),
  }
}

/**
 * Resolve slug for admin saves.
 * Prefer English name; keep an existing slug once the place is published
 * (stable canonical URL). Fall back to null → `/places/:id`.
 */
export function ensurePlaceSlug(fields: {
  id: string
  slug?: string | null
  nameEn: string
  status?: string
}): string | null {
  const existing = fields.slug?.trim() || null
  const fromName = slugifyPlaceName(fields.nameEn) || null
  if (fields.status === 'published' && existing) return existing
  return fromName || existing
}

export async function listPublishedPlacesForSitemap(): Promise<
  { id: string; slug: string | null; nameEn: string }[]
> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('places')
    .select('id, slug, name_en')
    .eq('status', 'published')
    .order('updated_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((row) => ({
    id: row.id as string,
    slug: (row.slug as string | null)?.trim() || null,
    nameEn: (row.name_en as string) ?? '',
  }))
}

/**
 * Marketing homepage catalogue: every place with status=published.
 * Uses direct table select (RLS `places_select_published_public`) so slug
 * and updated_at stay available — not a separate “featured” flag.
 */
export async function listPublishedPlaces(): Promise<PublicPlace[]> {
  if (!supabase) return []

  const { data, error } = await supabase
    .from('places')
    .select(PUBLIC_PLACE_LIST_SELECT)
    .eq('status', 'published')
    .order('updated_at', { ascending: false })

  if (error) throw error
  return (data ?? []).map((row) =>
    mapPublicPlace(row as PublicPlaceRow),
  )
}

/**
 * Resolve a published place by URL param (slug preferred, UUID ID fallback).
 * Returns null when missing or not published. Includes access + safety.
 */
export async function fetchPublishedPlaceByParam(
  param: string,
): Promise<PublicPlace | null> {
  if (!supabase || !param.trim()) return null
  const value = param.trim()

  const bySlug = await supabase
    .from('places')
    .select(PUBLIC_PLACE_DETAIL_SELECT)
    .eq('status', 'published')
    .eq('slug', value)
    .maybeSingle()

  if (bySlug.error) throw bySlug.error
  if (bySlug.data) return mapPublicPlace(bySlug.data as PublicPlaceRow)

  if (!isUuidParam(value)) return null

  const byId = await supabase
    .from('places')
    .select(PUBLIC_PLACE_DETAIL_SELECT)
    .eq('status', 'published')
    .eq('id', value)
    .maybeSingle()

  if (byId.error) throw byId.error
  if (!byId.data) return null
  return mapPublicPlace(byId.data as PublicPlaceRow)
}
