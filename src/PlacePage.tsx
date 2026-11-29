import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { MONTHS } from './admin/constants'
import { resolvePhotoDisplayUrl } from './admin/photos'
import { type Lang } from './i18n'
import {
  fetchPublishedPlaceByParam,
  type PublicPlace,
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

export default function PlacePage() {
  const { slugOrId = '' } = useParams<{ slugOrId: string }>()
  const [lang, setLang] = useState<Lang>(readInitialLang)
  const [place, setPlace] = useState<PublicPlace | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>(
    'loading',
  )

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

  // Prefer readable slug as canonical URL when visitor used the ID.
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
  const cover =
    place?.photos.find((p) => p.isCover) || place?.photos[0] || null
  const coverSrc = resolvePhotoDisplayUrl(cover)
  const season = (() => {
    if (!place?.seasonFrom || !place?.seasonTo) return '—'
    const a = MONTHS.find((m) => m.value === place.seasonFrom)
    const b = MONTHS.find((m) => m.value === place.seasonTo)
    if (!a || !b) return '—'
    return lang === 'ar' ? `${a.ar} → ${b.ar}` : `${a.en} → ${b.en}`
  })()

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
            {coverSrc && cover ? (
              <figure className="place-hero">
                <img
                  src={coverSrc}
                  alt={
                    lang === 'ar'
                      ? cover.captionAr || name
                      : cover.captionEn || name
                  }
                  width={1600}
                  height={900}
                />
              </figure>
            ) : null}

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
                    {place.distanceKm
                      ? `${place.distanceKm} km`
                      : '—'}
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
              </dl>
            </div>
          </article>
        )}
      </main>
    </div>
  )
}
