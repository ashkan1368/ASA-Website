import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Crown,
  Calculator,
  CalendarHeart,
  Receipt,
  Check,
  Sparkles,
  Plus,
  Eye,
  X,
  ShieldCheck,
  Gift,
  HeartHandshake,
} from 'lucide-react';
import {
  Language,
  CurrencyCode,
  formatPrice,
  BRAND_IMAGES,
} from '../data/catalogData';
import { supabase } from '../lib/supabase';
import { CountUp } from './Reveal';
import { useSiteContent } from '../lib/useSiteContent';
import { useLocalization } from '../i18n/LocalizationContext';

/** Live row from public.packages — prices are managed in the admin panel. */
export interface LivePackage {
  id: string;
  service_id: string;
  name_fa: string;
  name_en: string;
  visits_included: number | null;
  price_toman: number | null;
  active: boolean;
}

interface PackagePresentation {
  badgeFa: string;
  badgeEn: string;
  descriptionFa: string;
  descriptionEn: string;
  featuresFa: string[];
  featuresEn: string[];
}

/**
 * Fix Package Phase 5: presentation copy for the live Supabase packages,
 * keyed by visits_included. Names, visits, prices and active state stay
 * admin-editable in public.packages; this map only supplies the colleague's
 * descriptions and feature structure for the approved package sizes.
 */
const PACKAGE_PRESENTATION: Record<number, PackagePresentation> = {
  1: {
    badgeFa: 'شروع آشنایی',
    badgeEn: 'Start Here',
    descriptionFa: 'یک ملاقات برای آشنایی با آسا، پیش از انتخاب بستهٔ ماهانه.',
    descriptionEn: 'A single visit to get to know ASA before choosing a monthly package.',
    featuresFa: ['۱ دیدار', 'دیدار دو ساعته با گزارش همان روز', 'ایاب‌وذهاب رایگان در مناطق ۱ تا ۶ تهران', 'آشنایی با همراه و شیوهٔ گزارش‌دهی آسا'],
    featuresEn: ['1 visit', 'One 2-hour visit with a same-day report', 'Free transport in Tehran districts 1–6', 'Meet the companion and see how ASA reports back'],
  },
  4: {
    badgeFa: 'همراهی منظم',
    badgeEn: 'Regular Companionship',
    descriptionFa: 'مناسب خانواده‌هایی که می‌خواهند عزیزشان به‌صورت منظم ملاقات شود.',
    descriptionEn: 'For families who want their loved one visited regularly.',
    featuresFa: [
      '۴ دیدار در ماه',
      'هر دیدار دو ساعته (۸ ساعت همراهی ماهانه)',
      'گزارش همان روز بعد از هر دیدار',
      'ایاب‌وذهاب رایگان در مناطق ۱ تا ۶ تهران',
    ],
    featuresEn: [
      '4 visits per month',
      'Each visit lasts 2 hours (8 hours of companionship monthly)',
      'Same-day report after every visit',
      'Free transport in Tehran districts 1–6',
    ],
  },
  8: {
    badgeFa: 'حضور و همراهی بیشتر',
    badgeEn: 'More Presence & Companionship',
    descriptionFa: 'برای خانواده‌هایی که می‌خواهند حضور و همراهی بیشتری برای عزیزشان فراهم کنند.',
    descriptionEn: 'For families who want more presence and companionship for their loved one.',
    featuresFa: [
      '۸ دیدار در ماه',
      'هر دیدار دو ساعته (۱۶ ساعت همراهی ماهانه)',
      'گزارش همان روز، تصویری و متنی',
      'ایاب‌وذهاب رایگان در مناطق ۱ تا ۶ تهران',
      'هماهنگی امور روزمره و هماهنگی با خانواده',
    ],
    featuresEn: [
      '8 visits per month',
      'Each visit lasts 2 hours (16 hours of companionship monthly)',
      'Same-day photo and written reports',
      'Free transport in Tehran districts 1–6',
      'Coordination of everyday matters and with the family',
    ],
  },
  12: {
    badgeFa: 'کامل‌ترین همراهی',
    badgeEn: 'Most Complete',
    descriptionFa:
      'کامل‌ترین همراهی آسا؛ برای خانواده‌هایی که می‌خواهند همه‌چیز — ملاقات، برنامه‌ریزی و گزارش منظم — با اولویت و بدون دغدغه انجام شود.',
    descriptionEn:
      "ASA's most complete companionship — for families who want visits, planning and regular reports handled with priority, without a worry.",
    featuresFa: [
      '۱۲ دیدار در ماه',
      'هر دیدار دو ساعته (۲۴ ساعت همراهی ماهانه)',
      'گزارش همان روز، تصویری و متنی',
      'ایاب‌وذهاب رایگان در مناطق ۱ تا ۶ تهران',
      'برنامه‌ریزی اختصاصی',
      'گزارش منظم به خانواده',
      'هماهنگی خدمات موردنیاز',
      'اولویت در هماهنگی زمان دیدار',
    ],
    featuresEn: [
      '12 visits per month',
      'Each visit lasts 2 hours (24 hours of companionship monthly)',
      'Same-day photo and written reports',
      'Free transport in Tehran districts 1–6',
      'Dedicated planning',
      'Regular reports to the family',
      'Coordination of the services needed',
      'Priority when scheduling visits',
    ],
  },
};

export interface SavedFamilyOccasion {
  id: string;
  occasionTypeFa: string;
  occasionTypeEn: string;
  recipientName: string;
  dateLabel: string;
  giftBoxFa: string;
  giftBoxEn: string;
  calligraphyNote: string;
  priceUsd: number;
}

const INITIAL_OCCASIONS: SavedFamilyOccasion[] = [
  {
    id: 'occ-1',
    occasionTypeFa: 'روز مادر (ولادت حضرت فاطمه / Mother’s Day)',
    occasionTypeEn: 'Mother’s Day Special Tribute',
    recipientName: 'مادر عزیزم (خانواده نمونه)',
    dateLabel: '2025-05-11',
    giftBoxFa: 'باکس گل ارکیده و رز هلندی + پسته و زعفران سرگل + شیرینی خشک قنادی',
    giftBoxEn: 'Dutch Rose & Orchid Box + Saffron & Pistachio + Fine Pastries',
    calligraphyNote: 'مادر عزیزم، هرچند دورم اما دلم همیشه کنار توست. روزت مبارک.',
    priceUsd: 54,
  },
  {
    id: 'occ-2',
    occasionTypeFa: 'شب یلدا (Yalda Night Family Box)',
    occasionTypeEn: 'Yalda Night Pomegranate & Nut Gift Crate',
    recipientName: 'پدر و مادر عزیزم',
    dateLabel: '2025-12-21',
    giftBoxFa: 'سبد انار دماوند، آجیل چهارمغز دست‌چین، فال حافظ طلاکوب و شیرینی تازه',
    giftBoxEn: 'Damavand Pomegranates, Grade-A Mixed Nuts, Gold Hafez Divan & Sweets',
    calligraphyNote: 'یلدایتان پر از لبخند، سلامتی و آرامش باد.',
    priceUsd: 62,
  },
];

interface FamilyPeaceSuiteProps {
  lang: Language;
  currency: CurrencyCode;
  onScheduleOccasionGift: (occasion: SavedFamilyOccasion) => void;
  onOpenParentProfile: () => void;
  /**
   * Direct package start: pre-fills the order drawer with this live
   * package; submitting the drawer creates a real consultation-first
   * order for it (see src/lib/createOrder.ts, shape 3).
   */
  onStartWithPackage?: (pkg: LivePackage) => void;
}

type SuiteTab = 'subscription' | 'calculator' | 'occasions' | 'proof';

export const FamilyPeaceSuite: React.FC<FamilyPeaceSuiteProps> = ({
  lang,
  currency,
  onScheduleOccasionGift,
  onOpenParentProfile,
  onStartWithPackage,
}) => {
  const isFa = lang === 'fa';
  const { t } = useLocalization();

  // CMS step 1: admin-editable section copy (Admin → Content), falling
  // back to the built-in strings below. See src/lib/useSiteContent.ts.
  const { get: contentGet } = useSiteContent(lang);
  const c = (key: string, faValue: string, enValue: string) =>
    contentGet(key, isFa ? faValue : enValue);

  const [activeTab, setActiveTab] = useState<SuiteTab>('subscription');

  // Live Hamrah packages from Supabase (managed in Admin → Packages & Pricing).
  // These are the only packages shown: if live data cannot be loaded, the
  // section says so instead of falling back to invented prices.
  const [livePackages, setLivePackages] = useState<LivePackage[]>([]);
  const [packagesStatus, setPackagesStatus] = useState<
    'loading' | 'ready' | 'unavailable'
  >('loading');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from('packages')
          .select('id, service_id, name_fa, name_en, visits_included, price_toman, active')
          .eq('active', true)
          .eq('service_id', 'hamrah')
          .order('visits_included', { ascending: true });
        if (cancelled) return;
        if (!error && data) {
          setLivePackages(data as LivePackage[]);
          setPackagesStatus('ready');
        } else {
          setPackagesStatus('unavailable');
        }
      } catch {
        if (!cancelled) setPackagesStatus('unavailable');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fmtToman = (n: number) =>
    isFa ? n.toLocaleString('fa-IR') : n.toLocaleString('en-US');

  // Zero-Markup Calculator State
  const [monthlyGrocerySpendUsd, setMonthlyGrocerySpendUsd] = useState<number>(180);
  const [visitsPerMonth, setVisitsPerMonth] = useState<number>(3);

  // Family Occasions State
  const [occasions, setOccasions] = useState<SavedFamilyOccasion[]>(INITIAL_OCCASIONS);
  const [newOccasionType, setNewOccasionType] = useState('تولد مادر / پدر (Parent’s Birthday)');
  const [newRecipient, setNewRecipient] = useState('');
  const [newDate, setNewDate] = useState('2025-06-15');
  const [newGiftPackage, setNewGiftPackage] = useState('باکس گل تازه + زعفران مثقالی + شیرینی ویژه (۵۴ دلار)');
  const [newCalligraphyText, setNewCalligraphyText] = useState('');
  const [scheduledOccasionId, setScheduledOccasionId] = useState<string | null>(null);

  // Transparency Proof Lightbox Modal State
  const [isProofLightboxOpen, setIsProofLightboxOpen] = useState(false);

  // Calculator math
  const informalHiddenMarkupUsd = Math.round(monthlyGrocerySpendUsd * 0.22); // 22% typical informal markup + FX spread
  const informalTaxiAndTipUsd = visitsPerMonth * 24;
  const informalTotalUsd =
    monthlyGrocerySpendUsd + informalHiddenMarkupUsd + informalTaxiAndTipUsd;

  const asaFlatServiceFeeUsd = visitsPerMonth * 18;
  const asaTotalUsd = monthlyGrocerySpendUsd + asaFlatServiceFeeUsd; // $0 grocery markup
  const netMonthlySavingsUsd = Math.max(12, informalTotalUsd - asaTotalUsd);

  const handleAddOccasion = (e: React.FormEvent) => {
    e.preventDefault();
    const created: SavedFamilyOccasion = {
      id: `occ-${Date.now()}`,
      occasionTypeFa: newOccasionType,
      occasionTypeEn: newOccasionType,
      recipientName: newRecipient.trim() || (isFa ? 'والدین گرامی' : 'Beloved Parents'),
      dateLabel: newDate,
      giftBoxFa: newGiftPackage,
      giftBoxEn: newGiftPackage,
      calligraphyNote:
        newCalligraphyText.trim() ||
        (isFa
          ? 'با بهترین آرزوهای سلامتی، دلخوشی و آرامش برای شما عزیزانم.'
          : 'With all my love and warmest wishes for your health and happiness.'),
      priceUsd: 54,
    };
    setOccasions([created, ...occasions]);
    setNewRecipient('');
    setNewCalligraphyText('');
  };

  return (
    <section className="py-10 sm:py-12 px-4 sm:px-8 lg:px-14 max-w-[1440px] mx-auto border-t border-white/10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--asa-gold)] mb-2 font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            <span>
              {c(
                'packages.eyebrow',
                'ابزارهای هوشمند برنامه‌ریزی و شفافیت مالی آسا',
                'ASA Smart Family Planning & Financial Transparency Suite'
              )}
            </span>
          </p>
          <h2 className="font-serif text-2xl sm:text-4xl text-[var(--asa-ink)] leading-tight">
            {c(
              'packages.title',
              'اشتراک ماهانه، تقویم مناسبت‌ها و',
              'Monthly Plans, Occasion Calendar &'
            )}{' '}
            <span className="italic font-normal text-[var(--asa-gold)]">
              {c('packages.titleHighlight', 'شفافیت ۱۰۰٪ فاکتور', 'Zero-Markup Proof')}
            </span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenParentProfile}
            className="px-4 py-2.5 bg-[var(--asa-surface)] border border-[var(--asa-gold)]/55 hover:bg-[var(--asa-gold)] hover:text-[var(--asa-on-gold)] text-[var(--asa-gold)] text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
          >
            <HeartHandshake className="w-4 h-4" />
            <span>
              {isFa
                ? 'پرونده اختصاصی ذائقه و پزشکان والدین'
                : 'Parent Care Profile & Diet'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsProofLightboxOpen(true)}
            className="px-4 py-2.5 bg-[var(--asa-green-deep)]/40 hover:bg-[var(--asa-green-deep)] border border-[var(--asa-green-mid)] text-[var(--asa-ink)] text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[var(--asa-gold)]" />
            <span>
              {isFa
                ? 'مشاهده نمونه فاکتور و چیدمان یخچال'
                : 'Inspect Sample Receipt & Fridge Setup'}
            </span>
          </button>
        </div>
      </div>

      {/* 4 Interactive Suite Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mb-8">
        <button
          type="button"
          onClick={() => setActiveTab('subscription')}
          className={`p-3.5 text-start border transition-all flex items-center gap-3 cursor-pointer ${
            activeTab === 'subscription'
              ? 'bg-[var(--asa-gold)] text-[var(--asa-on-gold)] border-[var(--asa-gold)] font-semibold shadow-lg'
              : 'bg-[var(--asa-surface)] text-[var(--asa-ink)] border-white/10 hover:border-[var(--asa-gold)]/50'
          }`}
        >
          <Crown className="w-5 h-5 shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] uppercase tracking-wider block opacity-80">
              {c('packages.tab1Eyebrow', 'دیدار آزمایشی ۴٬۴۰۰٬۰۰۰ تومان · آسا همراه ۱۷٬۰۰۰٬۰۰۰ · آسا اطمینان ۳۲٬۰۰۰٬۰۰۰ · آسا آرامش ۴۵٬۰۰۰٬۰۰۰ تومان', 'Trial Visit 4,400,000 Toman · Asa Hamrah 17,000,000 · Asa Etminan 32,000,000 · Asa Aramesh 45,000,000 Toman')}
            </span>
            <span className="text-xs sm:text-sm truncate block">
              {c('packages.tab1Title', '۱. بسته‌های ماهانه', '1. Monthly Packages')}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('calculator')}
          className={`p-3.5 text-start border transition-all flex items-center gap-3 cursor-pointer ${
            activeTab === 'calculator'
              ? 'bg-[var(--asa-gold)] text-[var(--asa-on-gold)] border-[var(--asa-gold)] font-semibold shadow-lg'
              : 'bg-[var(--asa-surface)] text-[var(--asa-ink)] border-white/10 hover:border-[var(--asa-gold)]/50'
          }`}
        >
          <Calculator className="w-5 h-5 shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] uppercase tracking-wider block opacity-80">
              {c('packages.tab2Eyebrow', '۰٪ سود پنهان روی کالا', '0% Hidden Markup')}
            </span>
            <span className="text-xs sm:text-sm truncate block">
              {c('packages.tab2Title', '۲. ماشین‌حساب شفافیت مالی', '2. Zero-Markup Calculator')}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('occasions')}
          className={`p-3.5 text-start border transition-all flex items-center gap-3 cursor-pointer ${
            activeTab === 'occasions'
              ? 'bg-[var(--asa-gold)] text-[var(--asa-on-gold)] border-[var(--asa-gold)] font-semibold shadow-lg'
              : 'bg-[var(--asa-surface)] text-[var(--asa-ink)] border-white/10 hover:border-[var(--asa-gold)]/50'
          }`}
        >
          <CalendarHeart className="w-5 h-5 shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] uppercase tracking-wider block opacity-80">
              {c('packages.tab3Eyebrow', 'تولد · روز مادر · یلدا · نوروز', 'Birthdays · Yalda · Nowruz')}
            </span>
            <span className="text-xs sm:text-sm truncate block">
              {c('packages.tab3Title', '۳. تقویم مناسبت‌های والدین', '3. Family Occasions & Gifts')}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('proof')}
          className={`p-3.5 text-start border transition-all flex items-center gap-3 cursor-pointer ${
            activeTab === 'proof'
              ? 'bg-[var(--asa-gold)] text-[var(--asa-on-gold)] border-[var(--asa-gold)] font-semibold shadow-lg'
              : 'bg-[var(--asa-surface)] text-[var(--asa-ink)] border-white/10 hover:border-[var(--asa-gold)]/50'
          }`}
        >
          <Receipt className="w-5 h-5 shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] uppercase tracking-wider block opacity-80">
              {c('packages.tab4Eyebrow', 'تطبیق فاکتور و چیدمان', 'Receipt & Fridge Audit')}
            </span>
            <span className="text-xs sm:text-sm truncate block">
              {c('packages.tab4Title', '۴. گواهی تصویری و فاکتور', '4. Transparency Lightbox')}
            </span>
          </div>
        </button>
      </div>

      {/* TAB 1: LIVE MONTHLY PACKAGES (Supabase, priced in Toman) */}
      {activeTab === 'subscription' && (
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <h3 className="font-serif text-2xl sm:text-3xl text-[var(--asa-ink)]">
                {t('packages.heading')}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--asa-muted)] mt-1.5 leading-relaxed">
                {t('packages.intro')}
              </p>
            </div>
            <span className="text-[11px] text-[var(--asa-muted)] shrink-0">
              {t('packages.visitNote')}
            </span>
          </div>

          {packagesStatus === 'loading' && (
            <div className="bg-[var(--asa-surface)] border border-white/10 p-6 text-sm text-[var(--asa-muted)]">
              {t('packages.loading')}
            </div>
          )}

          {packagesStatus !== 'loading' && livePackages.length === 0 && (
            <div className="bg-[var(--asa-surface)] border border-white/10 p-6 text-sm text-[var(--asa-muted)] leading-relaxed">
              {t('packages.unavailable')}
            </div>
          )}

          {livePackages.length > 0 && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
                {livePackages
                  .filter((pkg) => pkg.visits_included !== 1)
                  .map((pkg) => {
                    const visits = pkg.visits_included ?? 0;
                    const presentation = PACKAGE_PRESENTATION[visits];
                    const isRecommended = visits === 8;
                    const features = presentation
                      ? isFa
                        ? presentation.featuresFa
                        : presentation.featuresEn
                      : [
                          t('packages.visitsPerMonth', { count: visits }),
                          t('packages.hoursPerMonth', { count: visits * 2 }),
                        ];

                    return (
                      <motion.article
                        key={pkg.id}
                        whileHover={{ y: -6 }}
                        data-package-visits={visits}
                        data-recommended={isRecommended || undefined}
                        className={`asa-package-card p-6 flex flex-col justify-between border ${
                          isRecommended
                            ? 'bg-gradient-to-b from-[var(--asa-surface-2)] to-[var(--asa-surface-2)] border-2 border-[var(--asa-gold)] shadow-[0_20px_50px_rgba(200,169,106,0.18)] lg:scale-[1.03] lg:-my-2 lg:py-8'
                            : 'bg-[var(--asa-surface)] border-white/15'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--asa-gold)] font-semibold">
                              {presentation
                                ? isFa
                                  ? presentation.badgeFa
                                  : presentation.badgeEn
                                : t('packages.monthlyBadge')}
                            </span>
                            {isRecommended && (
                              <span className="text-[10px] bg-[var(--asa-gold)] text-[var(--asa-on-gold)] px-2 py-0.5 font-semibold">
                                {t('packages.recommended')}
                              </span>
                            )}
                          </div>

                          <h4 className="font-serif text-2xl text-[var(--asa-ink)] mb-1">
                            {isFa ? pkg.name_fa : pkg.name_en}
                          </h4>
                          <p className="text-sm text-[var(--asa-green)] font-semibold mb-3">
                            <CountUp value={visits} fa={isFa} />{' '}
                            {t('packages.visitsPerMonth', { count: '' })
                              .replace('{count}', '')
                              .trim()}
                          </p>
                          {presentation && (
                            <p className="text-xs text-[var(--asa-muted)] mb-4 leading-relaxed">
                              {isFa
                                ? presentation.descriptionFa
                                : presentation.descriptionEn}
                            </p>
                          )}

                          {pkg.price_toman != null && (
                            <div className="bg-[var(--asa-bg)] border border-white/10 p-3.5 mb-4">
                              <span className="font-mono text-2xl text-[var(--asa-gold)] font-bold">
                                {fmtToman(Number(pkg.price_toman))}
                              </span>
                              <span className="text-xs text-[var(--asa-muted)] ms-1.5">
                                {t('packages.priceSuffix')}
                              </span>
                            </div>
                          )}

                          <ul className="space-y-2 mb-6">
                            {features.map((feature) => (
                              <li
                                key={feature}
                                className="text-xs text-[var(--asa-ink)]/90 flex items-start gap-2"
                              >
                                <Check className="w-3.5 h-3.5 text-[var(--asa-gold)] shrink-0 mt-0.5" />
                                <span>{feature}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {onStartWithPackage && (
                          <button
                            type="button"
                            onClick={() => onStartWithPackage(pkg)}
                            className={`w-full py-3 text-xs uppercase tracking-[0.14em] font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                              isRecommended
                                ? 'bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)]'
                                : 'border border-[var(--asa-gold)] text-[var(--asa-gold)] hover:bg-[var(--asa-gold)] hover:text-[var(--asa-on-gold)]'
                            }`}
                          >
                            <HeartHandshake className="w-4 h-4" />
                            <span>{t('packages.startWithPackage')}</span>
                          </button>
                        )}
                      </motion.article>
                    );
                  })}
              </div>

              {livePackages
                .filter((pkg) => pkg.visits_included === 1)
                .map((pkg) => {
                  const presentation = PACKAGE_PRESENTATION[1];
                  return (
                    <article
                      key={pkg.id}
                      data-package-visits={1}
                      className="asa-package-card mt-6 bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center gap-5"
                    >
                      <div className="flex-1">
                        <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--asa-gold)] font-semibold block mb-1.5">
                          {isFa ? presentation.badgeFa : presentation.badgeEn}
                        </span>
                        <h4 className="font-serif text-2xl text-[var(--asa-ink)]">
                          {isFa ? pkg.name_fa : pkg.name_en}
                        </h4>
                        <p className="text-xs sm:text-sm text-[var(--asa-muted)] mt-1.5 leading-relaxed">
                          {isFa
                            ? presentation.descriptionFa
                            : presentation.descriptionEn}
                        </p>
                        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 mt-3">
                          {(isFa
                            ? presentation.featuresFa
                            : presentation.featuresEn
                          ).map((feature) => (
                            <li
                              key={feature}
                              className="text-xs text-[var(--asa-ink)]/90 flex items-center gap-1.5"
                            >
                              <Check className="w-3.5 h-3.5 text-[var(--asa-gold)] shrink-0" />
                              <span>{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="lg:text-end shrink-0">
                        {pkg.price_toman != null && (
                          <div className="mb-3">
                            <span className="font-mono text-2xl text-[var(--asa-gold)] font-bold">
                              {fmtToman(Number(pkg.price_toman))}
                            </span>
                            <span className="text-xs text-[var(--asa-muted)] ms-1.5">
                              {t('packages.trialPriceSuffix')}
                            </span>
                          </div>
                        )}
                        {onStartWithPackage && (
                          <button
                            type="button"
                            onClick={() => onStartWithPackage(pkg)}
                            className="px-6 py-3 border border-[var(--asa-gold)] text-[var(--asa-gold)] hover:bg-[var(--asa-gold)] hover:text-[var(--asa-on-gold)] text-xs uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer"
                          >
                            {t('packages.startWithPackage')}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}

              <div className="mt-6 bg-[var(--asa-bg)] border border-white/10 p-5">
                <h4 className="text-sm font-semibold text-[var(--asa-ink)] mb-3">
                  {t('packages.separateCostsTitle')}
                </h4>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
                  {[
                    'packages.separateCostHamrah',
                    'packages.separateCostSalamat',
                    'packages.separateCostNeshat',
                    'packages.separateCostKhaneh',
                    'packages.separateCostGhaza',
                  ].map((key) => (
                    <li
                      key={key}
                      className="text-xs text-[var(--asa-muted)] leading-relaxed flex items-start gap-2"
                    >
                      <Check className="w-3.5 h-3.5 text-[var(--asa-gold)] shrink-0 mt-0.5" />
                      <span>{t(key)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: INTERACTIVE ZERO-MARKUP TRANSPARENCY CALCULATOR */}
      {activeTab === 'calculator' && (
        <div className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div>
              <span className="text-xs uppercase tracking-[0.16em] text-[var(--asa-gold)] font-semibold block mb-1">
                {isFa
                  ? 'مقایسه شفافیت مالی آسا با روش‌های سنتی و واسطه‌ای'
                  : 'Financial Transparency Audit · 0% Grocery Markup'}
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl text-[var(--asa-ink)]">
                {isFa
                  ? 'ماشین‌حساب شفافیت مالی (۰٪ سود پنهان روی کالاها)'
                  : 'Zero-Markup Transparency Calculator'}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--asa-muted)] mt-2 leading-relaxed">
                {isFa
                  ? 'در روش‌های غیررسمی یا پلتفرم‌های واسطه، معمولاً ۱۸٪ تا ۲۵٪ به قیمت اقلام سوپرمارکتی و نرخ تبدیل ارز اضافه می‌شود. در آسا، شما دقیقاً مبلغ چاپ‌شده روی فاکتور رسمی فروشگاه را می‌پردازید.'
                  : 'Informal errand runners and gift sites often add 18–25% hidden markups on groceries and FX spreads. With ASA, you pay the exact store receipt price plus a flat service fee.'}
              </p>
            </div>

            <div className="space-y-4 bg-[var(--asa-bg)] border border-white/10 p-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[var(--asa-ink)]">
                    {isFa
                      ? '۱. بودجه ماهانه خرید سوپرمارکت و میوه والدین:'
                      : '1. Monthly Family Grocery & Produce Spend:'}
                  </span>
                  <span className="font-mono text-[var(--asa-gold)] font-bold">
                    {formatPrice(monthlyGrocerySpendUsd, lang, '', '', currency).amount}
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={500}
                  step={20}
                  value={monthlyGrocerySpendUsd}
                  onChange={(e) => setMonthlyGrocerySpendUsd(Number(e.target.value))}
                  className="w-full accent-[var(--asa-gold)] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[var(--asa-ink)]">
                    {isFa
                      ? '۲. تعداد دفعات مراجعه و خرید در ماه:'
                      : '2. Number of Visits / Deliveries per Month:'}
                  </span>
                  <span className="font-mono text-[var(--asa-gold)] font-bold">
                    {isFa
                      ? `${visitsPerMonth.toLocaleString('fa-IR')} نوبت در ماه`
                      : `${visitsPerMonth} visits / month`}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  step={1}
                  value={visitsPerMonth}
                  onChange={(e) => setVisitsPerMonth(Number(e.target.value))}
                  className="w-full accent-[var(--asa-gold)] cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Traditional / Informal */}
            <div className="bg-[var(--asa-bg)] border border-white/10 p-5 space-y-3">
              <span className="text-[11px] uppercase tracking-wider text-[#C85A5A] font-semibold block">
                {isFa ? 'روش‌های واسطه‌ای و غیررسمی' : 'Informal / Markup Middlemen'}
              </span>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-[var(--asa-muted)]">
                  <span>{isFa ? 'بهای اصلی کالاها:' : 'Actual Store Goods:'}</span>
                  <span className="font-mono">
                    {formatPrice(monthlyGrocerySpendUsd, lang, '', '', currency).amount}
                  </span>
                </div>
                <div className="flex justify-between text-[#C85A5A]">
                  <span>{isFa ? 'حاشیه سود پنهان کالا (~۲۲٪):' : 'Hidden Item Markup (~22%):'}</span>
                  <span className="font-mono">
                    + {formatPrice(informalHiddenMarkupUsd, lang, '', '', currency).amount}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--asa-muted)]">
                  <span>{isFa ? 'هزینه پیک/آژانس و کارمزد حواله:' : 'Unverified Courier & FX Spread:'}</span>
                  <span className="font-mono">
                    + {formatPrice(informalTaxiAndTipUsd, lang, '', '', currency).amount}
                  </span>
                </div>
                <div className="pt-2 border-t border-white/10 flex justify-between font-semibold text-sm text-[var(--asa-ink)]">
                  <span>{isFa ? 'مجموع هزینه غیرشفاف:' : 'Total Informal Cost:'}</span>
                  <span className="font-mono text-[#C85A5A]">
                    {formatPrice(informalTotalUsd, lang, '', '', currency).amount}
                  </span>
                </div>
              </div>
            </div>

            {/* ASA Zero-Markup Model */}
            <div className="bg-gradient-to-b from-[var(--asa-surface-2)] to-[var(--asa-bg)] border-2 border-[var(--asa-gold)] p-5 space-y-3">
              <span className="text-[11px] uppercase tracking-wider text-[var(--asa-gold)] font-semibold block">
                {isFa ? 'استاندارد شفاف آسا (۰٪ سود کالا)' : 'ASA Zero-Markup Standard'}
              </span>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-[var(--asa-ink)]">
                  <span>{isFa ? 'بهای کالا طبق فاکتور رسمی:' : 'Pass-Through Store Receipt:'}</span>
                  <span className="font-mono">
                    {formatPrice(monthlyGrocerySpendUsd, lang, '', '', currency).amount}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--asa-green-mid)] font-semibold">
                  <span>{isFa ? 'سود پنهان روی اقلام خرید:' : 'Grocery Item Markup:'}</span>
                  <span className="font-mono">
                    {formatPrice(0, lang, '', '', currency).amount} (0%)
                  </span>
                </div>
                <div className="flex justify-between text-[var(--asa-gold)]">
                  <span>{isFa ? 'کارمزد ثابت هماهنگی و چیدمان:' : 'Flat Asa Stewardship Fee:'}</span>
                  <span className="font-mono">
                    + {formatPrice(asaFlatServiceFeeUsd, lang, '', '', currency).amount}
                  </span>
                </div>
                <div className="pt-2 border-t border-white/10 flex justify-between font-bold text-sm text-[var(--asa-gold)]">
                  <span>{isFa ? 'مجموع شفاف آسا:' : 'Total ASA Cost:'}</span>
                  <span className="font-mono">
                    {formatPrice(asaTotalUsd, lang, '', '', currency).amount}
                  </span>
                </div>
              </div>
              <div className="bg-[var(--asa-green-deep)]/35 border border-[var(--asa-green-mid)] px-3 py-2 text-[11px] text-[var(--asa-ink)] flex items-center justify-between">
                <span>{isFa ? 'صرفه‌جویی + گزارش خانواده:' : 'Monthly Savings + Report:'}</span>
                <strong className="font-mono text-[var(--asa-gold)]">
                  {formatPrice(netMonthlySavingsUsd, lang, '', '', currency).amount}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'calculator' && (
        <p className="text-[11px] text-[var(--asa-muted)] mt-3 leading-relaxed">
          {isFa
            ? 'ارقام این ماشین‌حساب برآوردی و برای مقایسه است؛ مبلغ نهایی خرید دقیقاً طبق فاکتور رسمی فروشگاه و بدون سود روی کالاها محاسبه می‌شود.'
            : 'Calculator figures are illustrative estimates for comparison; the final grocery amount is exactly the official store receipt, with 0% markup on goods.'}
        </p>
      )}

      {/* TAB 3: FAMILY OCCASIONS & REMINDERS CALENDAR */}
      {activeTab === 'occasions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Form to Add / Pre-Schedule Special Date */}
          <form
            onSubmit={handleAddOccasion}
            className="lg:col-span-5 bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 p-5 space-y-4"
          >
            <h3 className="font-serif text-xl text-[var(--asa-gold)] flex items-center gap-2">
              <Gift className="w-4 h-4" />
              <span>
                {isFa
                  ? 'ثبت مناسبت جدید در تقویم والدین'
                  : 'Save a Parent Occasion & Pre-Schedule Gift'}
              </span>
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[var(--asa-muted)] block mb-1">
                  {isFa ? 'انتخاب مناسبت:' : 'Occasion Type:'}
                </label>
                <select
                  value={newOccasionType}
                  onChange={(e) => setNewOccasionType(e.target.value)}
                  className="w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-[var(--asa-ink)] outline-none"
                >
                  <option value="تولد مادر / پدر (Parent’s Birthday)">
                    {isFa ? 'تولد مادر یا پدر گرامی' : 'Parent’s Birthday'}
                  </option>
                  <option value="روز مادر (Mother’s Day Tribute)">
                    {isFa ? 'روز مادر (ولادت حضرت فاطمه / Mother’s Day)' : 'Mother’s Day'}
                  </option>
                  <option value="روز پدر (Father’s Day Tribute)">
                    {isFa ? 'روز پدر (ولادت حضرت علی / Father’s Day)' : 'Father’s Day'}
                  </option>
                  <option value="شب یلدا (Yalda Night Gift Box)">
                    {isFa ? 'شب یلدا (سبد انار، آجیل و فال حافظ)' : 'Yalda Night'}
                  </option>
                  <option value="عید نوروز (Nowruz Haft-Seen & Flowers)">
                    {isFa ? 'عید نوروز و چهارشنبه‌سوری' : 'Nowruz New Year'}
                  </option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[var(--asa-muted)] block mb-1">
                    {isFa ? 'نام گیرنده:' : 'Recipient:'}
                  </label>
                  <input
                    type="text"
                    value={newRecipient}
                    onChange={(e) => setNewRecipient(e.target.value)}
                    placeholder={isFa ? 'مثلاً: مادر عزیزم...' : 'e.g., My Mother'}
                    className="w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-[var(--asa-ink)] outline-none"
                  />
                </div>
                <div>
                  <label className="text-[var(--asa-muted)] block mb-1">
                    {isFa ? 'تاریخ مناسبت:' : 'Target Date:'}
                  </label>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-[var(--asa-ink)] font-mono outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[var(--asa-muted)] block mb-1">
                  {isFa ? 'پکیج هدیه و پذیرایی:' : 'Luxury Gift Box:'}
                </label>
                <select
                  value={newGiftPackage}
                  onChange={(e) => setNewGiftPackage(e.target.value)}
                  className="w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-[var(--asa-ink)] outline-none"
                >
                  <option value="باکس گل تازه + زعفران مثقالی + شیرینی ویژه (۵۴ دلار)">
                    {isFa
                      ? 'باکس گل تازه + زعفران سرگل + شیرینی قنادی (۵۴ دلار)'
                      : 'Fresh Flowers + Saffron Gift Box + Pastries ($54)'}
                  </option>
                  <option value="سبد کامل میوه دست‌چین + آجیل چهارمغز + گل ارکیده (۶۸ دلار)">
                    {isFa
                      ? 'سبد میوه دست‌چین + آجیل ممتاز + گل ارکیده (۶۸ دلار)'
                      : 'Orchard Fruit Crate + Grade-A Nuts + Orchid ($68)'}
                  </option>
                </select>
              </div>

              <div>
                <label className="text-[var(--asa-muted)] block mb-1">
                  {isFa
                    ? 'متن کارت تبریک خوشنویسی در پاکت طلاکوب:'
                    : 'Handwritten Persian Calligraphy Card Message:'}
                </label>
                <textarea
                  rows={2}
                  value={newCalligraphyText}
                  onChange={(e) => setNewCalligraphyText(e.target.value)}
                  placeholder={
                    isFa
                      ? 'متن دلخواه شما با خط خوشنویسی نستعلیق روی کارت طلاکوب نوشته و تقدیم می‌شود...'
                      : 'Write your heartfelt note to be inscribed on a gold-embossed calligraphy card...'
                  }
                  className="w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] p-2.5 text-[var(--asa-ink)] outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {isFa ? 'ذخیره در تقویم مناسبت‌های خانواده' : 'Save Occasion Reminder'}
                </span>
              </button>
            </div>
          </form>

          {/* Saved Occasions List */}
          <div className="lg:col-span-7 space-y-3">
            {occasions.map((occ) => {
              const isScheduled = scheduledOccasionId === occ.id;
              return (
                <div
                  key={occ.id}
                  className="bg-[var(--asa-surface)] border border-white/10 hover:border-[var(--asa-gold)]/50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[var(--asa-gold)]">
                        {isFa ? occ.occasionTypeFa : occ.occasionTypeEn}
                      </span>
                      <span className="font-mono text-[11px] bg-[var(--asa-bg)] border border-white/10 px-2 py-0.5 text-[var(--asa-muted)]">
                        {occ.dateLabel}
                      </span>
                    </div>
                    <h4 className="font-serif text-lg text-[var(--asa-ink)]">
                      {occ.recipientName} — {isFa ? occ.giftBoxFa : occ.giftBoxEn}
                    </h4>
                    <p className="text-xs text-[var(--asa-muted)] italic">
                      “{occ.calligraphyNote}”
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onScheduleOccasionGift(occ);
                      setScheduledOccasionId(occ.id);
                      setTimeout(() => setScheduledOccasionId(null), 2200);
                    }}
                    className={`px-4 py-2.5 text-xs font-semibold shrink-0 flex items-center gap-1.5 cursor-pointer ${
                      isScheduled
                        ? 'bg-[var(--asa-green-mid)] text-[#FFFFFF]'
                        : 'bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)]'
                    }`}
                  >
                    {isScheduled ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{isFa ? 'به سبد اضافه شد' : 'Added to Cart'}</span>
                      </>
                    ) : (
                      <>
                        <Gift className="w-3.5 h-3.5" />
                        <span>
                          {isFa ? 'افزودن به سفارش فعلی' : 'Add Gift to Order'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: INLINE TRANSPARENCY PROOF PREVIEW + LIGHTBOX TRIGGER */}
      {activeTab === 'proof' && (
        <div className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <span className="text-xs uppercase tracking-[0.16em] text-[var(--asa-gold)] font-semibold block">
              {c(
                'familyUpdate.proofEyebrow',
                'ممیزی فاکتور رسمی فروشگاه + پروتکل ضدعفونی و چیدمان یخچال',
                'Side-by-Side Receipt & Refrigerator Organization Audit'
              )}
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl text-[var(--asa-ink)]">
              {c(
                'familyUpdate.proofTitle',
                'هر سفارش با تصویر فاکتور رسمی فروشگاه و عکس چیدمان در آشپزخانه والدین تحویل می‌شود',
                'Inspect How Every Visit Is Documented with Store Receipts & Kitchen Placement'
              )}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--asa-muted)] leading-relaxed">
              {c(
                'familyUpdate.proofBody',
                'همراهان آسا پس از خرید از فروشگاه‌های معتبر منطقه ۱ تا ۶ تهران، میوه‌ها و لبنیات را شست‌وشو و ضدعفونی کرده، ظروف دارای برچسب تاریخ «آسا خوراک» را در طبقات یخچال می‌چینند و فاکتور رسمی را بدون ۱ ریال اختلاف برای شما ارسال می‌کنند.',
                'Our stewards sanitize produce, organize dated Asa Khoraak meal trays inside your parent’s refrigerator, and upload the itemized store receipt with zero markup.'
              )}
            </p>
            <button
              type="button"
              onClick={() => setIsProofLightboxOpen(true)}
              className="px-5 py-3 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>
                {isFa
                  ? 'باز کردن نمایش تعاملی فاکتور و چیدمان یخچال'
                  : 'Open Full Transparency Proof Lightbox'}
              </span>
            </button>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div
              onClick={() => setIsProofLightboxOpen(true)}
              className="bg-[var(--asa-bg)] border border-[var(--asa-gold)]/40 p-3 cursor-pointer hover:border-[var(--asa-gold)]"
            >
              <img
                src={BRAND_IMAGES.marketHarvest}
                alt="Sanitized Fridge & Produce Setup"
                referrerPolicy="no-referrer"
                className="w-full h-32 object-cover mb-2"
              />
              <span className="text-[11px] text-[var(--asa-gold)] font-semibold block">
                {isFa ? '۱. چیدمان منظم و ضدعفونی در یخچال' : '1. Sanitized Fridge Placement'}
              </span>
            </div>
            <div
              onClick={() => setIsProofLightboxOpen(true)}
              className="bg-[var(--asa-bg)] border border-[var(--asa-green-mid)]/50 p-3 cursor-pointer hover:border-[var(--asa-gold)] flex flex-col justify-between"
            >
              <div className="font-mono text-[10px] text-[var(--asa-ink)] space-y-1 bg-[var(--asa-surface)] p-2.5 border border-white/10">
                <div className="text-[var(--asa-gold)] border-b border-white/10 pb-1">
                  RECEIPT #88412 · ZAFARANIEH
                </div>
                <div className="flex justify-between">
                  <span>Sangak & Lighvan</span>
                  <span>$11.50</span>
                </div>
                <div className="flex justify-between">
                  <span>Damavand Fruit</span>
                  <span>$16.00</span>
                </div>
                <div className="flex justify-between text-[var(--asa-green-mid)] pt-1 border-t border-white/10">
                  <span>ASA Markup:</span>
                  <span>$0.00 (0%)</span>
                </div>
              </div>
              <span className="text-[11px] text-[var(--asa-green-mid)] font-semibold block mt-2">
                {isFa ? '۲. فاکتور رسمی فروشگاه (۰٪ سود)' : '2. Exact Store Receipt ($0 Markup)'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* INTERACTIVE TRANSPARENCY PROOF LIGHTBOX MODAL */}
      <AnimatePresence>
        {isProofLightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsProofLightboxOpen(false)}
            className="fixed inset-0 z-[85] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[var(--asa-surface-2)] border-2 border-[var(--asa-gold)] max-w-4xl w-full p-5 sm:p-7 space-y-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <span className="text-xs uppercase tracking-[0.16em] text-[var(--asa-gold)] font-semibold block">
                    {isFa
                      ? 'نمایش تعاملی نمونه فاکتور رسمی و استاندارد چیدمان در منزل والدین'
                      : 'Interactive Transparency Proof · Store Receipt & Refrigerator Setup'}
                  </span>
                  <h3 className="font-serif text-2xl sm:text-3xl text-[var(--asa-ink)] mt-1">
                    {isFa
                      ? 'تطبیق ۱۰۰٪ فاکتور خرید با چیدمان بهداشتی در آشپزخانه والدین'
                      : 'Side-by-Side Store Receipt Audit & Sanitized Kitchen Placement'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsProofLightboxOpen(false)}
                  className="w-9 h-9 bg-[var(--asa-bg)] border border-white/15 flex items-center justify-center text-[var(--asa-muted)] hover:text-[var(--asa-ink)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left: Itemized Official Store Receipt */}
                <div className="bg-[var(--asa-bg)] border border-[var(--asa-gold)]/45 p-5 font-mono text-xs space-y-3">
                  <div className="flex justify-between items-center border-b border-white/15 pb-2.5">
                    <span className="text-[var(--asa-gold)] font-bold">
                      {isFa ? 'فاکتور رسمی فروشگاه محلی زعفرانیه' : 'OFFICIAL TEHRAN STORE RECEIPT'}
                    </span>
                    <span className="text-[var(--asa-green-mid)]">#THR-90421</span>
                  </div>
                  <div className="space-y-2 text-[var(--asa-ink)]/90">
                    <div className="flex justify-between">
                      <span>{isFa ? '۱. سیب و پرتقال دست‌چین دماوند (۳ کیلو)' : '1. Hand-picked Damavand Fruit (3kg)'}</span>
                      <span>$14.00</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{isFa ? '۲. پنیر لیقوان اصل و گردوی تویسرکان' : '2. Artisanal Lighvan Cheese & Walnuts'}</span>
                      <span>$11.50</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{isFa ? '۳. نان سنگک خشخاشی تازه (۳ عدد)' : '3. Fresh Stone-Baked Sangak (3x)'}</span>
                      <span>$3.50</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{isFa ? '۴. پکیج ۳ روزه غذای کم‌نمک آسا خوراک' : '4. 3-Day Low-Sodium Asa Khoraak Pack'}</span>
                      <span>$28.00</span>
                    </div>
                  </div>
                  <div className="border-t border-white/15 pt-3 space-y-1.5">
                    <div className="flex justify-between text-[var(--asa-ink)]">
                      <span>{isFa ? 'جمع کل فاکتور فروشگاه:' : 'Store Receipt Subtotal:'}</span>
                      <span>$57.00</span>
                    </div>
                    <div className="flex justify-between text-[var(--asa-green-mid)] font-bold">
                      <span>{isFa ? 'حاشیه سود آسا روی کالاها:' : 'Asa Grocery Markup:'}</span>
                      <span>$0.00 (0%)</span>
                    </div>
                    <div className="flex justify-between text-[var(--asa-gold)]">
                      <span>{isFa ? 'کارمزد ثابت آسا همراه (خرید و چیدمان):' : 'Flat Asa Hamrah Service Fee:'}</span>
                      <span>$18.00</span>
                    </div>
                  </div>
                </div>

                {/* Right: Visual Proof of Refrigerator & Kitchen Organization */}
                <div className="bg-[var(--asa-bg)] border border-white/15 p-5 flex flex-col justify-between space-y-4">
                  <img
                    src={BRAND_IMAGES.marketHarvest}
                    alt="Sanitized Produce and Meal Trays"
                    referrerPolicy="no-referrer"
                    className="w-full h-44 object-cover border border-[var(--asa-gold)]/35"
                  />
                  <div className="space-y-2 text-xs">
                    <h4 className="font-serif text-lg text-[var(--asa-gold)]">
                      {isFa
                        ? 'چک‌لیست چیدمان در آشپزخانه والدین (با رضایت گیرنده):'
                        : 'In-Kitchen Sanitization & Placement Checklist:'}
                    </h4>
                    <ul className="space-y-1.5 text-[var(--asa-ink)]/90">
                      <li className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-[var(--asa-green-mid)] shrink-0" />
                        <span>
                          {isFa
                            ? 'شست‌وشو و خشک‌کردن میوه‌ها پیش از قرار دادن در طبقه میانی یخچال'
                            : 'All orchard fruits washed, dried, and placed on middle fridge shelf'}
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-[var(--asa-green-mid)] shrink-0" />
                        <span>
                          {isFa
                            ? 'چسباندن برچسب روز مصرف و نحوه گرم‌کردن با خط درشت روی ظروف آسا خوراک'
                            : 'Large-print Persian day & heating labels affixed to Asa Khoraak meal trays'}
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-[var(--asa-green-mid)] shrink-0" />
                        <span>
                          {isFa
                            ? 'بررسی تاریخ انقضای لبنیات قبلی یخچال و خارج کردن اقلام تاریخ‌گذشته'
                            : 'Previous dairy items checked for expiry dates with parent’s permission'}
                        </span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
