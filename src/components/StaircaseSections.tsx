import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CalendarCheck,
  Check,
  ClipboardList,
  FileCheck2,
  FileText,
  HeartHandshake,
  MapPin,
  PhoneCall,
  Quote,
  ShieldCheck,
  SlidersHorizontal,
  MessagesSquare,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import { Language, TEHRAN_SERVICE_ZONES } from '../data/catalogData';
import { SixServiceSlug } from '../data/sixServices';
import {
  WHY_SECTION_CONTENT,
  STEPS_SECTION_CONTENT,
  FORWHOM_SECTION_CONTENT,
  PROOF_SECTION_CONTENT,
  CONTACT_SECTION_CONTENT,
} from '../data/staircaseContent';
import { useSiteContent } from '../lib/useSiteContent';
import { useSiteList } from '../lib/siteLists';
import { usePrefersReducedMotion } from './Reveal';

/**
 * ASA — Fix Package Phase 3: the persuasion staircase sections.
 *
 * New homepage sections in the plan's order (plan §5): why ASA +
 * advantages, the four steps, for-whom, the coverage tool (moved up
 * next to for-whom — it is a tool, not a persuasion step), the Family
 * Update sample reframed as proof, the testimonials skeleton (CMS
 * driven, hidden until a real testimonial exists), and the closing
 * contact section. Content follows the six-services pattern: built-in
 * literals in src/data/staircaseContent.ts are the fallback, live
 * site_content rows (step-4 seed) win when an admin saves a value.
 *
 * Also in this file: the coverage checker and the Family Update card,
 * moved verbatim out of App.tsx's old "philosophy" mega-section so
 * each piece lands at its staircase position.
 */

const FA_DIGITS = ['۱', '۲', '۳', '۴'];

const ADVANTAGE_ICONS: LucideIcon[] = [
  HeartHandshake,
  ShieldCheck,
  MessagesSquare,
  SlidersHorizontal,
];
const STEP_ICONS: LucideIcon[] = [
  ClipboardList,
  PhoneCall,
  HeartHandshake,
  FileText,
];
const FORWHOM_ICONS: LucideIcon[] = [
  UtensilsCrossed,
  CalendarCheck,
  FileText,
];
const FORWHOM_SERVICES: SixServiceSlug[] = ['ghaza', 'salamat', 'gozaresh'];

function useTxt(lang: Language) {
  const isFa = lang === 'fa';
  const { get } = useSiteContent(lang);
  const txt = (key: string, fa: string, en: string) =>
    get(key, isFa ? fa : en);
  const list = (key: string, faItems: string[], enItems: string[]) => {
    const fallback = (isFa ? faItems : enItems).join('\n');
    return get(key, fallback)
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  };
  return { isFa, txt, list };
}

function SectionHeader({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
}) {
  return (
    <div className="max-w-3xl mb-10">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--asa-gold)] mb-2 font-semibold">
        {eyebrow}
      </p>
      <h2 className="font-serif text-3xl sm:text-5xl text-[var(--asa-ink)] leading-tight mb-5">
        {title}
      </h2>
      {intro ? (
        <p className="text-sm sm:text-base text-[var(--asa-muted)] leading-relaxed">
          {intro}
        </p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Why ASA + the four advantages (plan §5.4 — colleague text verbatim) */
/* ------------------------------------------------------------------ */

export const WhyAsaSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const { isFa, txt } = useTxt(lang);
  const W = WHY_SECTION_CONTENT;
  // Phase 6: advantages are a repeatable list (Admin -> Lists);
  // built-in defaults render when the collection is empty/unreachable.
  const liveAdvantages = useSiteList('advantages', lang);
  const advantages =
    liveAdvantages ??
    (isFa ? W.advantagesFa : W.advantagesEn).map((title, i) => ({
      id: `default-${i}`,
      title,
      body: (isFa ? W.advantageDescsFa : W.advantageDescsEn)[i] ?? '',
      extra: '',
      photoUrl: '',
      linkSlug: '',
    }));
  return (
    <section id="why" className="bg-[var(--asa-surface-2)]">
      <div className="py-20 px-4 sm:px-8 lg:px-14 max-w-[1440px] mx-auto">
        <SectionHeader
          eyebrow={txt('why.eyebrow', W.eyebrowFa, W.eyebrowEn)}
          title={txt('why.title', W.titleFa, W.titleEn)}
        />
        <p className="max-w-3xl text-base sm:text-lg text-[var(--asa-ink)] leading-relaxed mb-10">
          {txt('why.belief', W.beliefFa, W.beliefEn)}
        </p>
        <h3 className="text-sm font-semibold tracking-wide text-[var(--asa-ink)] mb-4">
          {txt(
            'why.advantagesTitle',
            W.advantagesTitleFa,
            W.advantagesTitleEn
          )}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {advantages.map((item, i) => {
            const Icon = ADVANTAGE_ICONS[i % ADVANTAGE_ICONS.length];
            return (
              <div
                key={item.id}
                className="bg-[var(--asa-surface)] border border-white/10 px-5 py-5"
              >
                <Icon className="w-5 h-5 text-[var(--asa-gold)] mb-3" />
                <p className="text-sm font-semibold text-[var(--asa-ink)] mb-1.5">
                  {item.title}
                </p>
                <p className="text-xs text-[var(--asa-muted)] leading-relaxed">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* How it works — the colleague's exact four steps (plan §5.5)         */
/* Desktop: four across. Mobile: vertical. CTA at the end.             */
/* ------------------------------------------------------------------ */

export const HowItWorksSection: React.FC<{
  lang: Language;
  onRequest: () => void;
}> = ({ lang, onRequest }) => {
  const { isFa, txt } = useTxt(lang);
  const S = STEPS_SECTION_CONTENT;
  // Phase 8: the step line draws in with scroll (progress 0→1 as the
  // section crosses the viewport). Reduced-motion: line shown complete.
  const reducedMotion = usePrefersReducedMotion();
  const stepsRef = useRef<HTMLElement | null>(null);
  const [lineProgress, setLineProgress] = useState(0);
  useEffect(() => {
    if (reducedMotion) {
      setLineProgress(1);
      return;
    }
    let raf = 0;
    const update = () => {
      const el = stepsRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const start = vh * 0.9;
      const end = vh * 0.35;
      const p = (start - rect.top) / Math.max(1, start - end + rect.height * 0.4);
      setLineProgress(Math.min(1, Math.max(0, p)));
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reducedMotion]);
  const liveSteps = useSiteList('steps', lang);
  const steps =
    liveSteps ??
    (isFa ? S.stepTitlesFa : S.stepTitlesEn).map((title, i) => ({
      id: `default-${i}`,
      title,
      body: (isFa ? S.stepDescsFa : S.stepDescsEn)[i] ?? '',
      extra: '',
      photoUrl: '',
      linkSlug: '',
    }));
  return (
    <section
      id="steps"
      ref={stepsRef}
      className="relative py-20 px-4 sm:px-8 lg:px-14 max-w-[1440px] mx-auto"
    >
      <SectionHeader
        eyebrow={txt('steps.eyebrow', S.eyebrowFa, S.eyebrowEn)}
        title={txt('steps.title', S.titleFa, S.titleEn)}
        intro={txt('steps.subtitle', S.subtitleFa, S.subtitleEn)}
      />
      <div
        aria-hidden="true"
        data-asa-step-line={lineProgress.toFixed(3)}
        className="relative h-[3px] bg-white/10 mb-8 overflow-hidden"
      >
        <div
          className="asa-step-line-fill absolute inset-0 bg-gradient-to-l from-[var(--asa-gold)] to-[var(--asa-green)]"
          style={{
            transform: `scaleX(${lineProgress})`,
            transformOrigin: isFa ? 'right center' : 'left center',
          }}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 md:gap-4">
        {steps.map((step, i) => {
          const Icon = STEP_ICONS[i % STEP_ICONS.length];
          return (
            <div key={step.id} className="relative">
              <div className="flex items-center gap-3 mb-3">
                <span className="w-10 h-10 rounded-full bg-[var(--asa-gold)] text-[var(--asa-on-gold)] flex items-center justify-center font-serif text-lg font-bold shrink-0">
                  {isFa ? (FA_DIGITS[i] ?? String(i + 1).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])) : i + 1}
                </span>
                <Icon className="w-5 h-5 text-[var(--asa-green)]" />
              </div>
              <p className="text-base font-semibold text-[var(--asa-ink)] mb-1.5">
                {step.title}
              </p>
              <p className="text-sm text-[var(--asa-muted)] leading-relaxed">
                {step.body}
              </p>
            </div>
          );
        })}
      </div>
      <div className="mt-10">
        <button
          type="button"
          onClick={onRequest}
          className="px-6 sm:px-8 py-4 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-sm uppercase tracking-[0.15em] font-semibold inline-flex items-center gap-2 transition-all shadow-[0_10px_30px_-8px_rgba(193,154,61,0.55)] cursor-pointer"
        >
          <span>{txt('steps.cta', S.ctaFa, S.ctaEn)}</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* For whom — the recognition moment (plan §5.6). Situation cards      */
/* link to their matching display service.                             */
/* ------------------------------------------------------------------ */

export const ForWhomSection: React.FC<{
  lang: Language;
  onOpenService: (slug: SixServiceSlug) => void;
}> = ({ lang, onOpenService }) => {
  const { isFa, txt } = useTxt(lang);
  const F = FORWHOM_SECTION_CONTENT;
  const liveCards = useSiteList('forwhom', lang);
  const cards =
    liveCards ??
    (isFa ? F.cardTitlesFa : F.cardTitlesEn).map((title, i) => ({
      id: `default-${i}`,
      title,
      body: (isFa ? F.cardDescsFa : F.cardDescsEn)[i] ?? '',
      extra: '',
      photoUrl: '',
      linkSlug: FORWHOM_SERVICES[i] ?? 'hamrah',
    }));
  return (
    <section id="forwhom" className="bg-[var(--asa-surface-2)]">
      <div className="py-20 px-4 sm:px-8 lg:px-14 max-w-[1440px] mx-auto">
        <SectionHeader
          eyebrow={txt('forwhom.eyebrow', F.eyebrowFa, F.eyebrowEn)}
          title={txt('forwhom.title', F.titleFa, F.titleEn)}
          intro={txt('forwhom.intro', F.introFa, F.introEn)}
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {cards.map((card, i) => {
            const Icon = FORWHOM_ICONS[i % FORWHOM_ICONS.length];
            const slug = (
              ['hamrah', 'ghaza', 'salamat', 'neshat', 'khaneh', 'gozaresh'].includes(
                card.linkSlug
              )
                ? card.linkSlug
                : 'hamrah'
            ) as SixServiceSlug;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onOpenService(slug)}
                className="text-start bg-[var(--asa-surface)] border border-white/10 hover:border-[var(--asa-gold)]/60 px-5 py-6 transition-colors cursor-pointer"
              >
                <Icon className="w-5 h-5 text-[var(--asa-gold)] mb-3" />
                <p className="font-serif text-lg sm:text-xl text-[var(--asa-ink)] leading-snug mb-2">
                  {card.title}
                </p>
                <p className="text-sm text-[var(--asa-muted)] leading-relaxed">
                  {card.body}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Coverage checker — moved verbatim from App.tsx's old "philosophy"   */
/* mega-section. It is a tool, not a persuasion step, so it sits       */
/* right after for-whom: the visitor who just recognised themselves    */
/* can immediately check whether their family's neighbourhood is      */
/* covered (Tehran districts 1–6).                                    */
/* ------------------------------------------------------------------ */

type TehranZone = (typeof TEHRAN_SERVICE_ZONES)[number];

export const CoverageCheckerSection: React.FC<{
  lang: Language;
  neighborhoodQuery: string;
  onNeighborhoodQueryChange: (value: string) => void;
  matchedNeighborhoodZone: TehranZone | null | undefined;
  selectedZoneId: string;
  onSelectZone: (id: string) => void;
  activeTehranZone: TehranZone;
  onJoinWaitlist: () => void;
}> = ({
  lang,
  neighborhoodQuery,
  onNeighborhoodQueryChange,
  matchedNeighborhoodZone,
  selectedZoneId,
  onSelectZone,
  activeTehranZone,
  onJoinWaitlist,
}) => {
  const { isFa, txt } = useTxt(lang);
  return (
    <section
      id="coverage"
      className="relative py-20 px-4 sm:px-8 lg:px-14 max-w-[1440px] mx-auto"
    >
      <div className="bg-[var(--asa-surface)] border border-white/10 p-5 sm:p-8">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[var(--asa-gold)] mb-2">
          <MapPin className="w-4 h-4" />
          <span>
            {txt(
              'coverage.eyebrow',
              'محدوده فعلی عملیات آسا (تهران)',
              'Current Operational Coverage (Tehran)'
            )}
          </span>
        </div>
        <h3 className="font-serif text-2xl sm:text-3xl text-[var(--asa-ink)] mb-3">
          {txt(
            'coverage.title',
            'بررسی سریع محله خانواده (در حال حاضر فعال در تهران)',
            'Check Your Family’s Neighborhood (Currently Active in Tehran)'
          )}
        </h3>

        <input
          type="text"
          value={neighborhoodQuery}
          onChange={(e) => onNeighborhoodQueryChange(e.target.value)}
          placeholder={txt(
            'coverage.searchPlaceholder',
            'جستجوی محله (مثلاً: زعفرانیه، نیاوران، سعادت‌آباد، ونک)...',
            'Type a neighborhood (e.g., Zafaranieh, Niavaran, Vanak)...'
          )}
          className="w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-4 py-2.5 text-sm text-[var(--asa-ink)] placeholder-[var(--asa-muted)]/60 outline-none mb-4"
        />

        {neighborhoodQuery.trim() !== '' && (
          <div className="mb-4 p-3.5 bg-[var(--asa-bg)] border border-[var(--asa-gold)]/40 text-xs">
            {matchedNeighborhoodZone ? (
              <div className="flex items-start gap-2 text-[var(--asa-green-mid)]">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[var(--asa-ink)] font-semibold">
                    {txt(
                      'coverage.activePrefix',
                      'تحت پوشش فعال: ',
                      'Active Coverage: '
                    )}
                    {isFa
                      ? matchedNeighborhoodZone.nameFa
                      : matchedNeighborhoodZone.nameEn}
                  </p>
                  <p className="text-[var(--asa-muted)]">
                    {isFa
                      ? matchedNeighborhoodZone.responseTimeFa
                      : matchedNeighborhoodZone.responseTimeEn}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <p className="text-[var(--asa-gold)]">
                  {txt('coverage.expansionPrefix', 'محله «', '"')}
                  {neighborhoodQuery}
                  {txt(
                    'coverage.expansionSuffix',
                    '» در فاز بعدی توسعه آسا در تهران قرار دارد.',
                    '" is in our upcoming Tehran expansion phase.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={onJoinWaitlist}
                  className="px-3 py-1.5 bg-[var(--asa-gold)] text-[var(--asa-on-gold)] font-bold text-xs whitespace-nowrap cursor-pointer shrink-0"
                >
                  {txt(
                    'coverage.waitlistCta',
                    'ثبت در فهرست انتظار محله ←',
                    'Join District Waitlist →'
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mb-5">
          {TEHRAN_SERVICE_ZONES.slice(0, 4).map((zone) => {
            const active = zone.id === selectedZoneId;
            return (
              <button
                key={zone.id}
                onClick={() => onSelectZone(zone.id)}
                className={`p-3 text-start border transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--asa-gold)]/15 border-[var(--asa-gold)] text-[var(--asa-ink)]'
                    : 'bg-[var(--asa-bg)] border-white/10 text-[var(--asa-muted)] hover:border-white/25'
                }`}
              >
                <p className="text-xs font-semibold text-[var(--asa-ink)] truncate">
                  {isFa ? zone.nameFa : zone.nameEn}
                </p>
                <p className="text-[11px] text-[var(--asa-gold)]">
                  {isFa ? zone.districtFa : zone.districtEn}
                </p>
              </button>
            );
          })}
        </div>

        <div className="bg-[var(--asa-bg)] border border-white/10 p-3.5 text-xs space-y-2.5">
          <div>
            <p className="text-[var(--asa-gold)] font-medium mb-1">
              {isFa
                ? activeTehranZone.responseTimeFa
                : activeTehranZone.responseTimeEn}
            </p>
            <p className="text-[var(--asa-muted)] truncate">
              {isFa
                ? activeTehranZone.partnerClinicsFa
                : activeTehranZone.partnerClinicsEn}
            </p>
          </div>
          <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
            <span className="text-[11px] text-[var(--asa-muted)]">
              {txt(
                'coverage.outsidePrompt',
                'محله والدین شما خارج از مناطق ۱ تا ۶ است؟',
                'Parents live outside Districts 1–6?'
              )}
            </span>
            <button
              type="button"
              onClick={onJoinWaitlist}
              className="text-[var(--asa-gold)] hover:underline font-semibold text-xs cursor-pointer"
            >
              {txt(
                'coverage.waitlistCtaLong',
                'ثبت در فهرست انتظار افتتاح محله ←',
                'Join Expansion Waitlist →'
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Family Update sample — the proof section (plan §5.7). The card      */
/* itself is moved verbatim from App.tsx; only its framing changes:    */
/* it now sits right after for-whom/coverage as the proof step, with   */
/* an explicit "this is a sample" header.                              */
/* ------------------------------------------------------------------ */

export const FamilyUpdateProofSection: React.FC<{
  lang: Language;
  onOpenTracker: () => void;
}> = ({ lang, onOpenTracker }) => {
  const { txt } = useTxt(lang);
  const P = PROOF_SECTION_CONTENT;
  return (
    <section id="proof" className="bg-[var(--asa-surface-2)]">
      <div className="py-20 px-4 sm:px-8 lg:px-14 max-w-[1440px] mx-auto">
        <SectionHeader
          eyebrow={txt('proof.eyebrow', P.eyebrowFa, P.eyebrowEn)}
          title={txt('proof.title', P.titleFa, P.titleEn)}
          intro={txt('proof.intro', P.introFa, P.introEn)}
        />
        {txt('proof.photoUrl', '', '') !== '' && (
          <div className="max-w-3xl mb-4 overflow-hidden border border-white/10">
            <img
              src={txt('proof.photoUrl', '', '')}
              alt=""
              loading="lazy"
              className="w-full h-64 object-cover object-center"
            />
          </div>
        )}
        <div className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/35 p-5 sm:p-8 flex flex-col justify-between max-w-3xl">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs uppercase tracking-[0.18em] text-[var(--asa-gold)] flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4" />
                <span>
                  {txt(
                    'familyUpdate.eyebrow',
                    'نمونه «گزارش واقعی خانواده»',
                    'Sample Factual Family Update'
                  )}
                </span>
              </span>
              <span className="font-mono text-[11px] text-[var(--asa-green-mid)] bg-[var(--asa-green-mid)]/15 px-2.5 py-0.5 border border-[var(--asa-green-mid)]/30">
                {txt(
                  'familyUpdate.badge',
                  'پس از هر خدمت',
                  'After Every Visit'
                )}
              </span>
            </div>

            <h3 className="font-serif text-2xl sm:text-3xl text-[var(--asa-ink)] mb-4">
              {txt(
                'familyUpdate.title',
                'گزارش مستند به همراه تصویر فاکتور رسمی',
                'Documented Summary & Official Store Receipt'
              )}
            </h3>

            <div className="bg-[var(--asa-bg)] border border-white/15 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <span className="text-[var(--asa-gold)] font-mono">
                  REF: ASA-849201 ·{' '}
                  {txt(
                    'familyUpdate.sampleFamily',
                    'خانواده نمونه (زعفرانیه)',
                    'Sample family (Zafaranieh)'
                  )}
                </span>
                <span className="text-[11px] text-[var(--asa-green-mid)]">
                  {txt('familyUpdate.verified', 'تاییدشده', 'Verified')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                <div className="bg-[var(--asa-surface)] p-2.5 border border-white/5">
                  <span className="text-[var(--asa-muted)] block">
                    {txt(
                      'familyUpdate.visitTimeLabel',
                      'ساعت حضور:',
                      'Visit Time:'
                    )}
                  </span>
                  <span className="font-mono text-[var(--asa-ink)]">
                    14:10 – 16:05 IRST
                  </span>
                </div>
                <div className="bg-[var(--asa-surface)] p-2.5 border border-white/5">
                  <span className="text-[var(--asa-muted)] block">
                    {txt(
                      'familyUpdate.receiptLabel',
                      'فاکتور رسمی فروشگاه:',
                      'Store Receipt:'
                    )}
                  </span>
                  <span className="font-mono text-[var(--asa-gold)]">
                    {txt(
                      'familyUpdate.receiptValue',
                      'پیوست شده (۱۰۰٪ منطبق)',
                      'Attached (100% Match)'
                    )}
                  </span>
                </div>
              </div>

              <p className="text-[var(--asa-ink)]/85 leading-relaxed">
                {txt(
                  'familyUpdate.body',
                  'تمامی اقلام میوه دست‌چین، لبنیات و بسته‌های کم‌نمک «آسا خوراک» در یخچال چیده شد و برگه نوبت کلینیک چشم‌پزشکی روز سه‌شنبه تحویل گردید.',
                  'All hand-picked produce, dairy, and dated low-sodium Asa Khoraak meals were arranged in the fridge, and Tuesday’s clinic appointment slip was confirmed.'
                )}
              </p>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
            <span className="text-[var(--asa-muted)]">
              {txt(
                'familyUpdate.channels',
                'ارسال از طریق پنل، واتساپ و ایمیل',
                'Sent via Portal, WhatsApp & Email'
              )}
            </span>
            <button
              onClick={onOpenTracker}
              className="text-[var(--asa-gold)] hover:underline font-medium cursor-pointer"
            >
              {txt(
                'familyUpdate.trackerCta',
                'مشاهده رهگیری زنده ←',
                'Open Live Tracker →'
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Family stories — CMS-driven skeleton (plan §5.8). The honesty rule: */
/* no fabricated testimonial is ever rendered. The section reads        */
/* testimonials.t1/t2 from the CMS with EMPTY fallbacks and renders    */
/* nothing at all — not even its heading — until an admin publishes    */
/* a real testimonial there. The old hard-coded sample quotes          */
/* sample quotes were deleted entirely in Phase 6.                    */
/* ------------------------------------------------------------------ */

export const TestimonialsSection: React.FC<{ lang: Language }> = ({
  lang,
}) => {
  const { txt } = useTxt(lang);
  // Phase 6: testimonials are a repeatable list (Admin -> Lists).
  // The legacy testimonials.t1/t2 site_content rows remain a fallback
  // so a quote published the old way still shows.
  const liveItems = useSiteList('testimonials', lang);
  const items = (
    liveItems?.map((item) => ({
      quote: item.body,
      author: item.title,
      role: item.extra,
      photoUrl: item.photoUrl,
    })) ??
    [1, 2].map((n) => ({
      quote: txt(`testimonials.t${n}.quote`, '', ''),
      author: txt(`testimonials.t${n}.author`, '', ''),
      role: txt(`testimonials.t${n}.role`, '', ''),
      photoUrl: '',
    }))
  ).filter((t) => t.quote.trim() !== '');
  if (items.length === 0) return null;
  return (
    <section
      id="stories"
      className="relative py-20 px-4 sm:px-8 lg:px-14 max-w-[1440px] mx-auto"
    >
      <h3 className="font-serif text-2xl sm:text-3xl text-[var(--asa-ink)] mb-8 flex items-center gap-2.5">
        <Quote className="w-5 h-5 text-[var(--asa-gold)]" />
        <span>
          {txt(
            'testimonials.title',
            'تجربه خانواده‌ها با آسا',
            'What Families Say About ASA'
          )}
        </span>
      </h3>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {items.map((t, idx) => (
          <blockquote
            key={idx}
            className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/30 p-5 sm:p-6 flex flex-col justify-between"
          >
            <p className="font-serif text-sm sm:text-base text-[var(--asa-ink)]/90 leading-relaxed mb-4">
              {lang === 'fa' ? t.quote : `“${t.quote}”`}
            </p>
            <footer className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
              <div className="flex items-center gap-3">
                {t.photoUrl !== '' && (
                  <img
                    src={t.photoUrl}
                    alt={t.author}
                    loading="lazy"
                    className="w-11 h-11 rounded-full object-cover border border-[var(--asa-gold)]/40"
                  />
                )}
                <div>
                <strong className="text-[var(--asa-gold)] block">
                  {t.author}
                </strong>
                <span className="text-[var(--asa-muted)]">{t.role}</span>
                </div>
              </div>
              <ShieldCheck className="w-4 h-4 text-[var(--asa-green-mid)]" />
            </footer>
          </blockquote>
        ))}
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Closing contact section (plan §5.10 + §6): one title, one CTA.      */
/* ------------------------------------------------------------------ */

export const ContactEndingSection: React.FC<{
  lang: Language;
  onRequest: () => void;
}> = ({ lang, onRequest }) => {
  const { txt } = useTxt(lang);
  const C = CONTACT_SECTION_CONTENT;
  return (
    <section id="contact" className="bg-[var(--asa-green-deep)]">
      <div className="py-20 px-4 sm:px-8 lg:px-14 max-w-[1440px] mx-auto text-center">
        <h2 className="font-serif text-3xl sm:text-5xl text-[#F5F2EB] leading-tight mb-4 max-w-3xl mx-auto">
          {txt('contact.title', C.titleFa, C.titleEn)}
        </h2>
        <p className="text-sm sm:text-base text-[#F5F2EB]/75 leading-relaxed mb-8 max-w-2xl mx-auto">
          {txt('contact.subtitle', C.subtitleFa, C.subtitleEn)}
        </p>
        <button
          type="button"
          onClick={onRequest}
          className="px-6 sm:px-8 py-4 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-sm uppercase tracking-[0.15em] font-semibold inline-flex items-center gap-2 transition-all shadow-[0_10px_30px_-8px_rgba(0,0,0,0.5)] cursor-pointer"
        >
          <span>{txt('contact.cta', C.ctaFa, C.ctaEn)}</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};
