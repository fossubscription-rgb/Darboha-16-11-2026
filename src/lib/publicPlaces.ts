import { supabase } from './supabase'
import { isUuidParam, slugifyPlaceName } from './placeUrls'
import { normalizePlacePhotos } from '../admin/photos'
import type { PlacePhoto } from '../admin/types'

/** Marketing-safe published place fields (no safety / ownership). */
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
}

const PUBLIC_PLACE_SELECT =
  'id, slug, name_en, name_ar, summary_en, summary_ar, region, difficulty, season_from, season_to, distance_km, duration_text, photos, updated_at'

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
    .select(PUBLIC_PLACE_SELECT)
    .eq('status', 'published')
    .order('updated_at', { ascending: false })

  if (error) throw error
  return (data ?? []).map((row) => mapPublicPlace(row as PublicPlaceRow))
}

/**
 * Resolve a published place by URL param (slug preferred, UUID ID fallback).
 * Returns null when missing or not published.
 */
export async function fetchPublishedPlaceByParam(
  param: string,
): Promise<PublicPlace | null> {
  if (!supabase || !param.trim()) return null
  const value = param.trim()

  const bySlug = await supabase
    .from('places')
    .select(PUBLIC_PLACE_SELECT)
    .eq('status', 'published')
    .eq('slug', value)
    .maybeSingle()

  if (bySlug.error) throw bySlug.error
  if (bySlug.data) return mapPublicPlace(bySlug.data as PublicPlaceRow)

  if (!isUuidParam(value)) return null

  const byId = await supabase
    .from('places')
    .select(PUBLIC_PLACE_SELECT)
    .eq('status', 'published')
    .eq('id', value)
    .maybeSingle()

  if (byId.error) throw byId.error
  if (!byId.data) return null
  return mapPublicPlace(byId.data as PublicPlaceRow)
}
