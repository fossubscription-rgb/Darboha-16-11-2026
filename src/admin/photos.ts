import { supabase } from '../lib/supabase'
import type { Place, PlacePhoto } from './types'

export const PLACE_PHOTOS_BUCKET = 'place-photos'

/** True when a stored URL cannot load outside the uploader's browser session. */
export function isUnusablePhotoUrl(url: string | undefined | null): boolean {
  if (!url?.trim()) return true
  const value = url.trim()
  return value.startsWith('blob:') || value.startsWith('filesystem:')
}

/** Prefer http(s) URL; rebuild from storage path when needed. */
export function resolvePhotoDisplayUrl(
  photo: Pick<PlacePhoto, 'url' | 'path'> | null | undefined,
): string | null {
  if (!photo) return null
  const direct = photo.url?.trim() || ''
  if (direct && !isUnusablePhotoUrl(direct)) return direct
  const path = photo.path?.trim()
  if (!path || !supabase) return null
  const { data } = supabase.storage.from(PLACE_PHOTOS_BUCKET).getPublicUrl(path)
  return data.publicUrl || null
}

export function coverPhoto(
  photos: PlacePhoto[] | undefined | null,
): PlacePhoto | null {
  if (!photos?.length) return null
  return photos.find((p) => p.isCover) || photos[0] || null
}

export function normalizePlacePhoto(photo: PlacePhoto): PlacePhoto {
  const path = photo.path?.trim() || undefined
  const resolved = resolvePhotoDisplayUrl({ url: photo.url, path })
  return {
    ...photo,
    path,
    url: resolved || (isUnusablePhotoUrl(photo.url) ? '' : photo.url?.trim() || ''),
  }
}

export function normalizePlacePhotos(photos: PlacePhoto[] | null | undefined): PlacePhoto[] {
  if (!Array.isArray(photos)) return []
  return photos.map(normalizePlacePhoto)
}

function extensionFor(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase()
  if (fromName && /^[a-z0-9]+$/.test(fromName) && fromName.length <= 5) {
    return fromName === 'jpeg' ? 'jpg' : fromName
  }
  const mime = file.type.toLowerCase()
  if (mime.includes('png')) return 'png'
  if (mime.includes('webp')) return 'webp'
  if (mime.includes('gif')) return 'gif'
  if (mime.includes('heic')) return 'heic'
  if (mime.includes('heif')) return 'heif'
  return 'jpg'
}

export async function uploadPlacePhotoFile(
  placeId: string,
  file: File,
): Promise<PlacePhoto> {
  if (!supabase) throw new Error('Supabase is not configured')
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files can be uploaded')
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Each photo must be 5 MB or smaller')
  }

  const id = `ph-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const path = `${placeId}/${id}.${extensionFor(file)}`
  const { error } = await supabase.storage.from(PLACE_PHOTOS_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || 'image/jpeg',
  })
  if (error) throw error

  const { data } = supabase.storage.from(PLACE_PHOTOS_BUCKET).getPublicUrl(path)
  return {
    id,
    path,
    url: data.publicUrl,
    isCover: false,
    captionEn: '',
    captionAr: '',
  }
}

export async function deletePlacePhotoObject(path: string | undefined | null) {
  if (!path?.trim() || !supabase) return
  const { error } = await supabase.storage
    .from(PLACE_PHOTOS_BUCKET)
    .remove([path.trim()])
  if (error) {
    // Non-fatal: place row can still drop the photo metadata.
    console.warn('place photo storage delete failed', error.message)
  }
}

export function placeHasVisibleCover(place: Pick<Place, 'photos'>): boolean {
  const cover = coverPhoto(place.photos)
  return Boolean(resolvePhotoDisplayUrl(cover))
}
