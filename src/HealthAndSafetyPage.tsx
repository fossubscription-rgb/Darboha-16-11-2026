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

const LANG_KEY = 'darboha-lang'

const copy = {
  en: {
    titleDoc: 'Health & Safety — Darboha',
    description:
      'Practical Oman adventure safety: heat, flash floods, kit, Leave No Trace, and how Darboha embeds guidance into every trail.',
    eyebrow: 'Health & Safety',
    title: 'Guidance first. Thrill second.',
    lede: 'Oman’s wadis, ridges, and village paths reward preparation. This page is the companion mindset behind every Darboha trail tip — draft guidance you can refine as places go live.',
    home: 'Home',
    how: 'How it works',
    waitlist: 'Join waitlist',
    langToggle: 'العربية',
    langAria: 'Switch to Arabic',
    before: {
      title: 'Before you go',
      lede: 'Most incidents start with a mismatch — fitness, weather, or expectations. Plan like the land will not bend for you.',
      items: [
        {
          title: 'Match the trail to your day',
          body: 'Read distance, difficulty, season, and “when not to go” honestly. A moderate Oman ridge in summer midday is not the same hike as a cool-season morning.',
        },
        {
          title: 'Check the whole catchment',
          body: 'For wadis, watch forecasts for the mountains above you — not only the spot on the map. Heavy rain upstream can arrive as a flash flood with little warning.',
        },
        {
          title: 'Tell someone the plan',
          body: 'Share route, start time, and expected return. If signal is thin, leave a clear window for when you will check in.',
        },
        {
          title: 'Start early',
          body: 'Beat heat and crowds. Midday summer sun has caused dehydration and heat exhaustion deaths in Oman — treat it as a hard constraint, not a soft preference.',
        },
      ],
    },
    oman: {
      title: 'Oman conditions that matter',
      lede: 'Adventure here is shaped by heat, dry riverbeds that can fill fast, and remote stretches with spotty signal.',
      items: [
        {
          title: 'Heat & hydration',
          body: 'Carry more water than feels polite. Sip before you feel thirsty. Shade is scarce on many ridges — sun protection is kit, not optional fashion.',
          sand: true,
        },
        {
          title: 'Flash floods & wadis',
          body: 'Never camp or park on a wadi floor. Avoid wadis if rain is forecast — and for at least a day after. If water rises, move to high ground immediately. Do not cross flooded channels.',
          sand: true,
        },
        {
          title: 'Terrain & edges',
          body: 'Stay on marked trails. Unstable cliffs and unfenced drops are common. Selfies on ledges are a known cause of falls — keep your center of gravity inland.',
          sand: false,
        },
        {
          title: 'Water features',
          body: 'Pools and cave swims need real swimming skill and grippy footwear — flip-flops belong elsewhere. Treat falaj water with respect; it is a living system, not a playground drain.',
          sand: false,
        },
      ],
    },
    trail: {
      title: 'On the trail',
      lede: 'Self-guided does not mean unprepared. Move as a guest of the landscape and the communities you pass.',
      items: [
        {
          title: 'Stay on durable surfaces',
          body: 'Walk the center of the path even when muddy. Cutting switchbacks and trampling edges widens scars that take years to heal.',
        },
        {
          title: 'Village paths & dress',
          body: 'Where trails meet villages, dress modestly and keep noise low. You are passing through someone’s home landscape.',
        },
        {
          title: 'Wildlife distance',
          body: 'Give animals space. Do not feed wildlife. Night hiking raises snake and other encounter risk — plan daylight finishes when you can.',
        },
        {
          title: 'Groups & shortcuts',
          body: 'Stay with your group. Shortcuts across steep or unmarked ground are a frequent way good days turn into rescues.',
        },
      ],
    },
    kit: {
      title: 'Kit that matches the land',
      lede: 'Pack for the hardest reasonable hour of the day — not the Instagram hour.',
      items: [
        {
          title: 'Water & electrolytes',
          body: 'Bring all you need unless a published trail note says otherwise. Refills are not guaranteed.',
        },
        {
          title: 'Sun & heat',
          body: 'Hat, sunscreen, light long sleeves. Extra water beats clever packing every time.',
        },
        {
          title: 'Footwear & traction',
          body: 'Closed shoes with grip for rock and wet stone. No flip-flops in wadis.',
        },
        {
          title: 'Navigation & light',
          body: 'Offline map / trail notes, charged phone, power bank, and a headlamp even for day hikes that can run long.',
        },
        {
          title: 'First aid & communications',
          body: 'Small kit for cuts and blisters. Know that signal can be spotty — plan check-ins before you lose coverage.',
        },
        {
          title: 'Food & layers',
          body: 'Snacks for energy crashes. A light layer for wind or cooler mountain evenings.',
        },
      ],
    },
    lnt: {
      title: 'Leave No Trace — Oman edition',
      lede: 'Adventure tourism lasts only if the land stays whole. Carry these habits on every Darboha route.',
      items: [
        {
          title: 'Pack it out',
          body: 'All litter returns with you — including tissues and food scraps. Micro-trash accumulates fast in popular wadis.',
        },
        {
          title: 'Protect water',
          body: 'Keep soap, sunscreen runoff, and waste away from falaj channels and pools. Do not block or divert waterways.',
        },
        {
          title: 'Leave what you find',
          body: 'Rocks, plants, fossils, and cultural objects stay where they are. Photos travel better than souvenirs.',
        },
        {
          title: 'Fire & fuel',
          body: 'Prefer a stove if you cook. Avoid new fire scars; many places are the wrong place for an open flame.',
        },
        {
          title: 'Quiet courtesy',
          body: 'Keep music and voices considerate. Yield on narrow paths. Leave camps and viewpoints cleaner than you found them.',
        },
        {
          title: 'Travel small',
          body: 'Smaller groups leave softer footprints. Split large parties when the terrain or etiquette asks for it.',
        },
      ],
    },
    emergency: {
      title: 'If something goes wrong',
      lede: 'Prevention is the main safety plan. When you need help, act early and stay put if moving would make search harder.',
      body: 'In Oman, emergency medical assistance is commonly reached via the national emergency number 9999. Follow instructions from the Royal Oman Police and Civil Defence & Ambulance Authority. When Darboha publishes a place, its Safety tab is meant to surface emergency contacts and nearest clinic details for that route — until then, treat this as general guidance and verify locally before you go.',
      note: 'Draft guidance for travelers — not a substitute for official alerts, weather services, or professional rescue advice. Conditions change; check forecasts and local notices on the day.',
    },
    help: {
      title: 'How Darboha builds safety in',
      body: 'Every published trail is designed to carry difficulty, season, hazards, heat, flood risk, water notes, signal, kit cues, and “when not to go” — cleared before publish. Self-guided travel still asks you to decide wisely.',
      ctaHow: 'See how it works',
      ctaWait: 'Join the waitlist',
    },
    footHome: 'Home',
    footHow: 'How it works',
    footRoad: 'Roadmap',
    footWait: 'Waitlist',
  },
  ar: {
    titleDoc: 'الصحة والسلامة — دربها',
    description:
      'سلامة مغامرات عُمان عملياً: الحرارة، السيول، العدة، عدم ترك أثر، وكيف تدمج دربها الإرشاد في كل مسار.',
    eyebrow: 'الصحة والسلامة',
    title: 'الإرشاد أولاً. الإثارة ثانياً.',
    lede: 'أودية عُمان وتلالها ومسارات قراها تكافئ من يستعد. هذه الصفحة هي عقلية الرفيق خلف كل نصيحة مسار في دربها — مسودة يمكنكم صقلها مع نشر الأماكن.',
    home: 'الرئيسية',
    how: 'كيف يعمل',
    waitlist: 'قائمة الانتظار',
    langToggle: 'English',
    langAria: 'التبديل إلى الإنجليزية',
    before: {
      title: 'قبل أن تذهب',
      lede: 'معظم الحوادث تبدأ من عدم تطابق — اللياقة أو الطقس أو التوقعات. خطّط كأن الأرض لن تتنازل لك.',
      items: [
        {
          title: 'طابق المسار مع يومك',
          body: 'اقرأ المسافة والصعوبة والموسم و«متى لا تذهب» بصدق. تلة معتدلة في منتصف صيف عُمان ليست نفس نزهة صباح موسم بارد.',
        },
        {
          title: 'راقب الحوض كله',
          body: 'للأودية، راقب توقعات الجبال أعلى منك — لا النقطة على الخريطة فقط. مطر غزير أعلى الوادي قد يصل سيلاً مفاجئاً.',
        },
        {
          title: 'أخبر أحداً بالخطة',
          body: 'شارك المسار ووقت البدء والعودة المتوقعة. إن كان الاتصال ضعيفاً، اترك نافذة واضحة للتواصل.',
        },
        {
          title: 'ابدأ مبكراً',
          body: 'تفادَ الحرارة والازدحام. شمس منتصف الصيف تسببت بجفاف وإجهاد حراري قاتل في عُمان — عاملها قيداً صارماً لا تفضيلاً.',
        },
      ],
    },
    oman: {
      title: 'ظروف عُمان المهمة',
      lede: 'المغامرة هنا تتشكل بالحرارة، ومجاري جافة قد تمتلئ بسرعة، ومناطق نائية بإشارة ضعيفة.',
      items: [
        {
          title: 'الحرارة والترطيب',
          body: 'احمل ماءً أكثر مما يبدو مهذباً. اشرب قبل العطش. الظل نادر على كثير من التلال — الحماية من الشمس عدة لا زينة.',
          sand: true,
        },
        {
          title: 'السيول والأودية',
          body: 'لا تخيّم ولا تركن في قاع الوادي. تجنّب الأودية إن تُوقّع مطر — ولمدة يوم بعده على الأقل. إن ارتفع الماء فاصعد فوراً. لا تعبر المجاري المغمورة.',
          sand: true,
        },
        {
          title: 'التضاريس والحواف',
          body: 'التزم المسارات المحددة. المنحدرات غير المستقرة والحواف بلا سياج شائعة. صور السيلفي على الحواف سبب معروف للسقوط — أبقَ مركز ثقل جسمك للداخل.',
          sand: false,
        },
        {
          title: 'مصادر المياه',
          body: 'البرك والسباحة في الكهوف تحتاج مهارة سباحة حقيقية وحذاءً ماسكاً — الصندل مكانه غير هنا. احترم مياه الأفلاج؛ نظام حي لا ملعب صرف.',
          sand: false,
        },
      ],
    },
    trail: {
      title: 'على المسار',
      lede: 'التوجيه الذاتي لا يعني عدم الاستعداد. تحرّك كضيف على الأرض والمجتمعات التي تمر بها.',
      items: [
        {
          title: 'سطوح متينة',
          body: 'امشِ وسط المسار حتى إن كان موحلاً. اختصار المنعطفات ودهس الحواف يوسّع ندوباً تحتاج سنوات لتلتئم.',
        },
        {
          title: 'مسارات القرى واللباس',
          body: 'حيث تلتقي المسارات بالقرى، ارتدِ لباساً محتشماً واخفض الصوت. أنت تمر في محيط سكن أحدهم.',
        },
        {
          title: 'مسافة عن الحياة الفطرية',
          body: 'اترك مسافة للحيوانات. لا تطعمها. المشي ليلاً يزيد خطر اللقاءات — أنهِ في النهار إن أمكن.',
        },
        {
          title: 'المجموعات والاختصارات',
          body: 'ابقَ مع مجموعتك. الاختصارات عبر أرض شديدة أو غير معلّمة طريق شائع يحوّل يوماً جيداً إلى إنقاذ.',
        },
      ],
    },
    kit: {
      title: 'عدة تناسب الأرض',
      lede: 'جهّز لأصعب ساعة معقولة في اليوم — لا لساعة الصور.',
      items: [
        {
          title: 'ماء وأملاح',
          body: 'احمل كل ما تحتاجه ما لم تذكر ملاحظة المسار غير ذلك. إعادة التعبئة غير مضمونة.',
        },
        {
          title: 'شمس وحرارة',
          body: 'قبعة، واقٍ شمسي، أكمام خفيفة طويلة. ماء إضافي يغلب التعبئة الذكية دائماً.',
        },
        {
          title: 'حذاء وثبات',
          body: 'حذاء مغلق بقبضة للصخر والحجر المبلل. لا صندل في الأودية.',
        },
        {
          title: 'ملاحة وضوء',
          body: 'خريطة/ملاحظات دون اتصال، هاتف مشحون، بطارية احتياطية، ومصباح رأس حتى للنزهات النهارية التي قد تطول.',
        },
        {
          title: 'إسعاف واتصال',
          body: 'عدة صغيرة للجروح والبثور. الإشارة قد تكون ضعيفة — خطّط للتواصل قبل أن تفقد التغطية.',
        },
        {
          title: 'طعام وطبقات',
          body: 'وجبات خفيفة للطاقة. طبقة خفيفة للريح أو أمسيات الجبال الأبرد.',
        },
      ],
    },
    lnt: {
      title: 'لا تترك أثراً — نسخة عُمان',
      lede: 'سياحة المغامرات تدوم فقط إن بقيت الأرض سليمة. احمل هذه العادات في كل مسار دربها.',
      items: [
        {
          title: 'احمل نفاياتك',
          body: 'كل القمامة تعود معك — بما فيها المناديل وبقايا الطعام. النفايات الدقيقة تتراكم سريعاً في الأودية الشهيرة.',
        },
        {
          title: 'احمِ الماء',
          body: 'أبعد الصابون ومخلفات الواقي الشمسي والنفايات عن الأفلاج والبرك. لا تسد المجاري ولا تحوّلها.',
        },
        {
          title: 'اترك ما تجد',
          body: 'الصخور والنباتات والمستحاثات والمقتنيات الثقافية تبقى مكانها. الصور تسافر أفضل من التذكارات.',
        },
        {
          title: 'النار والوقود',
          body: 'فضّل موقداً إن طبخت. تجنّب ندوب نار جديدة؛ كثير من الأماكن ليست مكاناً للنار المكشوفة.',
        },
        {
          title: 'لطف هادئ',
          body: 'أبقِ الموسيقى والأصوات مهذبة. افسح الطريق في الممرات الضيقة. اترك المخيم والمشاهد أنظف مما وجدت.',
        },
        {
          title: 'سافر صغيراً',
          body: 'المجموعات الأصغر تترك أثراً ألطف. اقسم المجموعات الكبيرة حين يطلب التضاريس أو الأدب ذلك.',
        },
      ],
    },
    emergency: {
      title: 'إن حدث خطأ',
      lede: 'الوقاية هي خطة السلامة الأساسية. عندما تحتاج مساعدة، تصرّف مبكراً وابقَ مكانك إن كان التحرك يصعّب البحث.',
      body: 'في عُمان يُبلَغ عادة عن الطوارئ الطبية عبر الرقم الوطني ٩٩٩٩. اتبع تعليمات شرطة عُمان السلطانية وهيئة الدفاع المدني والإسعاف. عندما تنشر دربها مكاناً، يفترض أن يظهر تبويب السلامة جهات الطوارئ وأقرب عيادة لذلك المسار — وحتى ذلك اعتبر هذا إرشاداً عاماً وتحقّق محلياً قبل الذهاب.',
      note: 'إرشاد مسودة للمسافرين — ليس بديلاً عن التنبيهات الرسمية أو خدمات الطقس أو نصيحة الإنقاذ المتخصصة. الظروف تتغير؛ تحقق من التوقعات والإشعارات المحلية في يومك.',
    },
    help: {
      title: 'كيف تبني دربها السلامة',
      body: 'كل مسار منشور يُصمَّم ليحمل الصعوبة والموسم والمخاطر والحرارة وخطر الفيضان وملاحظات الماء والإشارة والعدة و«متى لا تذهب» — بعد مراجعة قبل النشر. السفر الموجّه ذاتياً ما زال يطلب منك قراراً حكيماً.',
      ctaHow: 'تعرّف كيف يعمل',
      ctaWait: 'انضم لقائمة الانتظار',
    },
    footHome: 'الرئيسية',
    footHow: 'كيف يعمل',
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

export default function HealthAndSafetyPage() {
  const [lang, setLang] = useState<Lang>(readInitialLang)
  const t = copy[lang]
  const nextLang: Lang = lang === 'en' ? 'ar' : 'en'
  const homeTo = lang === 'ar' ? '/?lang=ar' : '/?lang=en'
  const howTo = lang === 'ar' ? '/Howitworks?lang=ar' : '/Howitworks?lang=en'
  const roadmapTo = lang === 'ar' ? '/Roadmap?lang=ar' : '/Roadmap?lang=en'
  const waitTo = lang === 'ar' ? '/?lang=ar#waitlist' : '/?lang=en#waitlist'

  useEffect(() => {
    applyDocumentSeo(lang)
    document.title = t.titleDoc

    const pageUrl =
      lang === 'ar'
        ? `${SITE_ORIGIN}/Healthandsafety?lang=ar`
        : `${SITE_ORIGIN}/Healthandsafety?lang=en`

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
          <Link className="msp-nav-link" to={howTo}>
            {t.how}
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
            <Link className="msp-btn msp-btn-primary" to={howTo}>
              {t.how}
            </Link>
            <Link className="msp-btn msp-btn-ghost" to={waitTo}>
              {t.waitlist}
            </Link>
          </div>
        </header>

        <section className="msp-section" aria-labelledby="before-title">
          <h2 id="before-title">{t.before.title}</h2>
          <p className="msp-section-lede">{t.before.lede}</p>
          <ul className="msp-grid">
            {t.before.items.map((item) => (
              <li key={item.title} className="msp-card">
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="msp-section" aria-labelledby="oman-title">
          <h2 id="oman-title">{t.oman.title}</h2>
          <p className="msp-section-lede">{t.oman.lede}</p>
          <ul className="msp-grid">
            {t.oman.items.map((item) => (
              <li
                key={item.title}
                className={`msp-card${item.sand ? ' msp-card--sand' : ''}`}
              >
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="msp-section" aria-labelledby="trail-title">
          <h2 id="trail-title">{t.trail.title}</h2>
          <p className="msp-section-lede">{t.trail.lede}</p>
          <ul className="msp-grid">
            {t.trail.items.map((item) => (
              <li key={item.title} className="msp-card">
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="msp-section" aria-labelledby="kit-title">
          <h2 id="kit-title">{t.kit.title}</h2>
          <p className="msp-section-lede">{t.kit.lede}</p>
          <ul className="msp-checklist">
            {t.kit.items.map((item) => (
              <li key={item.title}>
                <span className="msp-check" aria-hidden="true" />
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.body}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="msp-section" aria-labelledby="lnt-title">
          <h2 id="lnt-title">{t.lnt.title}</h2>
          <p className="msp-section-lede">{t.lnt.lede}</p>
          <ul className="msp-grid">
            {t.lnt.items.map((item) => (
              <li key={item.title} className="msp-card">
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="msp-section" aria-labelledby="emergency-title">
          <h2 id="emergency-title">{t.emergency.title}</h2>
          <p className="msp-section-lede">{t.emergency.lede}</p>
          <p className="msp-section-lede" style={{ marginBottom: '0.75rem' }}>
            {t.emergency.body}
          </p>
          <p className="msp-note">{t.emergency.note}</p>
        </section>

        <section className="msp-section" aria-labelledby="help-title">
          <div className="msp-panel">
            <h2 id="help-title">{t.help.title}</h2>
            <p>{t.help.body}</p>
            <div className="msp-actions">
              <Link className="msp-btn msp-btn-primary" to={howTo}>
                {t.help.ctaHow}
              </Link>
              <Link className="msp-btn msp-btn-ghost" to={waitTo}>
                {t.help.ctaWait}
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
          <Link to={roadmapTo}>{t.footRoad}</Link>
          <Link to={waitTo}>{t.footWait}</Link>
        </div>
      </footer>
    </div>
  )
}
