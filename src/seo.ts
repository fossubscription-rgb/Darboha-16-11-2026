export type SeoLang = 'en' | 'ar'

export const SITE_ORIGIN = 'https://darboha.vercel.app'
export const SITE_NAME_EN = 'Darboha'
export const SITE_NAME_AR = 'دربها'
export const OG_IMAGE_PATH = '/images/hero.jpg'

export const seoCopy = {
  en: {
    title: 'Darboha — Know the trail. Respect the land.',
    description:
      'Darboha — know the trail, respect the land. Adventure guidance for hikers and travelers exploring Oman with curated, self-guided trails.',
    ogLocale: 'en_US',
  },
  ar: {
    title: 'دربها — لِكُل دربٍ رواية',
    description:
      'دربها — لِكُل دربٍ رواية. إرشاد للمغامرات والمتنزهين لاستكشاف أماكن عُمان البرية بمسارات مختارة وخريطة موجّهة ذاتياً.',
    ogLocale: 'ar_OM',
  },
} as const

function absoluteUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${SITE_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`
}

export function localeUrl(lang: SeoLang): string {
  return lang === 'ar' ? `${SITE_ORIGIN}/?lang=ar` : `${SITE_ORIGIN}/?lang=en`
}

function ensureMeta(
  attr: 'name' | 'property',
  key: string,
  content: string,
): void {
  const selector = `meta[${attr}="${key}"]`
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function ensureLink(rel: string, href: string, hreflang?: string): void {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`
  let el = document.head.querySelector<HTMLLinkElement>(selector)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    if (hreflang) el.setAttribute('hreflang', hreflang)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

/** Sync document lang/dir and crawlable head tags when the UI language changes. */
export function applyDocumentSeo(lang: SeoLang): void {
  const meta = seoCopy[lang]
  const pageUrl = localeUrl(lang)
  const ogImage = absoluteUrl(OG_IMAGE_PATH)

  document.documentElement.lang = lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  document.title = meta.title

  ensureMeta('name', 'description', meta.description)
  ensureMeta('property', 'og:title', meta.title)
  ensureMeta('property', 'og:description', meta.description)
  ensureMeta('property', 'og:url', pageUrl)
  ensureMeta('property', 'og:locale', meta.ogLocale)
  ensureMeta('property', 'og:image', ogImage)
  ensureMeta('name', 'twitter:title', meta.title)
  ensureMeta('name', 'twitter:description', meta.description)
  ensureMeta('name', 'twitter:image', ogImage)

  ensureLink('canonical', pageUrl)
  ensureLink('alternate', localeUrl('en'), 'en')
  ensureLink('alternate', localeUrl('ar'), 'ar')
  ensureLink('alternate', `${SITE_ORIGIN}/`, 'x-default')
}

export function readLangFromUrl(search = window.location.search): SeoLang | null {
  try {
    const value = new URLSearchParams(search).get('lang')
    if (value === 'ar' || value === 'en') return value
  } catch {
    /* ignore */
  }
  return null
}

export function writeLangToUrl(lang: SeoLang): void {
  try {
    const url = new URL(window.location.href)
    url.searchParams.set('lang', lang)
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)
  } catch {
    /* ignore */
  }
}
