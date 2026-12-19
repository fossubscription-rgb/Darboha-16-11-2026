import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import MarketingApp from './App'
import BrandingPage from './BrandingPage'
import HealthAndSafetyPage from './HealthAndSafetyPage'
import HowItWorksPage from './HowItWorksPage'
import NotFoundPage from './NotFoundPage'
import PlacePage from './PlacePage'
import RoadmapPage from './RoadmapPage'
import TapPage from './TapPage'
import { type Lang } from './i18n'
import { readLangFromUrl } from './seo'

const AdminApp = lazy(() => import('./admin/AdminApp'))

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

function BrandingRoute() {
  const [lang, setLang] = useState<Lang>(readInitialLang)

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.title =
      lang === 'ar' ? 'دربها — لوحة العلامة' : 'Darboha — Brand board'
    try {
      localStorage.setItem(LANG_KEY, lang)
    } catch {
      /* ignore */
    }
  }, [lang])

  return (
    <BrandingPage
      lang={lang}
      onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
    />
  )
}

export default function RootApp() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MarketingApp />} />
        <Route path="/places/:slugOrId" element={<PlacePage />} />
        <Route path="/tap" element={<TapPage />} />
        <Route path="/404" element={<NotFoundPage />} />
        <Route path="/Healthandsafety" element={<HealthAndSafetyPage />} />
        <Route
          path="/healthandsafety"
          element={<Navigate to="/Healthandsafety" replace />}
        />
        <Route
          path="/health-and-safety"
          element={<Navigate to="/Healthandsafety" replace />}
        />
        <Route
          path="/HealthAndSafety"
          element={<Navigate to="/Healthandsafety" replace />}
        />
        <Route path="/Howitworks" element={<HowItWorksPage />} />
        <Route
          path="/howitworks"
          element={<Navigate to="/Howitworks" replace />}
        />
        <Route
          path="/how-it-works"
          element={<Navigate to="/Howitworks" replace />}
        />
        <Route
          path="/HowItWorks"
          element={<Navigate to="/Howitworks" replace />}
        />
        <Route path="/Roadmap" element={<RoadmapPage />} />
        <Route path="/roadmap" element={<Navigate to="/Roadmap" replace />} />
        <Route path="/branding" element={<BrandingRoute />} />
        <Route
          path="/admin/*"
          element={
            <Suspense
              fallback={
                <div
                  style={{
                    minHeight: '100vh',
                    display: 'grid',
                    placeItems: 'center',
                    fontFamily: 'Figtree, sans-serif',
                    color: '#264653',
                  }}
                >
                  Loading admin…
                </div>
              }
            >
              <AdminApp />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
