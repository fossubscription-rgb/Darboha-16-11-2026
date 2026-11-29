import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { type Lang } from './i18n'
import {
  applyDocumentSeo,
  readLangFromUrl,
  writeLangToUrl,
  SITE_ORIGIN,
} from './seo'
import { BrandLogo } from './BrandLogo'
import './TapPage.css'

const LANG_KEY = 'darboha-lang'

const copy = {
  en: {
    status: 'Scanned via NFC',
    brand: 'Darboha',
    brandAr: 'دربها',
    pick: 'Pick where to go.',
    home: 'Home',
    trails: 'Trails',
    safety: 'Safety',
    how: 'How it works',
    waitlist: 'Join waitlist',
    openSite: 'Open full site',
    langToggle: 'العربية',
    langAria: 'Switch to Arabic',
    titleDoc: 'Darboha · دربها — Tap',
    description:
      'NFC landing for Darboha — open the site, explore trails, or join the waitlist.',
  },
  ar: {
    status: 'تم المسح عبر NFC',
    brand: 'دربها',
    brandAr: 'Darboha',
    pick: 'اختر وجهتك.',
    home: 'الرئيسية',
    trails: 'الدروب',
    safety: 'السلامة',
    how: 'كيف يعمل',
    waitlist: 'قائمة الانتظار',
    openSite: 'افتح الموقع كاملاً',
    langToggle: 'English',
    langAria: 'التبديل إلى الإنجليزية',
    titleDoc: 'دربها · Darboha — Tap',
    description:
      'صفحة NFC لدربها — افتح الموقع، استكشف الدروب، أو انضم لقائمة الانتظار.',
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

function IconHome() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 3.2 3.5 10.2v9.3h5.4v-5.5h6.2v5.5h5.4v-9.3L12 3.2Z"
      />
    </svg>
  )
}

function IconPin() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2.5c-3.7 0-6.7 3-6.7 6.7 0 4.7 5.4 10.8 6.2 11.7a.7.7 0 0 0 1 0c.8-.9 6.2-7 6.2-11.7 0-3.7-3-6.7-6.7-6.7Zm0 9.2a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z"
      />
    </svg>
  )
}

function IconShield() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2.4 4.5 5.2v6.1c0 4.7 3.1 9 7.5 10.3 4.4-1.3 7.5-5.6 7.5-10.3V5.2L12 2.4Zm0 3.1 5.2 1.9v4c0 3.4-2.1 6.5-5.2 7.7-3.1-1.2-5.2-4.3-5.2-7.7v-4L12 5.5Z"
      />
    </svg>
  )
}

function IconMap() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M14.6 3.2 9.4 5.1 3.8 3.3v15.7l5.6 1.8 5.2-1.9 5.6 1.8V5.1l-5.6-1.9Zm.2 2.2 3.4 1.1v11.2l-3.4-1.1V5.4Zm-1.6.4v11.3l-3.6 1.3V7.1l3.6-1.3ZM5.4 5.7l3.4 1.1v11.3L5.4 17V5.7Z"
      />
    </svg>
  )
}

function IconBell() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 3.2a5.4 5.4 0 0 0-5.4 5.4v2.4c0 .9-.3 1.8-.8 2.5l-1.1 1.5h14.6l-1.1-1.5a4.6 4.6 0 0 1-.8-2.5V8.6A5.4 5.4 0 0 0 12 3.2Zm-2.3 13.6a2.3 2.3 0 0 0 4.6 0H9.7Z"
      />
    </svg>
  )
}

export default function TapPage() {
  const [lang, setLang] = useState<Lang>(readInitialLang)
  const t = copy[lang]
  const nextLang: Lang = lang === 'en' ? 'ar' : 'en'
  const homeTo = lang === 'ar' ? '/?lang=ar' : '/?lang=en'
  const hash = (id: string) =>
    lang === 'ar' ? `/?lang=ar#${id}` : `/?lang=en#${id}`

  useEffect(() => {
    applyDocumentSeo(lang)
    document.title = t.titleDoc
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', '#264653')

    const pageUrl =
      lang === 'ar'
        ? `${SITE_ORIGIN}/tap?lang=ar`
        : `${SITE_ORIGIN}/tap?lang=en`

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
  }, [lang, t.description, t.titleDoc])

  const safetyTo =
    lang === 'ar' ? '/Healthandsafety?lang=ar' : '/Healthandsafety?lang=en'
  const howTo = lang === 'ar' ? '/Howitworks?lang=ar' : '/Howitworks?lang=en'

  const links = [
    { to: homeTo, label: t.home, icon: <IconHome /> },
    { to: hash('trails'), label: t.trails, icon: <IconPin /> },
    { to: safetyTo, label: t.safety, icon: <IconShield /> },
    { to: howTo, label: t.how, icon: <IconMap /> },
  ]

  return (
    <div className="tap-page" data-lang={lang}>
      <button
        type="button"
        className="tap-lang"
        onClick={() => setLang(nextLang)}
        aria-label={t.langAria}
        lang={nextLang}
      >
        {t.langToggle}
      </button>

      <main className="tap-stack">
        <p className="tap-status">
          <span className="tap-status-dot" aria-hidden="true" />
          {t.status}
        </p>

        <section className="tap-card" aria-label="Darboha NFC">
          <BrandLogo
            className="tap-logo"
            variant="light"
            alt=""
            width={96}
            height={96}
          />
          <h1 className="tap-brand">{t.brand}</h1>
          <p className="tap-brand-ar" lang={lang === 'en' ? 'ar' : 'en'}>
            {t.brandAr}
          </p>
          <p className="tap-pick" id="tap-pick">
            {t.pick}
          </p>

          <div className="tap-links">
            {links.map((item) => (
              <Link key={item.label} className="tap-link" to={item.to}>
                <span className="tap-link-icon">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
            <Link className="tap-link tap-link-primary" to={hash('waitlist')}>
              <span className="tap-link-icon">
                <IconBell />
              </span>
              <span>{t.waitlist}</span>
            </Link>
          </div>
        </section>

        <Link className="tap-open" to={homeTo}>
          {t.openSite}
        </Link>
      </main>
    </div>
  )
}
