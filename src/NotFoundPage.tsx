import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { type Lang } from './i18n'
import {
  applyDocumentSeo,
  readLangFromUrl,
  writeLangToUrl,
  SITE_ORIGIN,
} from './seo'
import './NotFoundPage.css'

const LANG_KEY = 'darboha-lang'

const copy = {
  en: {
    eyebrow: '404 · Off the map',
    title: 'Wrong turn — this trail isn’t mapped.',
    lede: 'That path isn’t on Darboha yet. Head back to base camp, or pick up a curated trail when it’s published.',
    home: 'Home',
    trails: 'Trails',
    hint: 'Know the trail. Respect the land.',
    langToggle: 'العربية',
    langAria: 'Switch to Arabic',
    titleDoc: '404 — Darboha',
    description:
      'Page not found on Darboha. Return home or explore curated Oman trails.',
  },
  ar: {
    eyebrow: '٤٠٤ · خارج الخريطة',
    title: 'منعطف خاطئ — هذا الدرب غير مرسوم.',
    lede: 'هذا المسار ليس على دربها بعد. عُد إلى القاعدة، أو اختر درباً منشوراً عندما يتوفر.',
    home: 'الرئيسية',
    trails: 'الدروب',
    hint: 'لِكُل دربٍ رواية',
    langToggle: 'English',
    langAria: 'التبديل إلى الإنجليزية',
    titleDoc: '٤٠٤ — دربها',
    description:
      'الصفحة غير موجودة على دربها. عد للرئيسية أو استكشف الدروب المختارة.',
  },
} as const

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

export default function NotFoundPage() {
  const [lang, setLang] = useState<Lang>(readInitialLang)
  const t = copy[lang]
  const nextLang: Lang = lang === 'en' ? 'ar' : 'en'

  useEffect(() => {
    applyDocumentSeo(lang)
    document.title = t.titleDoc

    const pageUrl =
      lang === 'ar'
        ? `${SITE_ORIGIN}/404?lang=ar`
        : `${SITE_ORIGIN}/404?lang=en`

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

    setMeta('name', 'description', t.description)
    setMeta('name', 'robots', 'noindex, follow')
    setMeta('property', 'og:title', t.titleDoc)
    setMeta('property', 'og:description', t.description)
    setMeta('property', 'og:url', pageUrl)

    let canonical = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    )
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = pageUrl

    writeLangToUrl(lang)
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      /* ignore */
    }

    return () => {
      setMeta('name', 'robots', 'index, follow')
    }
  }, [lang, t.description, t.titleDoc])

  return (
    <div className="nf-page" data-lang={lang}>
      <div className="nf-glow" aria-hidden="true" />
      <button
        type="button"
        className="nf-lang"
        onClick={() => setLang(nextLang)}
        aria-label={t.langAria}
        lang={nextLang}
      >
        {t.langToggle}
      </button>

      <main className="nf-panel">
        <p className="nf-eyebrow">{t.eyebrow}</p>
        <h1 className="nf-title">{t.title}</h1>
        <p className="nf-lede">{t.lede}</p>
        <div className="nf-actions">
          <Link
            className="nf-btn nf-btn-primary"
            to={lang === 'ar' ? '/?lang=ar' : '/?lang=en'}
          >
            {t.home}
          </Link>
          <Link
            className="nf-btn nf-btn-secondary"
            to={lang === 'ar' ? '/?lang=ar#trails' : '/?lang=en#trails'}
          >
            {t.trails}
          </Link>
        </div>
        <p className="nf-hint" lang={lang === 'ar' ? 'ar' : undefined}>
          {t.hint}
        </p>
      </main>
    </div>
  )
}
