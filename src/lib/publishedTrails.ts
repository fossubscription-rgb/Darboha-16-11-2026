import type { Lang, Trail } from '../i18n'
import type { PublicPlace } from './publicPlaces'
import { placePath } from './placeUrls'
import { coverPhoto, resolvePhotoDisplayUrl } from '../admin/photos'

const MONTHS_EN = [
  '',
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
  '',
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

function difficultyKey(difficulty: string): Trail['difficultyKey'] {
  const d = difficulty.toLowerCase()
  if (d.includes('easy') || d.includes('سهل')) return 'easy'
  if (d.includes('hard') || d.includes('صعب') || d.includes('difficult')) {
    return 'hard'
  }
  if (d.includes('var') || d.includes('متفاوت')) return 'varies'
  return 'moderate'
}

function seasonLabel(
  from: number | null,
  to: number | null,
  lang: Lang,
): string {
  if (!from || !to) return '—'
  const months = lang === 'ar' ? MONTHS_AR : MONTHS_EN
  if (from === to) return months[from] ?? '—'
  return `${months[from] ?? from}–${months[to] ?? to}`
}

function seasonMonths(from: number | null, to: number | null): number[] {
  if (!from || !to) return []
  const out: number[] = []
  let m = from
  for (let i = 0; i < 12; i++) {
    out.push(m)
    if (m === to) break
    m = m === 12 ? 1 : m + 1
  }
  return out
}

function coverImage(place: PublicPlace): string {
  const cover = coverPhoto(place.photos)
  const url = resolvePhotoDisplayUrl(cover)
  return url?.trim() || '/images/hero.jpg'
}

/** Map a published Supabase place into a marketing trail card. */
export function mapPublishedToTrail(place: PublicPlace, lang: Lang): Trail {
  const name =
    lang === 'ar'
      ? place.nameAr || place.nameEn
      : place.nameEn || place.nameAr
  const blurb =
    lang === 'ar'
      ? place.summaryAr || place.summaryEn
      : place.summaryEn || place.summaryAr
  const distance =
    [
      place.distanceKm?.trim() && `${place.distanceKm.trim()} km`,
      place.durationText?.trim(),
    ]
      .filter(Boolean)
      .join(' · ') || '—'

  return {
    id: place.id,
    slug: place.slug,
    href: placePath(place),
    image: coverImage(place),
    name: name || 'Untitled',
    region: place.region || '—',
    blurb: blurb || '',
    distance,
    difficulty: place.difficulty || '—',
    difficultyKey: difficultyKey(place.difficulty || ''),
    season: seasonLabel(place.seasonFrom, place.seasonTo, lang),
    seasonMonths: seasonMonths(place.seasonFrom, place.seasonTo),
  }
}
