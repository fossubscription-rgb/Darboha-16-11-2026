import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BrandLogo } from './BrandLogo'
import { type Lang } from './i18n'
import {
  applyDocumentSeo,
  readLangFromUrl,
  writeLangToUrl,
  SITE_ORIGIN,
} from './seo'
import './MarketingSubpage.css'
import './RoadmapPage.css'

const LANG_KEY = 'darboha-lang'

type RoadItem = {
  title: string
  body?: string
  href?: string
  hrefLabel?: string
}

type OtherGroup = {
  key: 'shipped' | 'blocked' | 'later'
  title: string
  items: RoadItem[]
}

const copy = {
  en: {
    titleDoc: 'Roadmap — Darboha',
    description:
      'Darboha product roadmap: what is planned, building, in testing, shipped, blocked, or later — for the adventure guidance companion and marketing site.',
    eyebrow: 'Product transparency',
    title: 'What’s on the path.',
    lede: 'A living look at Darboha progress — curated trails, safety notes, and a self-guided companion. No tour shop. No student-team roles. Just what is planned, building, testing, and already live.',
    home: 'Home',
    safety: 'Health & Safety',
    how: 'How it works',
    waitlist: 'Join waitlist',
    langToggle: 'العربية',
    langAria: 'Switch to Arabic',
    motto: 'Every path has a story.',
    columns: {
      planned: {
        title: 'Planned',
        lede: 'Queued — not started, or waiting on keys, billing, or funding.',
        items: [
          {
            title: 'Google Routes API + Navigation SDK',
            body: 'Blocked on org payments before navigation unlocks.',
          },
          {
            title: 'Offline maps',
            body: 'Trail packs you can download before signal drops.',
          },
          {
            title: 'Weather / flood / heat trip alerts',
            body: 'Day-of cues that travel with the route.',
          },
          {
            title: 'Trip share / safety check-in',
            body: 'Let someone know where you are walking.',
          },
          {
            title: 'Custom domain + clean email',
            body: 'School funding only — Vercel URL until then.',
          },
          {
            title: 'Waitlist confirmation email',
            body: 'After domain / Resend From address is ready.',
          },
        ] satisfies RoadItem[],
      },
      building: {
        title: 'Building',
        lede: 'Actively in progress on the companion and place pages.',
        items: [
          {
            title: 'Real journey stops on place pages',
            body: 'Clinics, cafés, restaurants, and stores along the route.',
          },
          {
            title: 'Path-walk onboarding mock',
            body: '3D rotatable path — Walk zooms; Skip completes.',
          },
          {
            title: 'Prototype trail app',
            body: 'Home / Explore / Library / Settings with whole-journey place detail.',
          },
        ] satisfies RoadItem[],
      },
      testing: {
        title: 'Testing',
        lede: 'Live on tip or app-test — try it, or waiting on review.',
        items: [
          {
            title: 'App-test preview',
            body: 'Private trail companion on a separate Vercel project.',
            href: 'https://darboha-app-test.vercel.app',
            hrefLabel: 'Open app-test',
          },
          {
            title: 'Ironman example follow path',
            body: 'Dense IRONMAN Oman Muscat route in the prototype.',
          },
          {
            title: 'Admin DA notes autosave',
            body: 'Autosave → Needs Changes; Safety notes for reviewers.',
          },
          {
            title: 'Marketing live on site',
            body: 'Motto, SEO, /places, /404, /tap, Health & Safety, How it works.',
          },
        ] satisfies RoadItem[],
      },
    },
    others: {
      title: 'Others',
      lede: 'Shipped highlights, hard blocks, and later ideas that are not necessary now.',
      groups: [
        {
          key: 'shipped',
          title: 'Shipped',
          items: [
            {
              title: 'Bilingual marketing site',
              body: 'Brand palette, logos, EN/AR, RTL.',
            },
            {
              title: 'Admin place pipeline',
              body: 'DA / Safety / CEO flow on Supabase.',
            },
            {
              title: 'Clean-slate trails',
              body: 'No mock places — only what DAs publish.',
            },
            {
              title: 'Self-guided follow path prototype',
              body: 'OSRM roads on journey Paths.',
            },
          ],
        },
        {
          key: 'blocked',
          title: 'Blocked',
          items: [
            {
              title: 'Navigation SDK billing',
              body: 'Waits on Google org payments.',
            },
            {
              title: 'School-funded domain',
              body: 'No pocket spend — keep *.vercel.app until budget covers it.',
            },
          ],
        },
        {
          key: 'later',
          title: 'Later',
          items: [
            {
              title: 'Tour booking marketplace',
              body: 'Not the product — we stay a guidance companion.',
            },
            {
              title: 'Social feed',
              body: 'Nice-to-have, not on the critical path.',
            },
            {
              title: 'Dense every-trail catalog',
              body: 'We curate fewer trails with clearer prep.',
            },
            {
              title: 'Nav SDK until billing unlocks',
              body: 'Same hold as Routes — no fake live GPS before it ships.',
            },
          ],
        },
      ] satisfies OtherGroup[],
    },
    next: {
      title: 'Walk with us as the path opens',
      body: 'Join the waitlist for prototype updates. While you wait, read how Darboha works — and how we bake safety into every published place.',
      ctaWait: 'Join waitlist',
      ctaHow: 'How it works',
    },
    footHome: 'Home',
    footSafe: 'Health & Safety',
    footHow: 'How it works',
    footWait: 'Waitlist',
  },
  ar: {
    titleDoc: 'خارطة الطريق — دربها',
    description:
      'خارطة طريق منتج دربها: ما هو مخطط، قيد البناء، قيد الاختبار، منشور، محظور، أو لاحقاً — لرفيق إرشاد المغامرات والموقع التسويقي.',
    eyebrow: 'شفافية المنتج',
    title: 'ما على الدرب.',
    lede: 'نظرة حيّة على تقدّم دربها — مسارات مختارة، ملاحظات سلامة، ورفيق موجّه ذاتياً. بلا متجر جولات. بلا أدوار فريق مدرسي. فقط ما هو مخطط، قيد البناء، قيد الاختبار، وما أصبح حيّاً.',
    home: 'الرئيسية',
    safety: 'الصحة والسلامة',
    how: 'كيف يعمل',
    waitlist: 'قائمة الانتظار',
    langToggle: 'English',
    langAria: 'التبديل إلى الإنجليزية',
    motto: 'لِكُل دربٍ رواية',
    columns: {
      planned: {
        title: 'مخطط',
        lede: 'في الطابور — لم يبدأ، أو ينتظر مفاتيح أو فوترة أو تمويلاً.',
        items: [
          {
            title: 'Google Routes API و Navigation SDK',
            body: 'محظور على مدفوعات المؤسسة قبل فتح الملاحة.',
          },
          {
            title: 'خرائط دون اتصال',
            body: 'حزم مسار يمكن تنزيلها قبل انقطاع الإشارة.',
          },
          {
            title: 'تنبيهات الطقس / السيول / الحرارة',
            body: 'إشارات يوم الرحلة ترافق المسار.',
          },
          {
            title: 'مشاركة الرحلة / تسجيل سلامة',
            body: 'أخبر أحداً أين تمشي.',
          },
          {
            title: 'نطاق مخصص وبريد نظيف',
            body: 'تمويل مدرسي فقط — رابط Vercel حتى ذلك الحين.',
          },
          {
            title: 'بريد تأكيد قائمة الانتظار',
            body: 'بعد جاهزية النطاق / عنوان Resend.',
          },
        ] satisfies RoadItem[],
      },
      building: {
        title: 'قيد البناء',
        lede: 'قيد التنفيذ فعلياً على الرفيق وصفحات الأماكن.',
        items: [
          {
            title: 'محطات رحلة حقيقية على صفحات الأماكن',
            body: 'عيادات ومقاهٍ ومطاعم ومتاجر على طول الطريق.',
          },
          {
            title: 'نموذج ترحيب بمسار المشي',
            body: 'مسار ثلاثي الأبعاد قابل للتدوير — Walk يقرّب؛ Skip يُكمل.',
          },
          {
            title: 'نموذج أولي لتطبيق المسار',
            body: 'الرئيسية / استكشف / المكتبة / الإعدادات مع تفاصيل المكان للرحلة كاملة.',
          },
        ] satisfies RoadItem[],
      },
      testing: {
        title: 'قيد الاختبار',
        lede: 'حيّ على الطرف أو app-test — جرّبه، أو ينتظر المراجعة.',
        items: [
          {
            title: 'معاينة app-test',
            body: 'رفيق مسار خاص على مشروع Vercel منفصل.',
            href: 'https://darboha-app-test.vercel.app',
            hrefLabel: 'افتح app-test',
          },
          {
            title: 'مسار متابعة مثالي لـ Ironman',
            body: 'مسار IRONMAN عمان مسقط الكثيف في النموذج الأولي.',
          },
          {
            title: 'حفظ تلقائي لملاحظات المحلل',
            body: 'حفظ تلقائي → يحتاج تعديلات؛ ملاحظات للسلامة للمراجعين.',
          },
          {
            title: 'التسويق حيّ على الموقع',
            body: 'الشعار، SEO، /places، /404، /tap، الصحة والسلامة، كيف يعمل.',
          },
        ] satisfies RoadItem[],
      },
    },
    others: {
      title: 'أخرى',
      lede: 'أبرز ما نُشر، والعوائق الصلبة، وأفكار لاحقاً ليست ضرورية الآن.',
      groups: [
        {
          key: 'shipped',
          title: 'منشور',
          items: [
            {
              title: 'موقع تسويقي ثنائي اللغة',
              body: 'لوحة الألوان، الشعارات، إنجليزي/عربي، واتجاه RTL.',
            },
            {
              title: 'مسار أماكن الإدارة',
              body: 'تدفق المحلل / السلامة / الرئيس على Supabase.',
            },
            {
              title: 'مسارات بلا بيانات وهمية',
              body: 'لا أماكن تجريبية — فقط ما ينشره المحللون.',
            },
            {
              title: 'نموذج مسار متابعة موجّه ذاتياً',
              body: 'طرق OSRM على مسارات الرحلة.',
            },
          ],
        },
        {
          key: 'blocked',
          title: 'محظور',
          items: [
            {
              title: 'فوترة Navigation SDK',
              body: 'ينتظر مدفوعات Google للمؤسسة.',
            },
            {
              title: 'نطاق مموّل من المدرسة',
              body: 'لا إنفاق شخصي — الإبقاء على *.vercel.app حتى يغطي الميزانية.',
            },
          ],
        },
        {
          key: 'later',
          title: 'لاحقاً',
          items: [
            {
              title: 'سوق حجز الجولات',
              body: 'ليس المنتج — نبقى رفيق إرشاد.',
            },
            {
              title: 'خلاصة اجتماعية',
              body: 'جميل أن يكون، لا على المسار الحرج.',
            },
            {
              title: 'كتالوج كثيف لكل المسارات',
              body: 'نختار مسارات أقل بإعداد أوضح.',
            },
            {
              title: 'Nav SDK حتى تُفتح الفوترة',
              body: 'نفس التجميد لـ Routes — لا GPS حيّ وهمي قبل الإطلاق.',
            },
          ],
        },
      ] satisfies OtherGroup[],
    },
    next: {
      title: 'امشِ معنا بينما ينفتح الدرب',
      body: 'انضم لقائمة الانتظار لتحديثات النموذج الأولي. بينما تنتظر، اقرأ كيف يعمل دربها — وكيف ندمج السلامة في كل مكان منشور.',
      ctaWait: 'انضم لقائمة الانتظار',
      ctaHow: 'كيف يعمل',
    },
    footHome: 'الرئيسية',
    footSafe: 'الصحة والسلامة',
    footHow: 'كيف يعمل',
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

function ItemList({ items }: { items: readonly RoadItem[] }) {
  return (
    <ul className="rm-list">
      {items.map((item) => (
        <li key={item.title} className="rm-item">
          <h3>{item.title}</h3>
          {item.body ? <p>{item.body}</p> : null}
          {item.href ? (
            <a
              className="rm-item-link"
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {item.hrefLabel || item.href}
            </a>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

export default function RoadmapPage() {
  const [lang, setLang] = useState<Lang>(readInitialLang)
  const t = copy[lang]
  const nextLang: Lang = lang === 'en' ? 'ar' : 'en'
  const homeTo = lang === 'ar' ? '/?lang=ar' : '/?lang=en'
  const safetyTo =
    lang === 'ar' ? '/Healthandsafety?lang=ar' : '/Healthandsafety?lang=en'
  const howTo = lang === 'ar' ? '/Howitworks?lang=ar' : '/Howitworks?lang=en'
  const waitTo = lang === 'ar' ? '/?lang=ar#waitlist' : '/?lang=en#waitlist'

  useEffect(() => {
    applyDocumentSeo(lang)
    document.title = t.titleDoc

    const pageUrl =
      lang === 'ar'
        ? `${SITE_ORIGIN}/Roadmap?lang=ar`
        : `${SITE_ORIGIN}/Roadmap?lang=en`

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
    <div className="msp rm-page" data-lang={lang}>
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
          <Link className="msp-nav-link" to={howTo}>
            {t.how}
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

      <main className="msp-main rm-main">
        <header className="msp-hero">
          <p className="msp-eyebrow">{t.eyebrow}</p>
          <h1>{t.title}</h1>
          <p className="msp-lede">{t.lede}</p>
          <p className="rm-motto" lang={lang === 'ar' ? 'ar' : 'en'}>
            {t.motto}
          </p>
          <div className="msp-actions">
            <Link className="msp-btn msp-btn-primary" to={waitTo}>
              {t.waitlist}
            </Link>
            <Link className="msp-btn msp-btn-ghost" to={howTo}>
              {t.how}
            </Link>
          </div>
        </header>

        <section className="rm-board" aria-label={t.titleDoc}>
          <article className="rm-col rm-col--planned" aria-labelledby="rm-planned">
            <header className="rm-col-head">
              <h2 id="rm-planned">{t.columns.planned.title}</h2>
              <p>{t.columns.planned.lede}</p>
            </header>
            <ItemList items={t.columns.planned.items} />
          </article>

          <article className="rm-col rm-col--building" aria-labelledby="rm-building">
            <header className="rm-col-head">
              <h2 id="rm-building">{t.columns.building.title}</h2>
              <p>{t.columns.building.lede}</p>
            </header>
            <ItemList items={t.columns.building.items} />
          </article>

          <article className="rm-col rm-col--testing" aria-labelledby="rm-testing">
            <header className="rm-col-head">
              <h2 id="rm-testing">{t.columns.testing.title}</h2>
              <p>{t.columns.testing.lede}</p>
            </header>
            <ItemList items={t.columns.testing.items} />
          </article>

          <article className="rm-col rm-col--others" aria-labelledby="rm-others">
            <header className="rm-col-head">
              <h2 id="rm-others">{t.others.title}</h2>
              <p>{t.others.lede}</p>
            </header>
            <div className="rm-other-groups">
              {t.others.groups.map((group) => (
                <div
                  key={group.key}
                  className={`rm-group rm-group--${group.key}`}
                >
                  <h3 className="rm-group-title">{group.title}</h3>
                  <ItemList items={group.items} />
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="msp-section" aria-labelledby="rm-next">
          <div className="msp-panel">
            <h2 id="rm-next">{t.next.title}</h2>
            <p>{t.next.body}</p>
            <div className="msp-actions">
              <Link className="msp-btn msp-btn-primary" to={waitTo}>
                {t.next.ctaWait}
              </Link>
              <Link className="msp-btn msp-btn-ghost" to={howTo}>
                {t.next.ctaHow}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="msp-footer">
        <span>Darboha · دربها</span>
        <div className="msp-footer-links">
          <Link to={homeTo}>{t.footHome}</Link>
          <Link to={howTo}>{t.footHow}</Link>
          <Link to={safetyTo}>{t.footSafe}</Link>
          <Link to={waitTo}>{t.footWait}</Link>
        </div>
      </footer>
    </div>
  )
}
