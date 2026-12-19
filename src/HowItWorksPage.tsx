import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BrandLogo } from './BrandLogo'
import { TrailMapVisual } from './TrailMapVisual'
import { type Lang } from './i18n'
import {
  applyDocumentSeo,
  readLangFromUrl,
  writeLangToUrl,
  SITE_ORIGIN,
} from './seo'
import './MarketingSubpage.css'
import './TrailMapVisual.css'

const LANG_KEY = 'darboha-lang'

const copy = {
  en: {
    titleDoc: 'How it works — Darboha',
    description:
      'How Darboha works: choose a curated Oman trail, prep with safety notes, then follow a self-guided in-app map — without a tour shop.',
    eyebrow: 'How it works',
    title: 'Map-guided hiking — without a tour shop.',
    lede: 'Darboha is a safety-and-guidance companion for travelers and hikers in Oman. Choose a curated trail, prepare with clear notes, then walk at your own pace with an in-app map — self-guided travel, not a packaged tour.',
    home: 'Home',
    safety: 'Health & Safety',
    waitlist: 'Join waitlist',
    langToggle: 'العربية',
    langAria: 'Switch to Arabic',
    idea: {
      title: 'The idea',
      lede: 'Most visitors want the story of the land — not a hard sell. We curate fewer trails, write them carefully, and put preparation first.',
      items: [
        {
          title: 'Curated, not endless',
          body: 'A focused Oman set with distance, difficulty, and season — not a giant catalog that dumps risk on you.',
        },
        {
          title: 'Self-guided travel',
          body: 'Follow the route on an in-app map without hiring a guide for every step. You still own the decisions on the day.',
        },
        {
          title: 'Safety built in',
          body: 'Hazards, heat, flood cues, water, signal, kit, and “when not to go” travel with the trail — cleared before publish.',
        },
        {
          title: 'Leave softer footprints',
          body: 'Eco habits sit beside navigation tips: pack out, protect falaj water, stay on paths, give wildlife space.',
        },
      ],
    },
    steps: {
      title: 'Four steps on the trail',
      lede: 'A simple flow — the same shape strong self-guided products use: before, during, and after — tuned for Oman adventure.',
      items: [
        {
          num: '1',
          title: 'Choose a trail',
          body: 'Browse published places when they go live. Filter by difficulty and season. Open the public place page for the full picture.',
        },
        {
          num: '2',
          title: 'Prep with care',
          body: 'Read safety notes, packing cues, access notes, and Leave No Trace reminders before you leave the car or village.',
        },
        {
          num: '3',
          title: 'Follow the map',
          body: 'Walk with the in-app map as your guide at your own pace. No tour shop checkout — just the route and the notes you need.',
        },
        {
          num: '4',
          title: 'Come back wiser',
          body: 'Return with a cleaner habit: what worked, what the land asked of you, and which season to try next.',
        },
      ],
    },
    card: {
      title: 'What’s on a trail card',
      lede: 'When a place is published, expect the details that change a day — not marketing fluff.',
      items: [
        {
          title: 'Basics',
          body: 'Name (EN/AR), region, summary, distance, estimated time, start and end.',
        },
        {
          title: 'Difficulty & season',
          body: 'Honest grading and a month range so cool-season ridges are not sold as summer strolls.',
        },
        {
          title: 'Access',
          body: 'Vehicle notes (including 4WD where it matters), trailhead cues, nearby amenities when mapped.',
        },
        {
          title: 'Safety layer',
          body: 'Hazards, heat, flood, water, signal, emergency contacts, nearest clinic, kit, when not to go.',
        },
        {
          title: 'Photos with captions',
          body: 'Cover-first gallery with English and Arabic captions — atmosphere you can trust before you lace up.',
        },
        {
          title: 'Public URL',
          body: 'Each published place gets a shareable `/places/…` link for SEO and friends on the waitlist.',
        },
      ],
    },
    offline: {
      title: 'Signal, offline, and honesty',
      body: 'Many Oman trails have spotty or no signal. Plan downloads and check-ins before you lose coverage. The interactive map companion is what we are building next — this marketing site will not pretend live GPS works before it ships.',
      note: 'Marketing site now. Interactive map prototype next. Join the waitlist for updates as the first curated trails publish.',
    },
    not: {
      title: 'What Darboha is not',
      lede: 'Clear edges make better products — and safer days outside.',
      items: [
        {
          title: 'Not a tour booking desk',
          body: 'We are not selling seat-on-a-bus packages. We are a guidance companion for self-guided exploration.',
        },
        {
          title: 'Not a fake catalogue',
          body: 'No placeholder trails. The featured list stays empty until real places are published from the field.',
        },
        {
          title: 'Not “set and forget” safety',
          body: 'Notes reduce surprise; they do not remove weather, fitness, or judgment. You still decide whether to go.',
        },
      ],
    },
    next: {
      title: 'Ready when the first trails are',
      body: 'Leave an email for prototype updates. While you wait, read the Health & Safety companion — it is the same mindset we bake into every place.',
      ctaWait: 'Join the waitlist',
      ctaSafe: 'Read Health & Safety',
    },
    footHome: 'Home',
    footSafe: 'Health & Safety',
    footRoad: 'Roadmap',
    footWait: 'Waitlist',
  },
  ar: {
    titleDoc: 'كيف يعمل — دربها',
    description:
      'كيف تعمل دربها: اختر مساراً عمانياً مختاراً، استعد بملاحظات السلامة، ثم اتبع خريطة موجّهة ذاتياً داخل التطبيق — بلا متجر جولات.',
    eyebrow: 'كيف يعمل',
    title: 'مشي موجّه بالخريطة — بلا متجر جولات.',
    lede: 'دربها رفيق سلامة وإرشاد للمسافرين والمتنزهين في عُمان. اختر مساراً مختاراً، استعد بملاحظات واضحة، ثم امشِ بوتيرتك مع خريطة داخل التطبيق — سفر موجّه ذاتياً لا جولة معلّبة.',
    home: 'الرئيسية',
    safety: 'الصحة والسلامة',
    waitlist: 'قائمة الانتظار',
    langToggle: 'English',
    langAria: 'التبديل إلى الإنجليزية',
    idea: {
      title: 'الفكرة',
      lede: 'معظم الزوار يريدون رواية الأرض — لا بيعاً قاسياً. نختار مسارات أقل، نكتبها بعناية، ونضع الاستعداد أولاً.',
      items: [
        {
          title: 'مختار لا موسوعة',
          body: 'مجموعة عُمانية مركّزة مع المسافة والصعوبة والموسم — لا كتالوجاً ضخماً يرمي المخاطر عليك.',
        },
        {
          title: 'سفر موجّه ذاتياً',
          body: 'اتبع الطريق على خريطة داخل التطبيق دون استئجار مرشد لكل خطوة. ما زلت تملك قرارات اليوم.',
        },
        {
          title: 'سلامة مدمجة',
          body: 'المخاطر والحرارة وإشارات الفيضان والماء والإشارة والعدة و«متى لا تذهب» ترافق المسار — بعد مراجعة قبل النشر.',
        },
        {
          title: 'بصمة ألطف',
          body: 'عادات احترام البيئة بجانب نصائح الملاحة: احمل نفاياتك، احمِ الأفلاج، التزم المسارات، واترك مسافة للحياة الفطرية.',
        },
      ],
    },
    steps: {
      title: 'أربع خطوات على الدرب',
      lede: 'تدفّق بسيط — نفس شكل منتجات التوجيه الذاتي القوية: قبل وأثناء وبعد — مضبوط لمغامرة عُمان.',
      items: [
        {
          num: '١',
          title: 'اختر مساراً',
          body: 'تصفح الأماكن المنشورة عند توفرها. صفِّ حسب الصعوبة والموسم. افتح صفحة المكان العامة للصورة الكاملة.',
        },
        {
          num: '٢',
          title: 'استعد بعناية',
          body: 'اقرأ ملاحظات السلامة والعدة والوصول وتذكيرات عدم ترك أثر قبل مغادرة السيارة أو القرية.',
        },
        {
          num: '٣',
          title: 'اتبع الخريطة',
          body: 'امشِ والخريطة داخل التطبيق مرشدك بوتيرتك. بلا دفع في متجر جولات — فقط الطريق والملاحظات التي تحتاجها.',
        },
        {
          num: '٤',
          title: 'عُد أحكم',
          body: 'ارجع بعادات أنظف: ما نجح، وما طلبته الأرض، وأي موسم تجرّبه لاحقاً.',
        },
      ],
    },
    card: {
      title: 'ماذا على بطاقة المسار',
      lede: 'عندما يُنشر مكان، توقّع التفاصيل التي تغيّر اليوم — لا حشواً تسويقياً.',
      items: [
        {
          title: 'الأساسيات',
          body: 'الاسم (إنجليزي/عربي)، المنطقة، الملخص، المسافة، الوقت التقديري، البداية والنهاية.',
        },
        {
          title: 'الصعوبة والموسم',
          body: 'تصنيف صادق ونطاق أشهر حتى لا تُباع تلال الموسم البارد كنزهة صيف.',
        },
        {
          title: 'الوصول',
          body: 'ملاحظات المركبة (بما فيها الدفع الرباعي حيث يلزم)، إشارات نقطة البداية، ومرافق قريبة عند تعيينها.',
        },
        {
          title: 'طبقة السلامة',
          body: 'المخاطر، الحرارة، الفيضان، الماء، الإشارة، جهات الطوارئ، أقرب عيادة، العدة، متى لا تذهب.',
        },
        {
          title: 'صور مع تعليقات',
          body: 'معرض يبدأ بصورة الغلاف مع تعليقات إنجليزية وعربية — أجواء تثق بها قبل أن تربط الحذاء.',
        },
        {
          title: 'رابط عام',
          body: 'كل مكان منشور يحصل على رابط `/places/…` قابل للمشاركة لمحركات البحث وللأصدقاء في قائمة الانتظار.',
        },
      ],
    },
    offline: {
      title: 'الإشارة ودون اتصال والصدق',
      body: 'كثير من مسارات عُمان بإشارة ضعيفة أو بلا إشارة. خطّط للتنزيل والتواصل قبل أن تفقد التغطية. رفيق الخريطة التفاعلي هو ما نبنيه لاحقاً — ولن يدّعي هذا الموقع التسويقي أن GPS حيّاً يعمل قبل إطلاقه.',
      note: 'موقع تسويقي الآن. نموذج أولي تفاعلي للخريطة لاحقاً. انضم لقائمة الانتظار لتحديثات مع نشر أول المسارات المختارة.',
    },
    not: {
      title: 'ما ليست دربها',
      lede: 'حدود واضحة تصنع منتجات أفضل — وأياماً أأمن في الخارج.',
      items: [
        {
          title: 'ليست مكتب حجز جولات',
          body: 'لسنا نبيع مقاعد في حافلة. نحن رفيق إرشاد للاستكشاف الموجّه ذاتياً.',
        },
        {
          title: 'ليست كتالوجاً مزيفاً',
          body: 'لا مسارات وهمية. تبقى القائمة المميزة فارغة حتى تُنشر أماكن حقيقية من الميدان.',
        },
        {
          title: 'ليست سلامة «اضغط وانسَ»',
          body: 'الملاحظات تقلل المفاجأة؛ لا تلغي الطقس أو اللياقة أو الحكم. ما زلت تقرر هل تذهب.',
        },
      ],
    },
    next: {
      title: 'جاهزون عندما تجهز أول المسارات',
      body: 'اترك بريداً لتحديثات النموذج الأولي. بينما تنتظر، اقرأ رفيق الصحة والسلامة — نفس العقلية التي ندمجها في كل مكان.',
      ctaWait: 'انضم لقائمة الانتظار',
      ctaSafe: 'اقرأ الصحة والسلامة',
    },
    footHome: 'الرئيسية',
    footSafe: 'الصحة والسلامة',
    footRoad: 'خارطة الطريق',
    footWait: 'قائمة الانتظار',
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

export default function HowItWorksPage() {
  const [lang, setLang] = useState<Lang>(readInitialLang)
  const mapBandRef = useRef<HTMLElement | null>(null)
  const t = copy[lang]
  const nextLang: Lang = lang === 'en' ? 'ar' : 'en'
  const homeTo = lang === 'ar' ? '/?lang=ar' : '/?lang=en'
  const safetyTo =
    lang === 'ar' ? '/Healthandsafety?lang=ar' : '/Healthandsafety?lang=en'
  const roadmapTo = lang === 'ar' ? '/Roadmap?lang=ar' : '/Roadmap?lang=en'
  const waitTo = lang === 'ar' ? '/?lang=ar#waitlist' : '/?lang=en#waitlist'

  useEffect(() => {
    const node = mapBandRef.current
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.classList.add('is-visible')
          observer.disconnect()
        }
      },
      { threshold: 0.28 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    applyDocumentSeo(lang)
    document.title = t.titleDoc

    const pageUrl =
      lang === 'ar'
        ? `${SITE_ORIGIN}/Howitworks?lang=ar`
        : `${SITE_ORIGIN}/Howitworks?lang=en`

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
    setMeta('name', 'twitter:title', t.titleDoc)
    setMeta('name', 'twitter:description', t.description)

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

  return (
    <div className="msp" data-lang={lang}>
      <header className="msp-topbar">
        <Link className="msp-brand" to={homeTo} aria-label="Darboha / دربها">
          <BrandLogo
            className="msp-brand-logo"
            variant="dark"
            alt=""
            width={180}
            height={212}
          />
        </Link>
        <div className="msp-topbar-actions">
          <Link className="msp-nav-link msp-nav-home" to={homeTo}>
            {t.home}
          </Link>
          <Link className="msp-nav-link" to={safetyTo}>
            {t.safety}
          </Link>
          <Link className="msp-nav-link" to={waitTo}>
            {t.waitlist}
          </Link>
          <button
            type="button"
            className="msp-lang"
            onClick={() => setLang(nextLang)}
            aria-label={t.langAria}
            lang={nextLang}
          >
            {t.langToggle}
          </button>
        </div>
      </header>

      <main className="msp-main">
        <header className="msp-hero">
          <p className="msp-eyebrow">{t.eyebrow}</p>
          <h1>{t.title}</h1>
          <p className="msp-lede">{t.lede}</p>
          <div className="msp-actions">
            <Link className="msp-btn msp-btn-primary" to={waitTo}>
              {t.waitlist}
            </Link>
            <Link className="msp-btn msp-btn-ghost" to={safetyTo}>
              {t.safety}
            </Link>
          </div>
        </header>

        <section
          className="msp-map-band"
          ref={mapBandRef}
          aria-hidden="true"
        >
          <TrailMapVisual tone="light" src="/images/coast.jpg" />
        </section>

        <section className="msp-section" aria-labelledby="idea-title">
          <h2 id="idea-title">{t.idea.title}</h2>
          <p className="msp-section-lede">{t.idea.lede}</p>
          <ul className="msp-grid">
            {t.idea.items.map((item) => (
              <li key={item.title} className="msp-card">
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="msp-section" aria-labelledby="steps-title">
          <h2 id="steps-title">{t.steps.title}</h2>
          <p className="msp-section-lede">{t.steps.lede}</p>
          <ol className="msp-steps">
            {t.steps.items.map((item) => (
              <li key={item.title} className="msp-step">
                <span className="msp-step-num" aria-hidden="true">
                  {item.num}
                </span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="msp-section" aria-labelledby="card-title">
          <h2 id="card-title">{t.card.title}</h2>
          <p className="msp-section-lede">{t.card.lede}</p>
          <ul className="msp-grid">
            {t.card.items.map((item) => (
              <li key={item.title} className="msp-card">
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="msp-section" aria-labelledby="offline-title">
          <h2 id="offline-title">{t.offline.title}</h2>
          <p className="msp-section-lede">{t.offline.body}</p>
          <p className="msp-note">{t.offline.note}</p>
        </section>

        <section className="msp-section" aria-labelledby="not-title">
          <h2 id="not-title">{t.not.title}</h2>
          <p className="msp-section-lede">{t.not.lede}</p>
          <ul className="msp-grid">
            {t.not.items.map((item) => (
              <li key={item.title} className="msp-card msp-card--sand">
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="msp-section" aria-labelledby="next-title">
          <div className="msp-panel">
            <h2 id="next-title">{t.next.title}</h2>
            <p>{t.next.body}</p>
            <div className="msp-actions">
              <Link className="msp-btn msp-btn-primary" to={waitTo}>
                {t.next.ctaWait}
              </Link>
              <Link className="msp-btn msp-btn-ghost" to={safetyTo}>
                {t.next.ctaSafe}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="msp-footer">
        <span>Darboha · دربها</span>
        <div className="msp-footer-links">
          <Link to={homeTo}>{t.footHome}</Link>
          <Link to={safetyTo}>{t.footSafe}</Link>
          <Link to={roadmapTo}>{t.footRoad}</Link>
          <Link to={waitTo}>{t.footWait}</Link>
        </div>
      </footer>
    </div>
  )
}
