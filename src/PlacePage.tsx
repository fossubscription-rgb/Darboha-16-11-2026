import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { MONTHS, SAFETY_DROPDOWNS } from './admin/constants'
import { resolvePhotoDisplayUrl } from './admin/photos'
import { sortPhotosCoverFirst } from './admin/store'
import type { PlacePhoto, VehicleAccessValue } from './admin/types'
import { type Lang } from './i18n'
import {
  fetchPublishedPlaceByParam,
  type PublicPlace,
  type PublicPlaceSafety,
} from './lib/publicPlaces'
import { isSupabaseConfigured } from './lib/supabase'
import { placePath } from './lib/placeUrls'
import {
  applyDocumentSeo,
  readLangFromUrl,
  writeLangToUrl,
  type SeoLang,
} from './seo'
import { BrandLogo } from './BrandLogo'
import './PlacePage.css'

const LANG_KEY = 'darboha-lang'

const VEHICLE_LABELS: Record<Exclude<VehicleAccessValue, ''>, { en: string; ar: string }> = {
  two_wd: { en: '2WD OK', ar: 'دفع ثنائي مناسب' },
  four_wd: { en: '4WD recommended', ar: 'يُفضَّل دفع رباعي' },
  four_x4_recommended: { en: '4x4 recommended', ar: 'يُفضَّل ٤×٤' },
  other: { en: 'Other / walk-in', ar: 'أخرى / مشياً' },
}

const AMENITY_KIND_LABELS: Record<string, { en: string; ar: string }> = {
  cafe: { en: 'Cafe', ar: 'مقهى' },
  shop: { en: 'Shop', ar: 'متجر' },
  restroom: { en: 'Restroom', ar: 'دورة مياه' },
  water: { en: 'Water', ar: 'ماء' },
  parking: { en: 'Parking', ar: 'موقف' },
  other: { en: 'Amenity', ar: 'مرفق' },
}

function readInitialLang(): Lang {
  const fromUrl = readLangFromUrl()
  if (fromUrl) return fromUrl
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (saved === 'ar' || saved === 'en') return saved
  } catch {
    /* ignore */
  }
  return 'en'
}

function safetyLabel(
  group: keyof typeof SAFETY_DROPDOWNS,
  code: string,
  lang: Lang,
): string {
  const hit = SAFETY_DROPDOWNS[group].find((o) => o.value === code)
  if (!hit) return code || '—'
  if (lang === 'ar') return hit.label
  return hit.label
}

function vehicleLabel(value: VehicleAccessValue, lang: Lang): string {
  if (!value) return '—'
  const hit = VEHICLE_LABELS[value]
  if (!hit) return value
  return lang === 'ar' ? hit.ar : hit.en
}

function applyPlaceSeo(lang: SeoLang, place: PublicPlace): void {
  const name = lang === 'ar' ? place.nameAr || place.nameEn : place.nameEn
  const summary =
    lang === 'ar' ? place.summaryAr || place.summaryEn : place.summaryEn
  const title =
    lang === 'ar'
      ? `${name || 'مكان'} — دربها`
      : `${name || 'Place'} — Darboha`
  const description =
    summary?.trim() ||
    (lang === 'ar'
      ? 'مسار مغامرة موجّه ذاتياً في عُمان — دربها.'
      : 'A self-guided adventure trail in Oman — Darboha.')

  applyDocumentSeo(lang)
  document.title = title

  const path = placePath(place)
  const pageUrl =
    lang === 'ar'
      ? `https://darboha.vercel.app${path}?lang=ar`
      : `https://darboha.vercel.app${path}?lang=en`

  const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
    let el = document.head.querySelector<HTMLMetaElement>(
      `meta[${attr}="${key}"]`,
    )
    if (!el) {
      el = document.createElement('meta')
      el.setAttribute(attr, key)
      document.head.appendChild(el)
    }
    el.setAttribute('content', content)
  }

  setMeta('name', 'description', description)
  setMeta('property', 'og:title', title)
  setMeta('property', 'og:description', description)
  setMeta('property', 'og:url', pageUrl)
  setMeta('name', 'twitter:title', title)
  setMeta('name', 'twitter:description', description)

  let canonical = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  )
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.rel = 'canonical'
    document.head.appendChild(canonical)
  }
  canonical.href = pageUrl

  const cover = place.photos.find((p) => p.isCover) || place.photos[0]
  const coverUrl = resolvePhotoDisplayUrl(cover)
  if (coverUrl) {
    const absolute = coverUrl.startsWith('http')
      ? coverUrl
      : `https://darboha.vercel.app${coverUrl}`
    setMeta('property', 'og:image', absolute)
    setMeta('name', 'twitter:image', absolute)
  }
}

function PhotoCarousel({
  photos,
  lang,
  placeName,
}: {
  photos: PlacePhoto[]
  lang: Lang
  placeName: string
}) {
  const slides = useMemo(
    () =>
      sortPhotosCoverFirst(photos)
        .map((photo) => ({
          photo,
          src: resolvePhotoDisplayUrl(photo),
        }))
        .filter((s): s is { photo: PlacePhoto; src: string } => Boolean(s.src)),
    [photos],
  )
  const [index, setIndex] = useState(0)

  useEffect(() => {
    setIndex(0)
  }, [slides.length, placeName])

  if (slides.length === 0) return null

  const current = slides[Math.min(index, slides.length - 1)]
  const caption =
    lang === 'ar'
      ? current.photo.captionAr || current.photo.captionEn || placeName
      : current.photo.captionEn || current.photo.captionAr || placeName

  function go(delta: number) {
    setIndex((i) => (i + delta + slides.length) % slides.length)
  }

  return (
    <section className="place-carousel" aria-roledescription="carousel">
      <div className="place-carousel-stage">
        <img
          key={current.src}
          src={current.src}
          alt={caption}
          width={1600}
          height={900}
        />
        {slides.length > 1 ? (
          <>
            <button
              type="button"
              className="place-carousel-nav place-carousel-prev"
              onClick={() => go(-1)}
              aria-label={lang === 'ar' ? 'الصورة السابقة' : 'Previous photo'}
            >
              {lang === 'ar' ? '›' : '‹'}
            </button>
            <button
              type="button"
              className="place-carousel-nav place-carousel-next"
              onClick={() => go(1)}
              aria-label={lang === 'ar' ? 'الصورة التالية' : 'Next photo'}
            >
              {lang === 'ar' ? '‹' : '›'}
            </button>
          </>
        ) : null}
      </div>
      {caption ? <p className="place-carousel-caption">{caption}</p> : null}
      {slides.length > 1 ? (
        <div className="place-carousel-dots" role="tablist" aria-label="Photos">
          {slides.map((slide, i) => (
            <button
              key={slide.photo.id || slide.src}
              type="button"
              role="tab"
              aria-selected={i === index}
              className={
                i === index
                  ? 'place-carousel-dot is-active'
                  : 'place-carousel-dot'
              }
              onClick={() => setIndex(i)}
              aria-label={
                lang === 'ar' ? `صورة ${i + 1}` : `Photo ${i + 1}`
              }
            />
          ))}
        </div>
      ) : null}
    </section>
  )
}

function SafetyHighlights({
  safety,
  lang,
}: {
  safety: PublicPlaceSafety
  lang: Lang
}) {
  const notes =
    lang === 'ar'
      ? safety.notesAr || safety.notesEn
      : safety.notesEn || safety.notesAr

  const rows: { label: string; value: string }[] = [
    {
      label: lang === 'ar' ? 'المخاطر' : 'Hazards',
      value: safetyLabel('hazards', safety.hazards, lang),
    },
    {
      label: lang === 'ar' ? 'الحرارة' : 'Heat',
      value: safetyLabel('heat', safety.heat, lang),
    },
    {
      label: lang === 'ar' ? 'الفيضان' : 'Flood',
      value: safetyLabel('flood', safety.flood, lang),
    },
    {
      label: lang === 'ar' ? 'الماء' : 'Water',
      value: safetyLabel('water', safety.water, lang),
    },
    {
      label: lang === 'ar' ? 'الإشارة' : 'Signal',
      value: safetyLabel('signal', safety.signal, lang),
    },
    {
      label: lang === 'ar' ? 'متى لا تذهب' : 'When not to go',
      value: safetyLabel('whenNotToGo', safety.whenNotToGo, lang),
    },
    {
      label: lang === 'ar' ? 'العدة' : 'Kit',
      value: safetyLabel('kit', safety.kit, lang),
    },
  ].filter((r) => r.value && r.value !== '—')

  return (
    <section className="place-section" aria-labelledby="place-safety-title">
      <h2 id="place-safety-title">
        {lang === 'ar' ? 'إشارات السلامة' : 'Safety highlights'}
      </h2>
      {rows.length > 0 ? (
        <dl className="place-detail-grid">
          {rows.map((row) => (
            <div key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {safety.emergencyContacts.trim() ? (
        <p className="place-detail-block">
          <strong>{lang === 'ar' ? 'الطوارئ' : 'Emergency'}</strong>
          <span>{safety.emergencyContacts}</span>
        </p>
      ) : null}
      {safety.nearestClinic.trim() ? (
        <p className="place-detail-block">
          <strong>{lang === 'ar' ? 'أقرب عيادة' : 'Nearest clinic'}</strong>
          {safety.nearestClinicMapsUrl ? (
            <a
              href={safety.nearestClinicMapsUrl}
              target="_blank"
              rel="noreferrer"
            >
              {safety.nearestClinic}
            </a>
          ) : (
            <span>{safety.nearestClinic}</span>
          )}
        </p>
      ) : null}
      {notes.trim() ? <p className="place-notes">{notes}</p> : null}
    </section>
  )
}

export default function PlacePage() {
  const { slugOrId = '' } = useParams<{ slugOrId: string }>()
  const [lang, setLang] = useState<Lang>(readInitialLang)
  const [place, setPlace] = useState<PublicPlace | null>(null)
  const [status, setStatus] = useState<
    'loading' | 'ready' | 'missing' | 'error'
  >('loading')

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!isSupabaseConfigured()) {
        setStatus('missing')
        return
      }
      setStatus('loading')
      try {
        const row = await fetchPublishedPlaceByParam(slugOrId)
        if (cancelled) return
        if (!row) {
          setPlace(null)
          setStatus('missing')
          return
        }
        setPlace(row)
        setStatus('ready')
      } catch {
        if (!cancelled) setStatus('error')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [slugOrId])

  useEffect(() => {
    if (!place) {
      applyDocumentSeo(lang)
      writeLangToUrl(lang)
      return
    }
    applyPlaceSeo(lang, place)
    writeLangToUrl(lang)
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      /* ignore */
    }
  }, [lang, place])

  if (
    status === 'ready' &&
    place?.slug &&
    slugOrId.toLowerCase() === place.id.toLowerCase() &&
    place.slug !== slugOrId
  ) {
    return (
      <Navigate
        to={`${placePath(place)}${lang === 'ar' ? '?lang=ar' : '?lang=en'}`}
        replace
      />
    )
  }

  const name =
    lang === 'ar'
      ? place?.nameAr || place?.nameEn || ''
      : place?.nameEn || place?.nameAr || ''
  const summary =
    lang === 'ar'
      ? place?.summaryAr || place?.summaryEn || ''
      : place?.summaryEn || place?.summaryAr || ''
  const season = (() => {
    if (!place?.seasonFrom || !place?.seasonTo) return '—'
    const a = MONTHS.find((m) => m.value === place.seasonFrom)
    const b = MONTHS.find((m) => m.value === place.seasonTo)
    if (!a || !b) return '—'
    return lang === 'ar' ? `${a.ar} → ${b.ar}` : `${a.en} → ${b.en}`
  })()
  const startPlace =
    lang === 'ar'
      ? place?.startPlaceAr || place?.startPlaceEn || ''
      : place?.startPlaceEn || place?.startPlaceAr || ''
  const endPlace =
    lang === 'ar'
      ? place?.endPlaceAr || place?.endPlaceEn || ''
      : place?.endPlaceEn || place?.endPlaceAr || ''
  const accessNotes =
    lang === 'ar'
      ? place?.accessNotesAr || place?.accessNotesEn || ''
      : place?.accessNotesEn || place?.accessNotesAr || ''
  const trailheadNotes =
    lang === 'ar'
      ? place?.trailheadNotesAr || place?.trailheadNotesEn || ''
      : place?.trailheadNotesEn || place?.trailheadNotesAr || ''
  const amenitiesNotes =
    lang === 'ar'
      ? place?.amenitiesNotesAr || place?.amenitiesNotesEn || ''
      : place?.amenitiesNotesEn || place?.amenitiesNotesAr || ''

  return (
    <div className="place-page" data-lang={lang}>
      <header className="place-topbar">
        <Link
          className="place-brand"
          to={lang === 'ar' ? '/?lang=ar' : '/?lang=en'}
        >
          <BrandLogo
            className="place-brand-logo"
            variant="dark"
            alt="Darboha"
            width={160}
            height={48}
          />
        </Link>
        <div className="place-topbar-actions">
          <Link
            className="place-home-link"
            to={lang === 'ar' ? '/?lang=ar#trails' : '/?lang=en#trails'}
          >
            {lang === 'ar' ? 'المسارات' : 'Trails'}
          </Link>
          <Link
            className="place-home-link"
            to={lang === 'ar' ? '/?lang=ar' : '/?lang=en'}
          >
            {lang === 'ar' ? 'الرئيسية' : 'Home'}
          </Link>
          <button
            type="button"
            className="place-lang"
            onClick={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
          >
            {lang === 'en' ? 'العربية' : 'English'}
          </button>
        </div>
      </header>

      <main className="place-main">
        {status === 'loading' && (
          <p className="place-status">
            {lang === 'ar' ? 'جارٍ التحميل…' : 'Loading…'}
          </p>
        )}

        {status === 'error' && (
          <p className="place-status">
            {lang === 'ar'
              ? 'تعذّر تحميل المكان. حاول لاحقاً.'
              : 'Could not load this place. Try again later.'}
          </p>
        )}

        {status === 'missing' && (
          <div className="place-empty">
            <h1>{lang === 'ar' ? 'المكان غير متاح' : 'Place not found'}</h1>
            <p>
              {lang === 'ar'
                ? 'لا يوجد مكان منشور على هذا الرابط بعد.'
                : 'No published place matches this URL yet.'}
            </p>
            <Link to="/">{lang === 'ar' ? 'العودة للرئيسية' : 'Back home'}</Link>
          </div>
        )}

        {status === 'ready' && place && (
          <article className="place-article">
            <PhotoCarousel
              photos={place.photos}
              lang={lang}
              placeName={name}
            />

            <div className="place-body">
              {place.region ? (
                <p className="place-region">{place.region}</p>
              ) : null}
              <h1>{name || (lang === 'ar' ? 'مكان' : 'Place')}</h1>
              {summary ? <p className="place-summary">{summary}</p> : null}

              <dl className="place-meta">
                <div>
                  <dt>{lang === 'ar' ? 'المسافة' : 'Distance'}</dt>
                  <dd>
                    {place.distanceKm ? `${place.distanceKm} km` : '—'}
                  </dd>
                </div>
                <div>
                  <dt>{lang === 'ar' ? 'الصعوبة' : 'Difficulty'}</dt>
                  <dd>{place.difficulty || '—'}</dd>
                </div>
                <div>
                  <dt>{lang === 'ar' ? 'الموسم' : 'Season'}</dt>
                  <dd>{season}</dd>
                </div>
                {place.durationText ? (
                  <div>
                    <dt>{lang === 'ar' ? 'الوقت' : 'Time'}</dt>
                    <dd>{place.durationText}</dd>
                  </div>
                ) : null}
                {place.fragile ? (
                  <div>
                    <dt>{lang === 'ar' ? 'هشاشة' : 'Fragile land'}</dt>
                    <dd>{lang === 'ar' ? 'نعم — بلطف' : 'Yes — go gently'}</dd>
                  </div>
                ) : null}
              </dl>

              <section
                className="place-section"
                aria-labelledby="place-access-title"
              >
                <h2 id="place-access-title">
                  {lang === 'ar' ? 'الوصول' : 'Access'}
                </h2>
                <dl className="place-detail-grid">
                  <div>
                    <dt>{lang === 'ar' ? 'المركبة' : 'Vehicle'}</dt>
                    <dd>{vehicleLabel(place.vehicleAccess, lang)}</dd>
                  </div>
                  {startPlace ? (
                    <div>
                      <dt>{lang === 'ar' ? 'البداية' : 'Start'}</dt>
                      <dd>
                        {place.startPlaceMapsUrl ? (
                          <a
                            href={place.startPlaceMapsUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {startPlace}
                          </a>
                        ) : (
                          startPlace
                        )}
                      </dd>
                    </div>
                  ) : null}
                  {endPlace ? (
                    <div>
                      <dt>{lang === 'ar' ? 'النهاية' : 'End'}</dt>
                      <dd>
                        {place.endPlaceMapsUrl ? (
                          <a
                            href={place.endPlaceMapsUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {endPlace}
                          </a>
                        ) : (
                          endPlace
                        )}
                      </dd>
                    </div>
                  ) : null}
                </dl>
                {accessNotes.trim() ? (
                  <p className="place-notes">{accessNotes}</p>
                ) : null}
                {trailheadNotes.trim() ? (
                  <p className="place-notes">
                    <strong>
                      {lang === 'ar' ? 'نقطة المسار' : 'Trailhead'}
                    </strong>{' '}
                    {trailheadNotes}
                  </p>
                ) : null}
              </section>

              {(place.nearbyAmenities.length > 0 ||
                amenitiesNotes.trim()) && (
                <section
                  className="place-section"
                  aria-labelledby="place-amenities-title"
                >
                  <h2 id="place-amenities-title">
                    {lang === 'ar' ? 'مرافق قريبة' : 'Nearby amenities'}
                  </h2>
                  {place.nearbyAmenities.length > 0 ? (
                    <ul className="place-amenity-list">
                      {place.nearbyAmenities.map((item) => {
                        const label =
                          lang === 'ar'
                            ? item.nameAr || item.nameEn
                            : item.nameEn || item.nameAr
                        const kind =
                          AMENITY_KIND_LABELS[item.kind] ||
                          AMENITY_KIND_LABELS.other
                        return (
                          <li key={item.id || label}>
                            <span className="place-amenity-kind">
                              {lang === 'ar' ? kind.ar : kind.en}
                            </span>
                            {item.mapsUrl ? (
                              <a
                                href={item.mapsUrl}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {label || '—'}
                              </a>
                            ) : (
                              <span>{label || '—'}</span>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  ) : null}
                  {amenitiesNotes.trim() ? (
                    <p className="place-notes">{amenitiesNotes}</p>
                  ) : null}
                </section>
              )}

              {place.safety ? (
                <SafetyHighlights safety={place.safety} lang={lang} />
              ) : null}

              <p className="place-back">
                <Link
                  to={lang === 'ar' ? '/?lang=ar#trails' : '/?lang=en#trails'}
                >
                  {lang === 'ar'
                    ? '← العودة للمسارات المميزة'
                    : '← Back to featured trails'}
                </Link>
              </p>
            </div>
          </article>
        )}
      </main>
    </div>
  )
}
