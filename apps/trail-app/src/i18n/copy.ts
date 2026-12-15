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
  nav: {
    label: string
    settings: string
    home: string
    explore: string
    library: string
  }
  home: {
    searchLabel: string
    searchPlaceholder: string
    featuredNearby: string
    featuredSeasonal: string
    featuredNearbyHint: string
    featuredSeasonalHint: string
    featuredGpsPending: string
    emptyFeatured: string
    categories: string
    categoriesHint: string
    filterToggle: string
    filterToggleHidden: string
    filterActiveCount: (n: number) => string
    filterClear: string
    seasonAll: string
    seasonNow: string
    seasonCool: string
    tripTypeLabel: string
    listTitle: string
    listCount: (n: number) => string
  }
  explore: {
    lede: string
  }
  journey: {
    tabJourney: string
    tabTrail: string
    lede: string
    fromHome: string
    fromHomePending: string
    fromHomeDenied: string
    fromDefaultHome: string
    driveHint: (mins: number) => string
    thereTitle: string
    thereHint: string
    backTitle: string
    backHint: string
    guideThere: string
    guideBack: string
    startTrail: string
    stopsTitle: string
    stopsHint: string
    stopClinic: string
    stopRestaurant: string
    stopCafe: string
    stopStore: string
    prototypeStop: string
    alongWay: (km: string) => string
    noTrailhead: string
    actionBar: string
    save: string
    saved: string
    more: string
    moreTrailDetails: string
    moreShare: string
    pathsTitle: string
    pathsHint: string
    pathsLoading: string
    pathsRoadKm: (km: string, mins: number) => string
    pathsTrailKm: (km: string) => string
    pathsFallback: string
    mapLabel: string
    legendRoads: string
    legendTrail: string
    legendHome: string
    legendTrailhead: string
    stopsLoading: string
    realStop: string
    osmStop: string
  }
  onboarding: {
    skip: string
    next: string
    back: string
    done: string
    dots: string
    stepOf: (n: number, total: number) => string
    slide1Title: string
    slide1Body: string
    slide2Title: string
    slide2Body: string
    slide3Title: string
    slide3Body: string
    slide4Title: string
    slide4Body: string
  }
  library: {
    lede: string
    favorites: string
    favoritesEmpty: string
    done: string
    doneEmpty: string
    backHome: string
  }
  settings: {
    lede: string
    profile: string
    profileName: string
    language: string
    account: string
    accountStub: string
    appearance: string
    appearanceHint: string
    back: string
    navLabels: string
    navLabelsHint: string
    theme: string
    themeLight: string
    themeDark: string
    glass: string
    glassLiquid: string
    glassSolid: string
    glassOpacity: string
    glassOpacityHint: string
    glassMoreClear: string
    glassMoreSolid: string
    units: string
    unitsStub: string
    privacy: string
    privacyStub: string
    about: string
    appName: string
    version: string
    buildNote: string
    buildNoteValue: string
    signOut: string
    signOutStub: string
    replayOnboarding: string
  }
  tripType: Record<'hike' | 'wadi' | 'coast', string>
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
    trailSection: string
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
    nav: {
      label: 'Main',
      settings: 'Settings',
      home: 'Home',
      explore: 'Explore',
      library: 'Library',
    },
    home: {
      searchLabel: 'Search trails',
      searchPlaceholder: 'Search trails (typos OK)…',
      featuredNearby: 'Nearby now',
      featuredSeasonal: 'Best now',
      featuredNearbyHint: 'Closest published + sample trails from your location.',
      featuredSeasonalHint:
        'Season / cooler-window picks while GPS is off — Nearby takes the top when location is on.',
      featuredGpsPending: 'Getting location for Nearby… showing seasonal picks for now.',
      emptyFeatured: 'No featured trails yet.',
      categories: 'Filters',
      categoriesHint: 'Difficulty, season, and trip type.',
      filterToggle: 'Filters',
      filterToggleHidden: 'Filters hidden',
      filterActiveCount: (n) =>
        `${n} active ${n === 1 ? 'filter' : 'filters'}`,
      filterClear: 'Clear filters',
      seasonAll: 'Any season',
      seasonNow: 'In season',
      seasonCool: 'Cool months',
      tripTypeLabel: 'Trip type',
      listTitle: 'Trails',
      listCount: (n) => `${n} ${n === 1 ? 'trail' : 'trails'}`,
    },
    explore: {
      lede: 'Browse every journey. Search forgives typos. Open one for the full trip — there, trail, and back.',
    },
    journey: {
      tabJourney: 'Journey',
      tabTrail: 'Trail',
      lede: 'Not only the trail — the whole trip there and back, guided in the app.',
      fromHome: 'From home',
      fromHomePending: 'Getting your location…',
      fromHomeDenied: 'Location off — using Muscat as home for the prototype.',
      fromDefaultHome: 'From Muscat (prototype home)',
      driveHint: (mins) => `About ${mins} min drive (rough)`,
      thereTitle: 'Getting there',
      thereHint:
        'Follow the approach in the app: home → useful stops → trailhead.',
      backTitle: 'Way back',
      backHint: 'Same idea in reverse — trailhead → stops → home.',
      guideThere: 'Guide me there',
      guideBack: 'Guide me back',
      startTrail: 'Start the trail',
      stopsTitle: 'On the way',
      stopsHint:
        'Real clinics, cafés, restaurants, and stores when we have them — samples only as a last resort.',
      stopClinic: 'Clinic',
      stopRestaurant: 'Restaurant',
      stopCafe: 'Café',
      stopStore: 'Store',
      prototypeStop: 'Sample stop',
      alongWay: (km) => `${km} from home`,
      noTrailhead: 'No trailhead coordinates yet for this place.',
      actionBar: 'Trail actions',
      save: 'Save',
      saved: 'Saved',
      more: 'More',
      moreTrailDetails: 'Trail details',
      moreShare: 'Share (soon)',
      pathsTitle: 'Paths',
      pathsHint:
        'Roads there and back, plus the trail itself — all shown here before you start.',
      pathsLoading: 'Drawing road paths…',
      pathsRoadKm: (km, mins) => `Roads · ${km} · ~${mins} min`,
      pathsTrailKm: (km) => `Trail · ${km}`,
      pathsFallback:
        'Road routing unavailable right now — showing straight approach until roads load.',
      mapLabel: 'Journey paths map',
      legendRoads: 'Roads (there / back)',
      legendTrail: 'Trail path',
      legendHome: 'Home',
      legendTrailhead: 'Trailhead',
      stopsLoading: 'Looking up real stops nearby…',
      realStop: 'Place stop',
      osmStop: 'OpenStreetMap',
    },
    onboarding: {
      skip: 'Skip',
      next: 'Next',
      back: 'Back',
      done: 'Got it',
      dots: 'Onboarding steps',
      stepOf: (n, total) => `${n} / ${total}`,
      slide1Title: 'The whole journey',
      slide1Body:
        'Darboha Trail is not trail-only. See the trip from home → useful stops → trailhead, then the path, then the way back.',
      slide2Title: 'Find the right trip',
      slide2Body:
        'Home shows Best now. Filters (difficulty, season, trip type) stay tucked top-right until you need them.',
      slide3Title: 'Save · Trail · More',
      slide3Body:
        'On a journey page, the sticky footer saves favorites, jumps into the trail, or opens More for guide-there / guide-back.',
      slide4Title: 'Follow on the map',
      slide4Body:
        'Open Guide me there, Start the trail, or Guide me back. Walk along roads and the trail with map follow — no Google Navigation billing.',
    },
    library: {
      lede: 'Favorites and trips you’ve already done — saved here once accounts ship.',
      favorites: 'Favorites',
      favoritesEmpty: 'No favorites yet. Tap Save on a journey page.',
      done: 'Trips done',
      doneEmpty: 'Completed follows will land here.',
      backHome: 'Back to Home',
    },
    settings: {
      lede: 'Profile, appearance, and app preferences.',
      profile: 'Profile',
      profileName: 'Trail companion',
      language: 'Language',
      account: 'Account',
      accountStub: 'Guest · sign-in later (private prototype)',
      appearance: 'Appearance',
      appearanceHint:
        'Navbar labels, light/dark, liquid glass, and transparency.',
      back: '← Settings',
      navLabels: 'Navbar wording',
      navLabelsHint: 'Show Home / Explore / Library / Settings under icons',
      theme: 'Theme',
      themeLight: 'Light',
      themeDark: 'Dark',
      glass: 'Navbar finish',
      glassLiquid: 'Liquid glass',
      glassSolid: 'Solid',
      glassOpacity: 'Glass transparency',
      glassOpacityHint:
        'How see-through the floating navbar is. Only applies in Liquid glass.',
      glassMoreClear: 'Clearer',
      glassMoreSolid: 'More solid',
      units: 'Units',
      unitsStub: 'Metric (km) — toggle later',
      privacy: 'Privacy & location',
      privacyStub:
        'Nearby uses device GPS only in this browser session. No account sync yet.',
      about: 'App info',
      appName: 'App',
      version: 'Version',
      buildNote: 'Note',
      buildNoteValue: 'Private prototype — not marketing tip-deploy',
      signOut: 'Sign out',
      signOutStub: 'No signed-in session yet — guest mode stays on.',
      replayOnboarding: 'Replay intro',
    },
    tripType: {
      hike: 'Hike',
      wadi: 'Wadi',
      coast: 'Coast',
    },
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
      trailSection: 'On the trail',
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
    nav: {
      label: 'الرئيسي',
      settings: 'الإعدادات',
      home: 'الرئيسية',
      explore: 'استكشف',
      library: 'المكتبة',
    },
    home: {
      searchLabel: 'بحث في الدروب',
      searchPlaceholder: 'ابحث عن درب (الأخطاء الإملائية مقبولة)…',
      featuredNearby: 'قريب الآن',
      featuredSeasonal: 'الأفضل الآن',
      featuredNearbyHint: 'أقرب الدروب المنشورة والعيّنات من موقعك.',
      featuredSeasonalHint:
        'اختيارات الموسم / الجو المعتدل بينما GPS متوقف — القريب يتصدّر عند تفعيل الموقع.',
      featuredGpsPending: 'جارٍ جلب الموقع للقريب… نعرض اختيارات الموسم مؤقتاً.',
      emptyFeatured: 'لا دروب مميزة بعد.',
      categories: 'المرشّحات',
      categoriesHint: 'الصعوبة والموسم ونوع الرحلة.',
      filterToggle: 'مرشّحات',
      filterToggleHidden: 'المرشّحات مخفية',
      filterActiveCount: (n) =>
        `${n} ${n === 1 ? 'مرشّح نشط' : 'مرشّحات نشطة'}`,
      filterClear: 'مسح المرشّحات',
      seasonAll: 'أي موسم',
      seasonNow: 'في الموسم',
      seasonCool: 'أشهر باردة',
      tripTypeLabel: 'نوع الرحلة',
      listTitle: 'الدروب',
      listCount: (n) => `${n} ${n === 1 ? 'درب' : 'دروب'}`,
    },
    explore: {
      lede: 'تصفّح كل الرحلات. البحث يتسامح مع الأخطاء. افتح للرحلة كاملة — الذهاب والدرب والعودة.',
    },
    journey: {
      tabJourney: 'الرحلة',
      tabTrail: 'الدرب',
      lede: 'ليس الدرب فقط — الرحلة كاملة ذهاباً وإياباً، بإرشاد من التطبيق.',
      fromHome: 'من المنزل',
      fromHomePending: 'جارٍ جلب موقعك…',
      fromHomeDenied: 'الموقع متوقف — نستخدم مسقط كمنزل للنموذج.',
      fromDefaultHome: 'من مسقط (منزل النموذج)',
      driveHint: (mins) => `نحو ${mins} دقيقة بالسيارة (تقريبي)`,
      thereTitle: 'الطريق إليه',
      thereHint: 'اتبع الوصول في التطبيق: المنزل ← توقفات مفيدة ← بداية الدرب.',
      backTitle: 'طريق العودة',
      backHint: 'نفس الفكرة بالعكس — بداية الدرب ← توقفات ← المنزل.',
      guideThere: 'أرشدني إليه',
      guideBack: 'أرشدني للعودة',
      startTrail: 'ابدأ الدرب',
      stopsTitle: 'في الطريق',
      stopsHint:
        'عيادات ومقاهٍ ومطاعم ومتاجر حقيقية عند توفرها — العيّنات فقط كحل أخير.',
      stopClinic: 'عيادة',
      stopRestaurant: 'مطعم',
      stopCafe: 'مقهى',
      stopStore: 'متجر',
      prototypeStop: 'توقف عيّنة',
      alongWay: (km) => `${km} من المنزل`,
      noTrailhead: 'لا إحداثيات لبداية الدرب لهذا المكان بعد.',
      actionBar: 'إجراءات الدرب',
      save: 'حفظ',
      saved: 'محفوظ',
      more: 'المزيد',
      moreTrailDetails: 'تفاصيل الدرب',
      moreShare: 'مشاركة (قريباً)',
      pathsTitle: 'المسارات',
      pathsHint:
        'طرق الذهاب والعودة، والدرب نفسه — كلها هنا قبل أن تبدأ.',
      pathsLoading: 'جارٍ رسم مسارات الطرق…',
      pathsRoadKm: (km, mins) => `الطرق · ${km} · ~${mins} د`,
      pathsTrailKm: (km) => `الدرب · ${km}`,
      pathsFallback:
        'توجيه الطرق غير متاح الآن — نعرض مساراً مستقيماً حتى تُحمَّل الطرق.',
      mapLabel: 'خريطة مسارات الرحلة',
      legendRoads: 'الطرق (ذهاب / عودة)',
      legendTrail: 'مسار الدرب',
      legendHome: 'المنزل',
      legendTrailhead: 'بداية الدرب',
      stopsLoading: 'جارٍ البحث عن توقفات حقيقية قريبة…',
      realStop: 'توقف المكان',
      osmStop: 'OpenStreetMap',
    },
    onboarding: {
      skip: 'تخطّي',
      next: 'التالي',
      back: 'رجوع',
      done: 'حسناً',
      dots: 'خطوات التعريف',
      stepOf: (n, total) => `${n} / ${total}`,
      slide1Title: 'الرحلة كاملة',
      slide1Body:
        'درب داربوها ليس الدرب فقط. ترى الرحلة من المنزل ← توقفات مفيدة ← بداية الدرب، ثم المسار، ثم طريق العودة.',
      slide2Title: 'اعثر على الرحلة المناسبة',
      slide2Body:
        'الرئيسية تعرض الأفضل الآن. المرشّحات (الصعوبة والموسم ونوع الرحلة) تبقى أعلى اليمين حتى تحتاجها.',
      slide3Title: 'حفظ · الدرب · المزيد',
      slide3Body:
        'في صفحة الرحلة، الشريط السفلي يحفظ المفضّلات، يدخل الدرب، أو يفتح المزيد لإرشاد الذهاب / العودة.',
      slide4Title: 'تابع على الخريطة',
      slide4Body:
        'افتح أرشدني إليه، أو ابدأ الدرب، أو أرشدني للعودة. امشِ على الطرق والدرب مع التتبّع — دون فوترة Google Navigation.',
    },
    library: {
      lede: 'المفضّلات والرحلات التي أنهيتها — تُحفظ هنا عند توفر الحسابات.',
      favorites: 'المفضّلات',
      favoritesEmpty: 'لا مفضّلات بعد. اضغط حفظ في صفحة الرحلة.',
      done: 'رحلات مكتملة',
      doneEmpty: 'المتابعات المكتملة ستظهر هنا.',
      backHome: 'العودة للرئيسية',
    },
    settings: {
      lede: 'الملف الشخصي والمظهر وتفضيلات التطبيق.',
      profile: 'الملف الشخصي',
      profileName: 'رفيق الدرب',
      language: 'اللغة',
      account: 'الحساب',
      accountStub: 'ضيف · تسجيل الدخول لاحقاً (نموذج خاص)',
      appearance: 'المظهر',
      appearanceHint: 'نصوص الشريط، فاتح/داكن، الزجاج السائل، والشفافية.',
      back: '→ الإعدادات',
      navLabels: 'كلمات الشريط',
      navLabelsHint: 'إظهار الرئيسية / استكشف / المكتبة / الإعدادات تحت الأيقونات',
      theme: 'السمة',
      themeLight: 'فاتح',
      themeDark: 'داكن',
      glass: 'مظهر الشريط',
      glassLiquid: 'زجاج سائل',
      glassSolid: 'صلب',
      glassOpacity: 'شفافية الزجاج',
      glassOpacityHint: 'مدى شفافية شريط التنقل العائم. يعمل مع الزجاج السائل فقط.',
      glassMoreClear: 'أوضح',
      glassMoreSolid: 'أكثر صلابة',
      units: 'الوحدات',
      unitsStub: 'متري (كم) — التبديل لاحقاً',
      privacy: 'الخصوصية والموقع',
      privacyStub:
        'القريب يستخدم GPS الجهاز في هذه الجلسة فقط. لا مزامنة حساب بعد.',
      about: 'معلومات التطبيق',
      appName: 'التطبيق',
      version: 'الإصدار',
      buildNote: 'ملاحظة',
      buildNoteValue: 'نموذج خاص — ليس نشراً تسويقياً',
      signOut: 'تسجيل الخروج',
      signOutStub: 'لا جلسة مسجّلة بعد — يبقى وضع الضيف.',
      replayOnboarding: 'إعادة التعريف',
    },
    tripType: {
      hike: 'مشي',
      wadi: 'وادي',
      coast: 'ساحل',
    },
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
      trailSection: 'على الدرب',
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
