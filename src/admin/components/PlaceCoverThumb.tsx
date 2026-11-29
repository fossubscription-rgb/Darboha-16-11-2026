import { useState } from 'react'
import type { Place, PlacePhoto } from '../types'
import {
  coverPhoto,
  isUnusablePhotoUrl,
  resolvePhotoDisplayUrl,
} from '../photos'

type Size = 'sm' | 'md' | 'lg'

const SIZE_PX: Record<Size, number> = {
  sm: 44,
  md: 72,
  lg: 120,
}

function Placeholder({
  label,
  size,
  tall,
}: {
  label: string
  size: number
  tall?: boolean
}) {
  return (
    <div
      className="admin-photo-thumb is-empty"
      style={{ width: size, height: tall ? Math.round(size * 0.75) : size }}
      title={label}
      aria-label={label}
    >
      <span>{label}</span>
    </div>
  )
}

export function PlacePhotoPreview({
  photo,
  alt,
  size = 'md',
  className = '',
}: {
  photo: PlacePhoto | null | undefined
  alt?: string
  size?: Size
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const px = SIZE_PX[size]
  const src = resolvePhotoDisplayUrl(photo)

  if (!photo) {
    return <Placeholder label="No photo" size={px} />
  }
  if (!src || failed) {
    return (
      <Placeholder
        label={
          isUnusablePhotoUrl(photo.url) || !photo.url?.trim()
            ? 'Re-upload'
            : 'Missing'
        }
        size={px}
      />
    )
  }

  return (
    <img
      className={`admin-photo-thumb ${className}`.trim()}
      src={src}
      alt={alt || photo.captionEn || 'Place photo'}
      width={px}
      height={px}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      style={{ width: px, height: px }}
    />
  )
}

/** Cover thumbnail for Drafts / place list rows. */
export function PlaceCoverThumb({
  place,
  size = 'sm',
}: {
  place: Pick<Place, 'photos' | 'nameEn'>
  size?: Size
}) {
  const cover = coverPhoto(place.photos)
  return (
    <PlacePhotoPreview
      photo={cover}
      alt={cover?.captionEn || `${place.nameEn || 'Place'} cover`}
      size={size}
    />
  )
}

/** Larger preview used inside the Photos tab grid. */
export function PlacePhotoCardImage({
  photo,
}: {
  photo: PlacePhoto
}) {
  const [failed, setFailed] = useState(false)
  const src = resolvePhotoDisplayUrl(photo)

  if (!src || failed) {
    return (
      <div className="admin-photo-frame is-empty" title="Photo missing — re-upload">
        <span>Photo missing — re-upload</span>
      </div>
    )
  }

  return (
    <div className="admin-photo-frame">
      <img
        src={src}
        alt={photo.captionEn || 'Place photo'}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    </div>
  )
}
