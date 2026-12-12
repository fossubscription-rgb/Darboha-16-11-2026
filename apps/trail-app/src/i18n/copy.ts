export type Lang = 'en' | 'ar'

export const MOTTO = {
  en: 'Every path has a story.',
  ar: 'لِكُل دربٍ رواية',
} as const

export type AppCopy = {
  prototype: string
  prototypePrivate: string
  prototypeNoTip: string
  brandTrail: string
  motto: string
  langToggle: string
  langToggleAria: string
  metaCatalog: string
  metaDetail: string
  metaFollow: string
  metaLoading: string
  metaMissing: string
  catalog: {
    title: string
    lede: string
    liveOn: string
    liveCount: (n: number) => string
    liveOff: string
    loading: string
    filterDifficulty: string
    filterSeason: string
    filterAll: string
    emptyFiltered: string
    open: string
    follow: string
    published: string
    stub: string
  }
  detail: {
    start: string
    end: string
    nearby: string
    mapPath: string
    note: string
    noteDetailed: string
    follow: string
    all: string
    notFound: string
    notFoundBody: string
    back: string
    loading: string
  }
  follow: {
    details: string
    all: string
    onRoute: string
    defaultNote: string
    simulate: string
    pause: string
    restart: string
    reset: string
    faster: string
    slower: string
    followMeOn: string
    followMeOff: string
    tryGps: string
    useSim: string
    simPausedGps: string
    covered: (done: string, total: string) => string
    nearest: (m: number) => string
    nearestOff: string
    gpsUnavailable: string
    notFound: string
    notFoundBody: string
    loading: string
    deviceGps: string
    simulated: string
    published: string
    stub: string
  }
  map: {
    sim: string
    gps: string
    left: string
    bearing: string
    focus: string
    recenter: string
  }
  difficulty: Record<string, string>
  months: string[]
}

export const copy: Record<Lang, AppCopy> = {
  en: {
    prototype: 'Prototype',
    prototypePrivate: 'Private trail companion — not public marketing',
    prototypeNoTip: 'Do not tip-deploy to darboha.vercel.app',
    brandTrail: 'Trail',
    motto: MOTTO.en,
    langToggle: 'العربية',
    langToggleAria: 'Switch to Arabic',
    metaCatalog: 'Choose a trail',
    metaDetail: 'Trail details',
    metaFollow: 'Map follow mode',
    metaLoading: 'Loading',
    metaMissing: 'Missing trail',
    catalog: {
      title: 'Follow the path yourself',
      lede: 'Self-guided companion — open a trail, then follow on the map without a tour guide.',
      liveOn: 'Live source on',
      liveCount: (n) =>
        `${n} published ${n === 1 ? 'trail' : 'trails'} with map coords`,
      liveOff:
        'Live source off · stubs only. Add VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY in .env.local for published places.',
      loading: 'Checking for published places…',
      filterDifficulty: 'Difficulty',
      filterSeason: 'Season',
      filterAll: 'All',
      emptyFiltered: 'No trails match these filters.',
      open: 'Open trail',
      follow: 'Follow on map',
      published: 'Published',
      stub: 'Stub',
    },
    detail: {
      start: 'Start',
      end: 'End',
      nearby: 'Nearby on the map',
      mapPath: 'Map path',
      note: 'Prototype path uses start → amenity pins → end (not a surveyed GPX). Offline packs come later. Safety fields stay in admin.',
      noteDetailed:
        'Dense course path loaded (swim / bike / run). Approximate public geometry for the map companion — not a surveyed race-day GPX. Safety fields stay in admin.',
      follow: 'Follow on map',
      all: 'All trails',
      notFound: 'Trail not found',
      notFoundBody:
        'No stub or published place matched this slug (published rows need start + end map coords).',
      back: 'Back to trails',
      loading: 'Loading trail…',
    },
    follow: {
      details: 'Details',
      all: 'All',
      onRoute: 'On route',
      defaultNote:
        'Walk the route on the map. Gold = covered; turquoise = remaining.',
      simulate: 'Simulate walk',
      pause: 'Pause walk',
      restart: 'Restart walk',
      reset: 'Reset',
      faster: 'Faster',
      slower: 'Slower',
      followMeOn: 'Follow me on',
      followMeOff: 'Follow me off',
      tryGps: 'Try device GPS',
      useSim: 'Use simulate',
      simPausedGps: 'Sim paused (GPS on)',
      covered: (done, total) => `Covered ${done} of ~${total}. Offline packs later.`,
      nearest: (m) => `Nearest path point ≈ ${m} m away`,
      nearestOff: ' (you may be off the prototype line)',
      gpsUnavailable: 'Geolocation not available in this browser.',
      notFound: 'Trail not found',
      notFoundBody: 'No stub or published map trail for this slug.',
      loading: 'Loading map…',
      deviceGps: 'device GPS',
      simulated: 'simulated walk',
      published: 'published',
      stub: 'stub',
    },
    map: {
      sim: 'Sim',
      gps: 'GPS',
      left: 'Left',
      bearing: 'Bearing',
      focus: 'Focus',
      recenter: 'Recenter',
    },
    difficulty: {
      Easy: 'Easy',
      Moderate: 'Moderate',
      Hard: 'Hard',
      Expert: 'Expert',
      easy: 'Easy',
      moderate: 'Moderate',
      hard: 'Hard',
      expert: 'Expert',
      varies: 'Varies',
    },
    months: [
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
    ],
  },
  ar: {
    prototype: 'نموذج أولي',
    prototypePrivate: 'رفيق درب خاص — ليس الموقع التسويقي العام',
    prototypeNoTip: 'لا تنشر على darboha.vercel.app للإنتاج',
    brandTrail: 'درب',
    motto: MOTTO.ar,
    langToggle: 'English',
    langToggleAria: 'التبديل إلى الإنجليزية',
    metaCatalog: 'اختر درباً',
    metaDetail: 'تفاصيل الدرب',
    metaFollow: 'متابعة على الخريطة',
    metaLoading: 'جارٍ التحميل',
    metaMissing: 'درب غير موجود',
    catalog: {
      title: 'اتبع الدرب بنفسك',
      lede: 'رفيق إرشاد ذاتي — افتح درباً ثم تابع على الخريطة دون مرشد سياحي.',
      liveOn: 'المصدر الحي مفعّل',
      liveCount: (n) =>
        `${n} ${n === 1 ? 'درب منشور' : 'دروب منشورة'} بإحداثيات خريطة`,
      liveOff:
        'المصدر الحي متوقف · عيّنات فقط. أضف VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY في .env.local للأماكن المنشورة.',
      loading: 'جارٍ التحقق من الأماكن المنشورة…',
      filterDifficulty: 'الصعوبة',
      filterSeason: 'الموسم',
      filterAll: 'الكل',
      emptyFiltered: 'لا توجد دروب تطابق هذه المرشّحات.',
      open: 'فتح الدرب',
      follow: 'متابعة على الخريطة',
      published: 'منشور',
      stub: 'عيّنة',
    },
    detail: {
      start: 'البداية',
      end: 'النهاية',
      nearby: 'قريب على الخريطة',
      mapPath: 'مسار الخريطة',
      note: 'مسار النموذج: البداية ← نقاط المرافق ← النهاية (ليس GPX مسحياً). الحزم دون اتصال لاحقاً. حقول السلامة تبقى في لوحة الإدارة.',
      noteDetailed:
        'مسار كثيف محمّل (سباحة / دراجة / جري). هندسة تقريبية عامة لرفيق الخريطة — ليست GPX مسحياً ليوم السباق. حقول السلامة تبقى في لوحة الإدارة.',
      follow: 'متابعة على الخريطة',
      all: 'كل الدروب',
      notFound: 'الدرب غير موجود',
      notFoundBody:
        'لا عيّنة ولا مكان منشور يطابق هذا المسار (المنشور يحتاج إحداثيات بداية ونهاية).',
      back: 'العودة إلى الدروب',
      loading: 'جارٍ تحميل الدرب…',
    },
    follow: {
      details: 'التفاصيل',
      all: 'الكل',
      onRoute: 'على المسار',
      defaultNote: 'امشِ المسار على الخريطة. الذهبي = مغطى؛ التركواز = المتبقي.',
      simulate: 'محاكاة المشي',
      pause: 'إيقاف مؤقت',
      restart: 'إعادة المشي',
      reset: 'إعادة ضبط',
      faster: 'أسرع',
      slower: 'أبطأ',
      followMeOn: 'تتبّعني مفعّل',
      followMeOff: 'تتبّعني متوقف',
      tryGps: 'جرّب GPS الجهاز',
      useSim: 'استخدم المحاكاة',
      simPausedGps: 'المحاكاة متوقفة (GPS)',
      covered: (done, total) => `قطعت ${done} من نحو ${total}. الحزم دون اتصال لاحقاً.`,
      nearest: (m) => `أقرب نقطة على المسار ≈ ${m} م`,
      nearestOff: ' (قد تكون بعيداً عن خط النموذج)',
      gpsUnavailable: 'تحديد الموقع غير متاح في هذا المتصفح.',
      notFound: 'الدرب غير موجود',
      notFoundBody: 'لا عيّنة ولا درب منشور لهذه الصفحة.',
      loading: 'جارٍ تحميل الخريطة…',
      deviceGps: 'GPS الجهاز',
      simulated: 'مشي محاكى',
      published: 'منشور',
      stub: 'عيّنة',
    },
    map: {
      sim: 'محاكاة',
      gps: 'GPS',
      left: 'متبقٍ',
      bearing: 'اتجاه',
      focus: 'تركيز',
      recenter: 'إعادة التوسيط',
    },
    difficulty: {
      Easy: 'سهل',
      Moderate: 'متوسط',
      Hard: 'صعب',
      Expert: 'خبير',
      easy: 'سهل',
      moderate: 'متوسط',
      hard: 'صعب',
      expert: 'خبير',
      varies: 'متفاوت',
    },
    months: [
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
    ],
  },
}
