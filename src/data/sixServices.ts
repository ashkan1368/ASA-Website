/**
 * ASA — Fix Package Phase 2: the six display services.
 *
 * The six services (آسا همراه، غذا، سلامت، نشاط، خانه، گزارش) are the
 * site's DISPLAY and content model — their texts are the colleague's,
 * verbatim in Persian (ASA Fix Package plan §5.2 / §1.2), with faithful
 * English translations. Ordering, checkout and the admin keep running
 * on the three TECHNICAL services in the database (hamrah / khoraak /
 * pezeshk); the mapping below is the documented bridge between the two
 * models (plan §5.2 "اتصال به سیستم موجود"):
 *
 *   آسا همراه  → hamrah   (flagship order item asa-h-01)
 *   آسا غذا    → khoraak  (flagship order item asa-k-01)
 *   آسا سلامت  → pezeshk  (flagship order item asa-p-01)
 *   آسا نشاط   → hamrah   (flagship order item asa-h-01)
 *   آسا خانه   → hamrah   (flagship order item asa-h-01)
 *   آسا گزارش  → hamrah   (flagship order item asa-h-01)
 *
 * A consultation request from a display service pre-selects its
 * flagship technical service in the existing order drawer; nothing
 * about ordering, prices or order history changes.
 *
 * CMS: every string below is ALSO a public.site_content row (section
 * "sixServices", keys six.*) seeded by scripts/generate-content-seed.mjs
 * (step 3). The public section reads the live CMS value first and falls
 * back to the text here, so an admin edits a service's name, tagline,
 * description, includes/excludes, price basis, visibility
 * (six.<slug>.active = true/false) and order (six.<slug>.sort) in
 * Admin → Content → «شش خدمت» — exactly like the rest of the site's
 * copy. Clearing a CMS value restores the built-in text below.
 */

export type SixServiceSlug =
  | 'hamrah'
  | 'ghaza'
  | 'salamat'
  | 'neshat'
  | 'khaneh'
  | 'gozaresh';

export interface SixServiceMeta {
  slug: SixServiceSlug;
  /** Technical department this display service maps onto. */
  technicalDepartment: 'hamrah' | 'khoraak' | 'pezeshk';
  /** Flagship technical service pre-selected by its consultation CTA. */
  flagshipServiceId: string;
}

export const SIX_SERVICES_META: SixServiceMeta[] = [
  { slug: 'hamrah', technicalDepartment: 'hamrah', flagshipServiceId: 'asa-h-01' },
  { slug: 'ghaza', technicalDepartment: 'khoraak', flagshipServiceId: 'asa-k-01' },
  { slug: 'salamat', technicalDepartment: 'pezeshk', flagshipServiceId: 'asa-p-01' },
  { slug: 'neshat', technicalDepartment: 'hamrah', flagshipServiceId: 'asa-h-01' },
  { slug: 'khaneh', technicalDepartment: 'hamrah', flagshipServiceId: 'asa-h-01' },
  { slug: 'gozaresh', technicalDepartment: 'hamrah', flagshipServiceId: 'asa-h-01' },
];

export const SIX_SERVICE_SLUGS: SixServiceSlug[] = [
  'hamrah',
  'ghaza',
  'salamat',
  'neshat',
  'khaneh',
  'gozaresh',
];

// Section-level copy (positioning, definition, capability list, chrome).
// Plain literals on purpose: scripts/generate-content-seed.mjs parses
// this object to build the CMS step-3 seed, so keep it free of TS-only
// syntax inside the literal.
export const SIX_SECTION_CONTENT = {
  eyebrowFa: 'خدمات آسا',
  eyebrowEn: 'ASA Services',
  titleFa: 'شش خدمت آسا',
  titleEn: "ASA's Six Services",
  positioningFa:
    'خدمات همراهی، توجه و مراقبت انسانی از عزیزان، به نمایندگی از خانواده‌هایی که دور از آن‌ها زندگی می‌کنند. یک همراه قابل اعتماد برای خانواده‌هایی که از عزیزانشون دور زندگی میکنند',
  positioningEn:
    'Companionship, attention and human care for your loved ones, on behalf of the families who live far away from them. A trusted companion for families who live far from their loved ones.',
  definitionFa:
    'اسا، خدمات همراهی و حمایت انسانی از عزیزان شما؛ برای روزهایی که نمی‌توانید کنارشان باشید.',
  definitionEn:
    'ASA is companionship and human support for your loved ones — for the days you cannot be by their side.',
  capabilitiesTitleFa: 'خدماتی که اسا ارائه می‌دهد',
  capabilitiesTitleEn: 'What ASA Provides',
  capabilitiesFa: [
    'هم‌صحبتی و ملاقات منظم',
    'همراهی در پیاده‌روی و تفریح',
    'همراهی برای خرید و امور اداری',
    'همراهی در مراجعه به پزشک، بدون انجام خدمات درمانی',
    'خرید و تهیه مایحتاج',
    'تماس تصویری و ارتباط با خانواده',
    'ارسال هدیه و برنامه‌ریزی مناسبت‌ها',
    'گزارش ملاقات‌ها به خانواده',
  ],
  capabilitiesEn: [
    'Regular companionship and visits',
    'Accompaniment on walks and outings',
    'Accompaniment for shopping and errands',
    'Accompaniment to doctor visits, without providing any medical services',
    'Buying and preparing household essentials',
    'Video calls and staying connected with the family',
    'Sending gifts and planning special occasions',
    'Visit reports sent to the family',
  ],
  selectHintFa:
    'برای دیدن توضیح هر خدمت، روی آن کلیک کنید؛ توضیح کاملش همین‌جا، زیر همین ردیف باز می‌شود.',
  selectHintEn:
    'Select a service and its full explanation opens right here, below this row.',
  includesTitleFa: 'شامل چه چیزهایی می‌شود',
  includesTitleEn: "What's Included",
  excludesTitleFa: 'شامل چه چیزهایی نمی‌شود',
  excludesTitleEn: "What's Not Included",
  priceBasisTitleFa: 'مبنای قیمت',
  priceBasisTitleEn: 'How It Is Priced',
  consultCtaFa: 'درخواست مشاوره',
  consultCtaEn: 'Request Consultation',
};

// Per-service display content. FA descriptions are the colleague's
// texts verbatim; includes/excludes/price-basis lines are drawn only
// from the colleague's texts and tariff notes (plan §5.2 and §7).
// Plain literals on purpose (seed generator parses this array).
export const SIX_SERVICES_CONTENT = [
  {
    slug: 'hamrah',
    nameFa: 'آسا همراه',
    nameEn: 'Asa Hamrah',
    taglineFa: 'همراهی و هم‌صحبتی و کمک در امور روزمره',
    taglineEn: 'Companionship, conversation and help with everyday tasks',
    descriptionFa:
      'همراهی و هم‌صحبتی با عزیزان شما، حضور در کنار آن‌ها و کمک در انجام امور روزمره، تا حتی در نبود شما احساس تنهایی نکنند.',
    descriptionEn:
      'Companionship and conversation for your loved ones — being present beside them and helping with everyday tasks, so they never feel alone, even when you are away.',
    includesFa: [
      'هم‌صحبتی و ملاقات منظم',
      'حضور در کنار عزیزان شما',
      'کمک در انجام امور روزمره',
    ],
    includesEn: [
      'Regular companionship and conversation',
      'Being present beside your loved ones',
      'Help with everyday tasks',
    ],
    excludesFa: [],
    excludesEn: [],
    priceBasisFa: 'بر اساس بسته‌های اشتراک ماهانه آسا همراه محاسبه می‌شود.',
    priceBasisEn: 'Priced through the Asa Hamrah monthly subscription packages.',
    noteFa: '',
    noteEn: '',
  },
  {
    slug: 'ghaza',
    nameFa: 'آسا غذا',
    nameEn: 'Asa Ghaza',
    taglineFa: 'غذای مناسب و دلخواه، هماهنگ‌شده تا در منزل',
    taglineEn: 'Suitable, favourite meals, delivered to their home',
    descriptionFa:
      'تهیه و سفارش غذای مناسب و دلخواه عزیزان شما و هماهنگی برای ارسال آن به منزل، تا از تغذیه و وعده‌های غذایی‌شان آسوده‌خاطر باشید.',
    descriptionEn:
      'Preparing and ordering suitable food your loved ones enjoy, and coordinating its delivery to their home, so you can feel at ease about their nutrition and meals.',
    includesFa: [
      'تهیه و سفارش غذای مناسب و دلخواه',
      'هماهنگی برای ارسال غذا به منزل',
      'خرید و تهیه مایحتاج',
    ],
    includesEn: [
      'Preparing and ordering suitable food they enjoy',
      'Coordinating delivery of meals to their home',
      'Buying and preparing household essentials',
    ],
    excludesFa: [],
    excludesEn: [],
    priceBasisFa:
      'بر اساس قیمت واقعی غذا، هزینه ارسال و کارمزد هماهنگی محاسبه می‌شود.',
    priceBasisEn:
      'Calculated from the real cost of the food, the delivery fee, and a coordination fee.',
    noteFa: '',
    noteEn: '',
  },
  {
    slug: 'salamat',
    nameFa: 'آسا سلامت',
    nameEn: 'Asa Salamat',
    taglineFa: 'هماهنگی و همراهی در مراجعه به پزشک',
    taglineEn: 'Coordination and accompaniment for medical visits',
    descriptionFa:
      'هماهنگی و همراهی در دریافت خدمات پزشکی، تنظیم وقت ملاقات، همراهی در مراجعه به پزشک و پیگیری امور مربوط به ویزیت، با هدف آسان‌تر شدن دسترسی عزیزان شما به خدمات درمانی',
    descriptionEn:
      'Coordinating and accompanying your loved ones in receiving medical services — booking appointments, accompanying them to the doctor, and following up on visit matters — to make their access to healthcare easier.',
    includesFa: [
      'تنظیم وقت ملاقات و هماهنگی دریافت خدمات پزشکی',
      'همراهی در مراجعه به پزشک',
      'پیگیری امور مربوط به ویزیت',
    ],
    includesEn: [
      'Booking appointments and coordinating medical services',
      'Accompaniment to doctor visits',
      'Following up on visit matters',
    ],
    excludesFa: ['انجام خدمات درمانی', 'خدمات پرستاری'],
    excludesEn: ['Providing medical treatment', 'Nursing services'],
    priceBasisFa:
      'شامل هماهنگی و همراهی در مراجعه پزشکی است؛ هزینه پزشک، آزمایش و حمل‌ونقل جداست.',
    priceBasisEn:
      'Covers coordination and accompaniment for medical visits; doctor, laboratory and transport costs are separate.',
    noteFa:
      'اسا خدمات درمانی یا پرستاری ارائه نمی‌کند و نقش آن هماهنگی و همراهی است.',
    noteEn:
      "ASA does not provide treatment or nursing services; ASA's role is coordination and accompaniment.",
  },
  {
    slug: 'neshat',
    nameFa: 'آسا نشاط',
    nameEn: 'Asa Neshat',
    taglineFa: 'تفریح و فعالیت‌های شاد، متناسب با علاقه عزیزان شما',
    taglineEn: 'Joyful outings and activities, matched to their interests',
    descriptionFa:
      'برنامه‌ریزی تفریحات و فعالیت‌های شاد و متناسب با علاقه عزیزان شما؛ از پیاده‌روی و گردش گرفته تا سرگرمی‌های اجتماعی و فرهنگی برای داشتن روزهایی پرنشاط‌تر.',
    descriptionEn:
      "Planning joyful outings and activities matched to your loved ones' interests — from walks and excursions to social and cultural entertainment — for brighter, more cheerful days.",
    includesFa: [
      'برنامه‌ریزی تفریحات متناسب با علاقه عزیزان شما',
      'همراهی در پیاده‌روی و گردش',
      'سرگرمی‌های اجتماعی و فرهنگی',
    ],
    includesEn: [
      'Planning outings matched to their interests',
      'Accompaniment on walks and excursions',
      'Social and cultural entertainment',
    ],
    excludesFa: [],
    excludesEn: [],
    priceBasisFa:
      'شامل دستمزد همراه و برنامه‌ریزی است؛ بلیت، غذا و هزینه‌های تفریح جداگانه‌اند.',
    priceBasisEn:
      "Covers the companion's fee and planning; tickets, food and outing costs are separate.",
    noteFa: '',
    noteEn: '',
  },
  {
    slug: 'khaneh',
    nameFa: 'آسا خانه',
    nameEn: 'Asa Khaneh',
    taglineFa: 'امور روزمره منزل، خرید و نظافت سبک',
    taglineEn: 'Everyday home tasks, shopping and light tidying',
    descriptionFa:
      'کمک در امور روزمره منزل، خرید مایحتاج، مرتب‌سازی و نظافت سبک خانه و رسیدگی به کارهایی که انجام آن‌ها به تنهایی دشوار است',
    descriptionEn:
      'Help with everyday home tasks: buying essentials, tidying and light cleaning, and taking care of the things that are hard to manage alone.',
    includesFa: [
      'خرید مایحتاج',
      'مرتب‌سازی و نظافت سبک خانه',
      'رسیدگی به کارهای روزمره منزل',
    ],
    includesEn: [
      'Buying household essentials',
      'Tidying and light home cleaning',
      'Taking care of everyday home tasks',
    ],
    excludesFa: ['نظافت تخصصی و سنگین'],
    excludesEn: ['Specialist or heavy cleaning'],
    priceBasisFa:
      'شامل امور سبک منزل و رسیدگی روزمره است، نه نظافت تخصصی و سنگین.',
    priceBasisEn:
      'Covers light home help and everyday care of the home, not specialist or heavy cleaning.',
    noteFa: '',
    noteEn: '',
  },
  {
    slug: 'gozaresh',
    nameFa: 'آسا گزارش',
    nameEn: 'Asa Gozaresh',
    taglineFa: 'گزارش منظم متنی و تصویری از ملاقات‌ها',
    taglineEn: 'Regular written and photo reports from every visit',
    descriptionFa:
      'با گزارش‌های منظم متنی و تصویری از ملاقات‌ها و فعالیت‌های انجام‌شده، شما را در جریان حال و احوال عزیزانتان قرار می‌دهیم تا با وجود فاصله، همیشه از آن‌ها باخبر باشید',
    descriptionEn:
      "With regular written and photo reports of visits and activities, we keep you informed of your loved ones' wellbeing, so that despite the distance you always know how they are.",
    includesFa: [
      'گزارش متنی منظم از ملاقات‌ها',
      'گزارش تصویری از فعالیت‌های انجام‌شده',
      'اطلاع‌رسانی مستمر به خانواده',
    ],
    includesEn: [
      'Regular written reports of visits',
      'Photo reports of completed activities',
      'Ongoing updates for the family',
    ],
    excludesFa: [],
    excludesEn: [],
    priceBasisFa:
      'گزارش‌ها بخشی از خدمت ملاقات‌اند و پس از هر ملاقات برای خانواده ارسال می‌شوند.',
    priceBasisEn:
      'Reports are part of the visit service and are sent to the family after every visit.',
    noteFa: '',
    noteEn: '',
  },
];
