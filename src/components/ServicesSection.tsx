import React, { useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  X,
  ChevronDown,
  ShieldAlert,
  ArrowUpRight,
  HeartHandshake,
  UtensilsCrossed,
  CalendarCheck,
  Sun,
  Home,
  FileText,
  MessagesSquare,
  Footprints,
  ShoppingBag,
  ShoppingBasket,
  Video,
  Gift,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Language } from '../data/catalogData';
import {
  SIX_SERVICES_META,
  SIX_SERVICES_CONTENT,
  SIX_SECTION_CONTENT,
  SixServiceSlug,
} from '../data/sixServices';
import { SIX_SERVICE_PHOTOS } from '../assets/sixServicePhotosData';
import { useSiteContent } from '../lib/useSiteContent';
import { useSiteList } from '../lib/siteLists';

/**
 * ASA — Fix Package Phase 2: the six-services section.
 *
 * Replaces the old 3-pillar catalogue (fully-expanded "express" text
 * wall + per-service modal) with the plan's selector pattern
 * (plan §5.2): ASA's positioning and the colleague's eight-capability
 * list on top, a selector grid of the six display services, and the
 * chosen service's full explanation opening BELOW the selector, in
 * place — no modal, no navigation.
 *
 * Display content is CMS data (public.site_content, section
 * "sixServices", keys six.*): the live value wins, the colleague's
 * built-in text in src/data/sixServices.ts is the fallback, and
 * six.<slug>.active / six.<slug>.sort let an admin hide and reorder
 * services from Admin → Content. Ordering keeps running on the three
 * technical services; each display service's consultation CTA asks
 * App to pre-select its mapped flagship technical service in the
 * existing order drawer (mapping documented in sixServices.ts).
 */

interface ServicesSectionProps {
  lang: Language;
  openSlug: SixServiceSlug | null;
  onOpenSlugChange: (slug: SixServiceSlug | null) => void;
  onRequestConsultation: (slug: SixServiceSlug) => void;
  /**
   * Phase 7: extra content rendered inside the آسا غذا expansion,
   * below the consultation CTA — the demoted Khoraak catalogue
   * lives behind the غذا service, not on the homepage body.
   */
  ghazaExtra?: React.ReactNode;
}

const SERVICE_ICONS: Record<SixServiceSlug, LucideIcon> = {
  hamrah: HeartHandshake,
  ghaza: UtensilsCrossed,
  salamat: CalendarCheck,
  neshat: Sun,
  khaneh: Home,
  gozaresh: FileText,
};

const CAPABILITY_ICONS: LucideIcon[] = [
  MessagesSquare,
  Footprints,
  ShoppingBag,
  CalendarCheck,
  ShoppingBasket,
  Video,
  Gift,
  FileText,
];

interface ResolvedSixService {
  slug: SixServiceSlug;
  name: string;
  tagline: string;
  description: string;
  includes: string[];
  excludes: string[];
  priceBasis: string;
  note: string;
  photoUrl: string;
}

export const ServicesSection: React.FC<ServicesSectionProps> = ({
  lang,
  openSlug,
  onOpenSlugChange,
  onRequestConsultation,
  ghazaExtra,
}) => {
  const isFa = lang === 'fa';
  const { get } = useSiteContent(lang);
  const expansionRef = useRef<HTMLDivElement | null>(null);

  const txt = (key: string, fa: string, en: string) =>
    get(key, isFa ? fa : en);
  const list = (key: string, faItems: string[], enItems: string[]) => {
    const fallback = (isFa ? faItems : enItems).join('\n');
    return get(key, fallback)
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  };

  const S = SIX_SECTION_CONTENT;

  const services = useMemo<ResolvedSixService[]>(() => {
    const bySlug = new Map(
      SIX_SERVICES_CONTENT.map((svc) => [svc.slug, svc])
    );
    return SIX_SERVICES_META.map((meta, idx) => {
      const base = bySlug.get(meta.slug)!;
      return { meta, base, idx };
    })
      .filter(
        ({ meta }) =>
          get(`six.${meta.slug}.active`, 'true').trim().toLowerCase() !==
          'false'
      )
      .sort((a, b) => {
        const sa = parseFloat(get(`six.${a.meta.slug}.sort`, `${a.idx + 1}`));
        const sb = parseFloat(get(`six.${b.meta.slug}.sort`, `${b.idx + 1}`));
        return (Number.isNaN(sa) ? a.idx : sa) - (Number.isNaN(sb) ? b.idx : sb);
      })
      .map(({ meta, base }) => ({
        slug: meta.slug,
        name: txt(
          `six.${meta.slug}.name`,
          base.nameFa,
          base.nameEn
        ),
        tagline: txt(
          `six.${meta.slug}.tagline`,
          base.taglineFa,
          base.taglineEn
        ),
        description: txt(
          `six.${meta.slug}.description`,
          base.descriptionFa,
          base.descriptionEn
        ),
        includes: list(
          `six.${meta.slug}.includes`,
          base.includesFa,
          base.includesEn
        ),
        excludes: list(
          `six.${meta.slug}.excludes`,
          base.excludesFa,
          base.excludesEn
        ),
        priceBasis: txt(
          `six.${meta.slug}.priceBasis`,
          base.priceBasisFa,
          base.priceBasisEn
        ),
        note: txt(`six.${meta.slug}.note`, base.noteFa, base.noteEn),
        // Phase 6 photo field: an admin-uploaded photo (Admin ->
        // Content, six.<slug>.photoUrl) replaces the built-in photo.
        photoUrl: txt(`six.${meta.slug}.photoUrl`, '', ''),
      }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [get, isFa]);

  const openService = services.find((s) => s.slug === openSlug) ?? null;

  // When a service opens (selector click or a hero anchor), bring its
  // explanation into view — the plan's "the page scrolls to it" step.
  useEffect(() => {
    if (!openSlug) return;
    const timer = window.setTimeout(() => {
      expansionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 90);
    return () => window.clearTimeout(timer);
  }, [openSlug]);

  // Phase 6: capabilities are a repeatable list (Admin -> Lists);
  // the colleague's eight built-in items are the silent fallback.
  const liveCapabilities = useSiteList('capabilities', lang);
  const capabilities =
    liveCapabilities?.map((item) => item.title) ??
    (isFa ? S.capabilitiesFa : S.capabilitiesEn);

  return (
    <section
      id="services"
      className="relative py-10 sm:py-12 px-4 sm:px-8 lg:px-14 max-w-[1440px] mx-auto"
    >
      {/* Section header + ASA positioning (colleague texts) */}
      <div className="max-w-3xl mb-6">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--asa-gold)] mb-2 font-semibold">
          {txt('six.eyebrow', S.eyebrowFa, S.eyebrowEn)}
        </p>
        <h2 className="font-serif text-2xl sm:text-4xl text-[var(--asa-ink)] leading-tight mb-3">
          {txt('six.title', S.titleFa, S.titleEn)}
        </h2>
        <p className="text-sm sm:text-base text-[var(--asa-muted)] leading-relaxed">
          {txt('six.positioning', S.positioningFa, S.positioningEn)}
        </p>
        <p
          className={`mt-5 text-base sm:text-lg text-[var(--asa-ink)] font-medium leading-relaxed border-[var(--asa-gold)] ${
            isFa ? 'border-r-2 pr-4' : 'border-l-2 pl-4'
          }`}
        >
          {txt('six.definition', S.definitionFa, S.definitionEn)}
        </p>
      </div>

      {/* The colleague's eight capabilities, as a scannable icon grid */}
      <div className="mb-14">
        <h3 className="text-sm font-semibold tracking-wide text-[var(--asa-ink)] mb-4">
          {txt(
            'six.capabilitiesTitle',
            S.capabilitiesTitleFa,
            S.capabilitiesTitleEn
          )}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {capabilities.map((item, i) => {
            const Icon = CAPABILITY_ICONS[i % CAPABILITY_ICONS.length];
            return (
              <div
                key={`${i}-${item}`}
                className="flex items-center gap-3 bg-[var(--asa-surface)] border border-white/10 px-4 py-3.5"
              >
                <span className="w-9 h-9 shrink-0 flex items-center justify-center bg-[var(--asa-bg)] border border-[var(--asa-gold)]/40 text-[var(--asa-gold)]">
                  <Icon className="w-4.5 h-4.5" />
                </span>
                <span className="text-xs sm:text-[13px] text-[var(--asa-ink)]/90 leading-relaxed">
                  {item}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selector: six light cards (photo + name + one benefit line) */}
      <p className="text-xs text-[var(--asa-muted)] mb-4">
        {txt('six.selectHint', S.selectHintFa, S.selectHintEn)}
      </p>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
        {services.map((svc) => {
          const Icon = SERVICE_ICONS[svc.slug];
          const isOpen = openSlug === svc.slug;
          return (
            <button
              key={svc.slug}
              type="button"
              onClick={() => onOpenSlugChange(isOpen ? null : svc.slug)}
              aria-expanded={isOpen}
              className={`group text-start bg-[var(--asa-surface)] border overflow-hidden transition-all duration-300 cursor-pointer ${
                isOpen
                  ? 'border-[var(--asa-gold)] ring-1 ring-[var(--asa-gold)]/50 shadow-[0_18px_40px_-16px_rgba(193,154,61,0.45)]'
                  : 'border-white/10 hover:border-[var(--asa-gold)]/60'
              }`}
            >
              <div className="relative h-32 sm:h-44 overflow-hidden bg-[var(--asa-bg)]">
                <img
                  src={svc.photoUrl !== '' ? svc.photoUrl : SIX_SERVICE_PHOTOS[svc.slug]}
                  alt={svc.name}
                  loading="lazy"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[var(--asa-surface)]/85 via-transparent to-transparent" />
                <span className="absolute bottom-2.5 start-3 w-8 h-8 flex items-center justify-center bg-[var(--asa-bg)]/85 backdrop-blur-sm border border-[var(--asa-gold)]/45 text-[var(--asa-gold)]">
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-serif text-lg sm:text-2xl text-[var(--asa-ink)] group-hover:text-[var(--asa-gold)] transition-colors leading-snug">
                    {svc.name}
                  </h3>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 mt-1 text-[var(--asa-gold)] transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </div>
                <p className="text-[11px] sm:text-xs text-[var(--asa-muted)] leading-relaxed mt-1.5">
                  {svc.tagline}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Expansion: the chosen service opens BELOW the selector, in
          place — no modal, no navigation (plan §5.2). */}
      <AnimatePresence initial={false}>
        {openService && (
          <motion.div
            key={openService.slug}
            ref={expansionRef}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            className="overflow-hidden scroll-mt-28"
          >
            <div className="mt-6 bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 shadow-[0_24px_50px_-20px_rgba(22,33,29,0.35)]">
              <div className="grid grid-cols-1 lg:grid-cols-5">
                <div className="relative h-56 lg:h-auto lg:col-span-2 overflow-hidden bg-[var(--asa-bg)]">
                  <img
                    src={openService.photoUrl !== '' ? openService.photoUrl : SIX_SERVICE_PHOTOS[openService.slug]}
                    alt={openService.name}
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                </div>
                <div className="lg:col-span-3 p-6 sm:p-8">
                  <h3 className="font-serif text-2xl sm:text-3xl text-[var(--asa-ink)] mb-3">
                    {openService.name}
                  </h3>
                  <p className="text-sm sm:text-base text-[var(--asa-ink)]/90 leading-relaxed mb-6">
                    {openService.description}
                  </p>

                  {openService.note.trim() !== '' && (
                    <div className="flex items-start gap-3 bg-[var(--asa-bg)] border border-[#D99B26]/45 p-4 mb-6">
                      <ShieldAlert className="w-5 h-5 text-[#D99B26] shrink-0 mt-0.5" />
                      <p className="text-xs sm:text-sm text-[var(--asa-ink)] leading-relaxed font-medium">
                        {openService.note}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                    <div>
                      <h4 className="text-xs uppercase tracking-[0.16em] text-[var(--asa-green)] font-semibold mb-3">
                        {txt(
                          'six.includesTitle',
                          S.includesTitleFa,
                          S.includesTitleEn
                        )}
                      </h4>
                      <ul className="space-y-2">
                        {openService.includes.map((item, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--asa-ink)]/85"
                          >
                            <Check className="w-4 h-4 text-[var(--asa-green)] shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    {openService.excludes.length > 0 && (
                      <div>
                        <h4 className="text-xs uppercase tracking-[0.16em] text-[#D99B26] font-semibold mb-3">
                          {txt(
                            'six.excludesTitle',
                            S.excludesTitleFa,
                            S.excludesTitleEn
                          )}
                        </h4>
                        <ul className="space-y-2">
                          {openService.excludes.map((item, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--asa-muted)]"
                            >
                              <X className="w-4 h-4 text-[#D99B26] shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="flex items-start gap-2.5 border-t border-white/10 pt-4 mb-6">
                    <Wallet className="w-4 h-4 text-[var(--asa-gold)] shrink-0 mt-0.5" />
                    <p className="text-xs sm:text-sm text-[var(--asa-muted)] leading-relaxed">
                      <span className="text-[var(--asa-ink)] font-semibold">
                        {txt(
                          'six.priceBasisTitle',
                          S.priceBasisTitleFa,
                          S.priceBasisTitleEn
                        )}
                        :{' '}
                      </span>
                      {openService.priceBasis}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRequestConsultation(openService.slug)}
                    className="px-6 sm:px-8 py-3.5 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-xs sm:text-sm uppercase tracking-[0.15em] font-semibold inline-flex items-center gap-2 transition-all shadow-[0_10px_30px_-8px_rgba(193,154,61,0.55)] cursor-pointer"
                  >
                    <span>
                      {txt('six.consultCta', S.consultCtaFa, S.consultCtaEn)}
                    </span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {openService.slug === 'ghaza' && ghazaExtra && (
                <div className="border-t border-[var(--asa-gold)]/30">
                  {ghazaExtra}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
