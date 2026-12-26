/**
 * ASA — Fix Package Phase 2: the six display services.
 *
 * The six services, in Ashk's priority order (2026-12-26):
 * آسا همراه، آسا سلامت، آسا نشاط، آسا خانه، آسا غذا، آسا گزارش — are the
 * site's DISPLAY and content model — their texts are the colleague's,
 * verbatim in Persian (ASA Fix Package plan §5.2 / §1.2), with faithful
 * English translations. Ordering, checkout and the admin keep running
 * on the three TECHNICAL services in the database (hamrah / khoraak /
 * pezeshk); the mapping below is the documented bridge between the two
 * models (plan §5.2 "اتصال به سیستم موجود"):
 *
 *   آسا همراه  → hamrah   (flagship order item asa-h-01)
 *   آسا سلامت  → pezeshk  (flagship order item asa-p-01)
 *   آسا نشاط   → hamrah   (flagship order item asa-h-01)
 *   آسا خانه   → hamrah   (flagship order item asa-h-01)
 *   آسا غذا    → khoraak  (flagship order item asa-k-01)
 *   آسا گزارش  → hamrah   (flagship order item asa-h-01)
 *
 * Pricing (2026-12-26): base rate 2,200,000 Toman/hour; a visit is
 * 2 hours plus a same-day report. Transport is free in Tehran
 * districts 1–6; outside districts 1–6, over 20 km, or in peak
 * traffic a surcharge of 1% of the hourly rate per hour
 * (22,000 Toman/hour) applies.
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
  | 'salamat'
  | 'neshat'
  | 'khaneh'
  | 'ghaza'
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
  { slug: 'salamat', technicalDepartment: 'pezeshk', flagshipServiceId: 'asa-p-01' },
  { slug: 'neshat', technicalDepartment: 'hamrah', flagshipServiceId: 'asa-h-01' },
  { slug: 'khaneh', technicalDepartment: 'hamrah', flagshipServiceId: 'asa-h-01' },
  { slug: 'ghaza', technicalDepartment: 'khoraak', flagshipServiceId: 'asa-k-01' },
  { slug: 'gozaresh', technicalDepartment: 'hamrah', flagshipServiceId: 'asa-h-01' },
];

export const SIX_SERVICE_SLUGS: SixServiceSlug[] = [
  'hamrah',
  'salamat',
  'neshat',
  'khaneh',
  'ghaza',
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
    'در کارهای اداری، مراجعات درمانی و خرید خانه همراهشان هستیم. خیال شما راحت باشد، عزیزانتان دست تنها نیستند. دیگر فاصله‌ها مهم نیستند، وقتی کسی هست که همراه عزیزانتان باشد. با اینکه دور هستید، اما کنارشان هستید.',
  positioningEn:
    'We accompany them in administrative errands, medical visits and home shopping. Rest assured — your loved ones are not on their own. Distance no longer matters when someone is there beside your loved ones. Though you are far away, you are still by their side.',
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

// Per-service display content in Ashk's priority order
// (2026-12-26): همراه، سلامت، نشاط، خانه، غذا، گزارش.
// Plain literals on purpose (seed generator parses this array).
export const SIX_SERVICES_CONTENT = [
  {
    slug: 'hamrah',
    nameFa: 'آسا همراه',
    nameEn: 'Asa Hamrah',
    taglineFa: 'همراهی و هم‌صحبتی و کمک در کارهای اداری و روزمره',
    taglineEn: 'Companionship, conversation and help with administrative and everyday tasks',
    descriptionFa:
      'همراهی و هم‌صحبتی با عزیزان شما، حضور در کنار آن‌ها و کمک در کارهای اداری، مراجعات رسمی و روزمره، تا حتی در نبود شما احساس تنهایی نکنند و کارهایشان با خیال راحت انجام شود.',
    descriptionEn:
      'Companionship and conversation for your loved ones — being present beside them and helping with administrative errands and official and everyday visits, so they never feel alone, even when you are away, and their tasks are taken care of with peace of mind.',
    includesFa: [
      'هم‌صحبتی و ملاقات منظم',
      'حضور در کنار عزیزان شما',
      'همراهی در کارهای اداری و مراجعات رسمی و روزمره',
      'کمک در انجام امور روزمره',
    ],
    includesEn: [
      'Regular companionship and conversation',
      'Being present beside your loved ones',
      'Accompaniment for administrative errands and official and everyday visits',
      'Help with everyday tasks',
    ],
    excludesFa: [],
    excludesEn: [],
    priceBasisFa:
      'بر اساس بسته‌های آسا محاسبه می‌شود؛ نرخ پایه ساعتی ۲٬۲۰۰٬۰۰۰ تومان و هر ملاقات دو ساعت همراه با گزارش همان روز است. ایاب‌وذهاب در مناطق ۱ تا ۶ تهران رایگان است.',
    priceBasisEn:
      'Priced through the ASA packages; the base rate is 2,200,000 Toman per hour and each visit lasts 2 hours with a same-day report. Transport is free in Tehran districts 1–6.',
    noteFa: '',
    noteEn: '',
  },
  {
    slug: 'salamat',
    nameFa: 'آسا سلامت',
    nameEn: 'Asa Salamat',
    taglineFa: 'همراهی در مراجعات درمانی و هماهنگی نوبت‌ها',
    taglineEn: 'Accompaniment for medical visits and appointment coordination',
    descriptionFa:
      'همراهی در مراجعات درمانی عزیزان شما، رزرو ویزیت، هماهنگی‌های آزمایشگاه، تصویربرداری، فیزیوتراپی و… و یادآوری نوبت‌ها، تا دسترسی به خدمات درمانی برایشان آسان و بدون دغدغه باشد؛ بدون ارائه خدمات درمانی یا پرستاری.',
    descriptionEn:
      'Accompanying your loved ones on medical visits, booking appointments, coordinating laboratory tests, imaging, physiotherapy and more, and reminding them of appointments — so access to healthcare is easy and worry-free. ASA does not provide treatment or nursing services.',
    includesFa: [
      'همراهی در مراجعات درمانی',
      'رزرو ویزیت پزشک',
      'هماهنگی‌های آزمایشگاه، تصویربرداری، فیزیوتراپی و…',
      'یادآوری نوبت‌ها',
      'پیگیری امور مربوط به ویزیت',
    ],
    includesEn: [
      'Accompaniment on medical visits',
      'Booking doctor appointments',
      'Coordinating laboratory tests, imaging, physiotherapy and more',
      'Appointment reminders',
      'Following up on visit matters',
    ],
    excludesFa: ['انجام خدمات درمانی', 'خدمات پرستاری'],
    excludesEn: ['Providing medical treatment', 'Nursing services'],
    priceBasisFa:
      'شامل هماهنگی و همراهی در مراجعات درمانی است؛ هزینه پزشک و آزمایش جداست و ایاب‌وذهاب در مناطق ۱ تا ۶ تهران رایگان است.',
    priceBasisEn:
      'Covers coordination and accompaniment for medical visits; doctor and laboratory costs are separate, and transport is free in Tehran districts 1–6.',
    noteFa:
      'آسا خدمات درمانی یا پرستاری ارائه نمی‌کند و نقش آن هماهنگی و همراهی است.',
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
      'شامل همراهی و برنامه‌ریزی است؛ بلیت، غذا و هزینه‌های تفریح جداگانه‌اند و ایاب‌وذهاب در مناطق ۱ تا ۶ تهران رایگان است.',
    priceBasisEn:
      'Covers accompaniment and planning; tickets, food and outing costs are separate, and transport is free in Tehran districts 1–6.',
    noteFa: '',
    noteEn: '',
  },
  {
    slug: 'khaneh',
    nameFa: 'آسا خانه',
    nameEn: 'Asa Khaneh',
    taglineFa: 'امور روزمره منزل، خرید، نظافت سبک و هماهنگی تعمیرات',
    taglineEn: 'Everyday home tasks, shopping, light tidying and repair coordination',
    descriptionFa:
      'کمک در امور روزمره منزل، خرید مایحتاج، مرتب‌سازی و نظافت سبک خانه، هماهنگی تعمیرات و رسیدگی به کارهایی که انجام آن‌ها به تنهایی دشوار است',
    descriptionEn:
      'Help with everyday home tasks: buying essentials, tidying and light cleaning, coordinating repairs, and taking care of the things that are hard to manage alone.',
    includesFa: [
      'خرید مایحتاج',
      'مرتب‌سازی و نظافت سبک خانه',
      'هماهنگی تعمیرات منزل',
      'رسیدگی به کارهای روزمره منزل',
    ],
    includesEn: [
      'Buying household essentials',
      'Tidying and light home cleaning',
      'Coordinating home repairs',
      'Taking care of everyday home tasks',
    ],
    excludesFa: ['نظافت تخصصی و سنگین'],
    excludesEn: ['Specialist or heavy cleaning'],
    priceBasisFa:
      'شامل امور سبک منزل، رسیدگی روزمره و هماهنگی تعمیرات است، نه نظافت تخصصی و سنگین؛ هزینه قطعات و دستمزد تعمیرکار جداست.',
    priceBasisEn:
      'Covers light home help, everyday care of the home and repair coordination, not specialist or heavy cleaning; parts and the repairer’s fee are separate.',
    noteFa: '',
    noteEn: '',
  },
  {
    slug: 'ghaza',
    nameFa: 'آسا غذا',
    nameEn: 'Asa Ghaza',
    taglineFa: 'خرید مستقیم از بازار توسط تیم آسا، با فاکتور رسمی',
    taglineEn: 'Bought directly from the market by the ASA team, with an official receipt',
    descriptionFa:
      'خرید مستقیم از بازار توسط تیم آسا؛ بدون فروشگاه واسطه و بدون درصد اضافه روی قیمت‌ها. اقلام با فاکتور رسمی خریداری، با بسته‌بندی آسا آماده و در منزل عزیزانتان مرتب در یخچال و محل نگهداری چیده می‌شود؛ آسا سرویس تحویل غذا نیست، همراه خانه شماست.',
    descriptionEn:
      'Bought directly from the market by the ASA team — no partner stores and no percentage added to prices. Items are purchased with an official receipt, prepared in ASA packaging and put away neatly in the fridge and storage at your loved one’s home. ASA is not a food-delivery service; we are beside your home.',
    includesFa: [
      'خرید مستقیم از بازار توسط تیم آسا',
      'بدون درصد اضافه؛ قیمت دقیق طبق فاکتور رسمی',
      'بسته‌بندی آسا و چیدمان مرتب در یخچال و محل نگهداری',
      'تهیه غذای مناسب و دلخواه عزیزان شما',
    ],
    includesEn: [
      'Direct market shopping by the ASA team',
      'No added percentage; the exact price on the official receipt',
      'ASA packaging and neat placement in the fridge and storage',
      'Preparing suitable food your loved ones enjoy',
    ],
    excludesFa: [],
    excludesEn: [],
    priceBasisFa:
      'قیمت اقلام دقیقاً طبق فاکتور رسمی و بدون درصد اضافه محاسبه می‌شود؛ همراهی و خرید بر اساس بسته‌های آسا است.',
    priceBasisEn:
      'Item prices are exactly as on the official receipt, with no added percentage; the accompaniment and shopping are covered by the ASA packages.',
    noteFa: '',
    noteEn: '',
  },
  {
    slug: 'gozaresh',
    nameFa: 'آسا گزارش',
    nameEn: 'Asa Gozaresh',
    taglineFa: 'گزارش همان روز، متنی و تصویری، از هر ملاقات',
    taglineEn: 'A same-day written and photo report from every visit',
    descriptionFa:
      'با گزارش‌های منظم متنی و تصویری از ملاقات‌ها و فعالیت‌های انجام‌شده، شما را در جریان حال و احوال عزیزانتان قرار می‌دهیم تا با وجود فاصله، همیشه از آن‌ها باخبر باشید',
    descriptionEn:
      "With regular written and photo reports of visits and activities, we keep you informed of your loved ones' wellbeing, so that despite the distance you always know how they are.",
    includesFa: [
      'گزارش متنی همان روز از ملاقات‌ها',
      'گزارش تصویری از فعالیت‌های انجام‌شده',
      'اطلاع‌رسانی مستمر به خانواده',
    ],
    includesEn: [
      'Same-day written reports of visits',
      'Photo reports of completed activities',
      'Ongoing updates for the family',
    ],
    excludesFa: [],
    excludesEn: [],
    priceBasisFa:
      'گزارش‌ها بخشی از هر ملاقات‌اند و همان روز برای خانواده ارسال می‌شوند.',
    priceBasisEn:
      'Reports are part of every visit and are sent to the family the same day.',
    noteFa: '',
    noteEn: '',
  },
];
