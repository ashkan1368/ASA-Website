#!/usr/bin/env node
/**
 * ASA — CMS seed generator (steps 1 + 2).
 *
 * Emits ~/workspace/ASA-cms-step1-seed.sql (branch phase2/cms-step1)
 * and ~/workspace/ASA-cms-step2-seed.sql (branch phase2/cms-step2),
 * each with idempotent inserts (ON CONFLICT (key) DO NOTHING) into
 * public.site_content. The step-2 file contains ONLY the rows added
 * in step 2; the step-1 output is unchanged.
 *
 * Where does each value come from? The site renders homepage copy
 * from four places today, and the seed must match the RENDERED text
 * byte-for-byte (otherwise seeding would change visible copy):
 *   - locale:     src/i18n/locales/fa.json + en.json (hero metrics,
 *                 brand name/motto, intro overlay, header labels) —
 *                 read live from the JSON files.
 *   - siteConfig: INITIAL_SITE_CONFIG in src/App.tsx (hero headline,
 *                 subtitle, coverage note) — parsed out of App.tsx.
 *   - literal:    fa/en ternaries hard-coded in components (section
 *                 headings, CTAs, steps). Transcribed in the MANIFESTs
 *                 below and VERIFIED: the script fails if a literal
 *                 is not found verbatim in the src tree.
 *   - data:       ASA_FAQS / CLIENT_TESTIMONIALS in
 *                 src/data/catalogData.ts (step 2) — only their text
 *                 fields become content keys; the array structure
 *                 (order, count) stays in code. Parsed out of the
 *                 data file, so values are verbatim by construction
 *                 and still self-checked against the src tree.
 *
 * Usage:  node scripts/generate-content-seed.mjs
 * Output: ../../ASA-cms-step1-seed.sql and ../../ASA-cms-step2-seed.sql
 *         (i.e. ~/workspace/), printed row counts on stdout. Run AFTER
 *         ASA-cms-step1-schema.sql.
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '..');
const outPath = resolve(scriptDir, '..', '..', 'ASA-cms-step1-seed.sql');
const outPathStep2 = resolve(scriptDir, '..', '..', 'ASA-cms-step2-seed.sql');

const faJson = JSON.parse(
  readFileSync(join(repoRoot, 'src/i18n/locales/fa.json'), 'utf8')
);
const enJson = JSON.parse(
  readFileSync(join(repoRoot, 'src/i18n/locales/en.json'), 'utf8')
);

function localeValue(json, path) {
  const value = path
    .split('.')
    .reduce((acc, part) => (acc == null ? acc : acc[part]), json);
  if (typeof value !== 'string') {
    throw new Error(`Locale key missing or not a string: ${path}`);
  }
  return value;
}

// ---- INITIAL_SITE_CONFIG out of src/App.tsx -------------------------
const appTsx = readFileSync(join(repoRoot, 'src/App.tsx'), 'utf8');
const cfgMatch = appTsx.match(
  /const INITIAL_SITE_CONFIG: SiteContentConfig = \{([\s\S]*?)\};/
);
if (!cfgMatch) throw new Error('INITIAL_SITE_CONFIG not found in src/App.tsx');
// The block is a plain object literal of string fields (repo-local file).
const siteConfig = new Function(`return ({${cfgMatch[1]}});`)();

// ---- ASA_FAQS / CLIENT_TESTIMONIALS out of src/data/catalogData.ts --
// Plain object-literal arrays of string fields (repo-local file),
// parsed the same way as INITIAL_SITE_CONFIG above.
const catalogTs = readFileSync(
  join(repoRoot, 'src/data/catalogData.ts'),
  'utf8'
);
function parseDataArray(name) {
  const match = catalogTs.match(
    new RegExp(`export const ${name} = (\\[[\\s\\S]*?\\n\\]);`)
  );
  if (!match) throw new Error(`${name} not found in src/data/catalogData.ts`);
  return new Function(`return (${match[1]});`)();
}
const ASA_FAQS = parseDataArray('ASA_FAQS');
const CLIENT_TESTIMONIALS = parseDataArray('CLIENT_TESTIMONIALS');

// ---- src blob for the literal self-check ----------------------------
function collectSrc(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) collectSrc(p, acc);
    else if (/\.(ts|tsx)$/.test(name)) acc.push(readFileSync(p, 'utf8'));
  }
  return acc;
}
const srcBlob = collectSrc(join(repoRoot, 'src')).join('\n');

// ---- MANIFEST --------------------------------------------------------
// Fix Package Phase 1 (2026-12-06): the manifest no longer carries the
// removed hero elements (express box, old CTAs, steps, metric cards) —
// their site_content rows were deleted live with this phase. New hero
// keys (consultCta, serviceNames, trust strip) and the header theme keys
// were added below.
// source: { kind: 'locale', path } | { kind: 'siteConfig', field } |
//         { kind: 'literal', fa, en }
const L = (fa, en) => ({ kind: 'literal', fa, en });
const MANIFEST = [
  // ---------------------------------------------------------- brand
  { key: 'brand.name', section: 'brand', labelFa: 'نام برند', labelEn: 'Brand name', source: { kind: 'locale', path: 'brand.name' } },
  { key: 'brand.motto', section: 'brand', labelFa: 'شعار برند', labelEn: 'Brand motto', source: { kind: 'locale', path: 'brand.motto' } },
  { key: 'brand.coverageNote', section: 'brand', labelFa: 'یادداشت مناطق پوشش', labelEn: 'Coverage note (hero badge + footer)', source: { kind: 'siteConfig', field: 'operationalCityNote' } },

  // ----------------------------------------------------------- hero
  { key: 'hero.title', section: 'hero', labelFa: 'عنوان اصلی هیرو', labelEn: 'Hero headline', source: { kind: 'siteConfig', field: 'heroTitle' } },
  { key: 'hero.highlight', section: 'hero', labelFa: 'بخش برجسته عنوان (طلایی)', labelEn: 'Hero headline highlight (gold)', source: { kind: 'siteConfig', field: 'heroHighlight' } },
  { key: 'hero.subtitle', section: 'hero', labelFa: 'زیرعنوان هیرو', labelEn: 'Hero subtitle', multiline: true, source: { kind: 'siteConfig', field: 'heroSubtitle' } },
  { key: 'hero.consultCta', section: 'hero', labelFa: 'دکمه درخواست مشاوره (هیرو)', labelEn: 'Consultation request button (hero)', source: L('درخواست مشاوره', 'Request Consultation') },
  { key: 'hero.serviceNames', section: 'hero', labelFa: 'نام شش خدمت در هیرو (با «·» جدا شود)', labelEn: 'Six service names in the hero (separate with ·)', source: { kind: 'locale', path: 'hero.serviceNames' } },
  { key: 'hero.trustDistricts', section: 'hero', labelFa: 'نوار اعتماد — مناطق تحت پوشش', labelEn: 'Trust strip — coverage districts', source: { kind: 'locale', path: 'hero.trustDistricts' } },
  { key: 'hero.trustCompanion', section: 'hero', labelFa: 'نوار اعتماد — همراه انسانی', labelEn: 'Trust strip — human companionship', source: { kind: 'locale', path: 'hero.trustCompanion' } },
  { key: 'hero.trustReport', section: 'hero', labelFa: 'نوار اعتماد — گزارش تصویری', labelEn: 'Trust strip — photo report', source: { kind: 'locale', path: 'hero.trustReport' } },

  // ------------------------------------------------------- services
  // Fix Package Phase 2 (2026-12-06): the old 3-pillar services
  // section was replaced by the six-services selector, so its heading
  // keys (services.eyebrow/title/titleHighlight/titleSuffix) left the
  // manifest — their site_content rows were deleted live with this
  // phase. The six services' copy lives in the step-3 manifest below
  // (section "sixServices", keys six.*).

  // ---------------------------------------------------- supermarket
  { key: 'supermarket.eyebrow', section: 'supermarket', labelFa: 'برچسب بالای عنوان سوپرمارکت', labelEn: 'Supermarket section eyebrow', source: L('آسا خوراک و سوپرمارکت خانواده · قیمت خالص فاکتور فروشگاه', 'Asa Khoraak & Family Supermarket · Exact Store Receipt Pricing') },
  { key: 'supermarket.title', section: 'supermarket', labelFa: 'عنوان سوپرمارکت — بخش اول', labelEn: 'Supermarket title — first part', source: L('سوپرمارکت خانواده و', 'Asa Khoraak &') },
  { key: 'supermarket.titleHighlight', section: 'supermarket', labelFa: 'عنوان سوپرمارکت — بخش برجسته (طلایی)', labelEn: 'Supermarket title — highlight (gold)', source: L('آسا خوراک', 'Family Market') },

  // ------------------------------------------------------- packages
  { key: 'packages.eyebrow', section: 'packages', labelFa: 'برچسب بالای عنوان بسته‌ها', labelEn: 'Packages section eyebrow', source: L('ابزارهای هوشمند برنامه‌ریزی و شفافیت مالی آسا', 'ASA Smart Family Planning & Financial Transparency Suite') },
  { key: 'packages.title', section: 'packages', labelFa: 'عنوان بسته‌ها — بخش اول', labelEn: 'Packages title — first part', source: L('اشتراک ماهانه، تقویم مناسبت‌ها و', 'Monthly Plans, Occasion Calendar &') },
  { key: 'packages.titleHighlight', section: 'packages', labelFa: 'عنوان بسته‌ها — بخش برجسته (طلایی)', labelEn: 'Packages title — highlight (gold)', source: L('شفافیت ۱۰۰٪ فاکتور', 'Zero-Markup Proof') },

  // ------------------------------------------------------- coverage
  { key: 'coverage.eyebrow', section: 'coverage', labelFa: 'برچسب بالای عنوان پوشش مناطق', labelEn: 'Coverage section eyebrow', source: L('محدوده فعلی عملیات آسا (تهران)', 'Current Operational Coverage (Tehran)') },
  { key: 'coverage.title', section: 'coverage', labelFa: 'عنوان بررسی محله', labelEn: 'Coverage checker title', source: L('بررسی سریع محله خانواده (در حال حاضر فعال در تهران)', 'Check Your Family’s Neighborhood (Currently Active in Tehran)') },

  // --------------------------------------------------- familyUpdate
  { key: 'familyUpdate.eyebrow', section: 'familyUpdate', labelFa: 'برچسب بالای نمونه گزارش خانواده', labelEn: 'Sample family update eyebrow', source: L('نمونه «گزارش واقعی خانواده»', 'Sample Factual Family Update') },
  { key: 'familyUpdate.badge', section: 'familyUpdate', labelFa: 'نشان نمونه گزارش (پس از هر خدمت)', labelEn: 'Sample family update badge', source: L('پس از هر خدمت', 'After Every Visit') },
  { key: 'familyUpdate.title', section: 'familyUpdate', labelFa: 'عنوان نمونه گزارش خانواده', labelEn: 'Sample family update title', source: L('گزارش مستند به همراه تصویر فاکتور رسمی', 'Documented Summary & Official Store Receipt') },

  // --------------------------------------------------- testimonials
  { key: 'testimonials.title', section: 'testimonials', labelFa: 'عنوان بخش تجربه خانواده‌ها', labelEn: 'Testimonials section title', source: L('تجربه خانواده‌ها با آسا', 'What Families Say About ASA') },

  // ------------------------------------------------------------ faq
  { key: 'faq.title', section: 'faq', labelFa: 'عنوان بخش پرسش‌های متداول', labelEn: 'FAQ section title', source: L('پرسش‌های متداول', 'Frequently Asked Questions') },
];

// ---- MANIFEST step 2 --------------------------------------------------
// source: same kinds as step 1, plus { kind: 'faqData', index, field }
// and { kind: 'testimonialData', index, field } reading the text
// fields of ASA_FAQS / CLIENT_TESTIMONIALS in catalogData.ts.
const FA_DIGITS = ['۱', '۲', '۳', '۴', '۵', '۶'];
const MANIFEST_STEP2 = [
  // ------------------------------------------------- brand (step 2)
  { key: 'brand.tagline', section: 'brand', labelFa: 'شعار کامل برند (صفحه ورود)', labelEn: 'Brand tagline (intro overlay)', source: { kind: 'locale', path: 'brand.tagline' } },
  { key: 'brand.fullMotto', section: 'brand', labelFa: 'شعار بالای صفحه ورود', labelEn: 'Full motto (intro top bar)', source: { kind: 'locale', path: 'brand.fullMotto' } },

  // ------------------------------------------------------------ intro
  { key: 'intro.headline', section: 'intro', labelFa: 'عنوان صفحه ورود', labelEn: 'Intro headline', source: { kind: 'locale', path: 'intro.headline' } },
  { key: 'intro.enterButton', section: 'intro', labelFa: 'دکمه ورود به وب‌سایت', labelEn: 'Intro enter button', source: { kind: 'locale', path: 'intro.enterButton' } },
  { key: 'intro.clickHint', section: 'intro', labelFa: 'راهنمای کلیک برای ورود', labelEn: 'Intro click hint', source: { kind: 'locale', path: 'intro.clickHint' } },
  { key: 'intro.transitioning', section: 'intro', labelFa: 'متن در حال انتقال', labelEn: 'Intro transitioning text', source: { kind: 'locale', path: 'intro.transitioning' } },
  { key: 'intro.downloadStandalone', section: 'intro', labelFa: 'دکمه دانلود پکیج مستقل', labelEn: 'Intro download button', source: { kind: 'locale', path: 'intro.downloadStandalone' } },

  // ----------------------------------------------------------- header
  { key: 'header.servicesAndMarket', section: 'header', labelFa: 'دکمه خدمات و سوپرمارکت', labelEn: 'Services & Market button', source: { kind: 'locale', path: 'header.servicesAndMarket' } },
  { key: 'header.pillarServices', section: 'header', labelFa: 'عنوان ستون خدمات در منوی سربرگ', labelEn: 'Header menu — services column heading', source: { kind: 'locale', path: 'header.pillarServices' } },
  { key: 'header.familySupermarket', section: 'header', labelFa: 'عنوان ستون سوپرمارکت در منوی سربرگ', labelEn: 'Header menu — supermarket column heading', source: { kind: 'locale', path: 'header.familySupermarket' } },
  { key: 'header.zeroMarkupBadge', section: 'header', labelFa: 'نشان ۰٪ سود کالا در منوی سربرگ', labelEn: 'Header menu — zero-markup badge', source: { kind: 'locale', path: 'header.zeroMarkupBadge' } },
  { key: 'header.teamVideos', section: 'header', labelFa: 'دکمه ویدیوی همراهان در منوی سربرگ', labelEn: 'Header menu — team videos button', source: { kind: 'locale', path: 'header.teamVideos' } },
  { key: 'header.coverageAndFaqs', section: 'header', labelFa: 'دکمه مناطق پوشش و سوالات در منوی سربرگ', labelEn: 'Header menu — coverage & FAQs button', source: { kind: 'locale', path: 'header.coverageAndFaqs' } },
  { key: 'header.adminPanel', section: 'header', labelFa: 'دکمه پنل مدیریت', labelEn: 'Admin Panel button', source: { kind: 'locale', path: 'header.adminPanel' } },
  { key: 'header.welcomeTour', section: 'header', labelFa: 'دکمه راهنمای سایت', labelEn: 'Welcome Tour button', source: { kind: 'locale', path: 'header.welcomeTour' } },
  { key: 'header.reorderFromLast', section: 'header', labelFa: 'دکمه تکرار آخرین سفارش', labelEn: 'Reorder from Last button', source: { kind: 'locale', path: 'header.reorderFromLast' } },
  { key: 'header.reorderRestored', section: 'header', labelFa: 'پیام بارگذاری سفارش قبلی', labelEn: 'Reorder restored message', source: { kind: 'locale', path: 'header.reorderRestored' } },
  { key: 'header.liveTrackingPrefix', section: 'header', labelFa: 'پیشوند رهگیری زنده سفارش', labelEn: 'Live tracking prefix', source: { kind: 'locale', path: 'header.liveTrackingPrefix' } },
  { key: 'header.switchLanguageLabel', section: 'header', labelFa: 'برچسب دکمه تغییر زبان', labelEn: 'Language switch label', source: { kind: 'locale', path: 'header.switchLanguageLabel' } },
  { key: 'header.orderDrawerButton', section: 'header', labelFa: 'دکمه سبد سفارش', labelEn: 'Order drawer button', source: { kind: 'locale', path: 'header.orderDrawerButton' } },
  { key: 'header.myAccountPrefix', section: 'header', labelFa: 'پیشوند حساب من (پیش از نام کاربر)', labelEn: 'My Account prefix (before user name)', source: { kind: 'locale', path: 'header.myAccountPrefix' } },
  { key: 'header.signInOrJoin', section: 'header', labelFa: 'دکمه ورود / ثبت‌نام', labelEn: 'Sign In / Join button', source: { kind: 'locale', path: 'header.signInOrJoin' } },
  { key: 'header.logoMotion', section: 'header', labelFa: 'دکمه لوگوموشن', labelEn: 'Logo Motion button', source: { kind: 'locale', path: 'header.logoMotion' } },
  { key: 'header.standaloneHtml', section: 'header', labelFa: 'دکمه دانلود فایل HTML مستقل', labelEn: 'Standalone HTML button', source: { kind: 'locale', path: 'header.standaloneHtml' } },
  { key: 'header.livePricesConnected', section: 'header', labelFa: 'پیام اتصال قیمت روز ({count} = تعداد فروشگاه)', labelEn: 'Live prices message ({count} = store count)', source: { kind: 'locale', path: 'header.livePricesConnected' } },
  { key: 'header.themeToggleLabel', section: 'header', labelFa: 'برچسب دکمه تغییر تم', labelEn: 'Theme toggle label', source: { kind: 'locale', path: 'header.themeToggleLabel' } },
  { key: 'header.themeLight', section: 'header', labelFa: 'دکمه تم روشن', labelEn: 'Light theme button', source: { kind: 'locale', path: 'header.themeLight' } },
  { key: 'header.themeDark', section: 'header', labelFa: 'دکمه تم تیره', labelEn: 'Dark theme button', source: { kind: 'locale', path: 'header.themeDark' } },
  { key: 'breadcrumbs.services', section: 'header', labelFa: 'مسیر راهنما — خدمات', labelEn: 'Breadcrumb — services', source: { kind: 'locale', path: 'breadcrumbs.services' } },
  { key: 'breadcrumbs.supermarket', section: 'header', labelFa: 'مسیر راهنما — سوپرمارکت', labelEn: 'Breadcrumb — supermarket', source: { kind: 'locale', path: 'breadcrumbs.supermarket' } },
  { key: 'breadcrumbs.team', section: 'header', labelFa: 'مسیر راهنما — همراهان ما', labelEn: 'Breadcrumb — team', source: { kind: 'locale', path: 'breadcrumbs.team' } },
  { key: 'breadcrumbs.philosophy', section: 'header', labelFa: 'مسیر راهنما — مناطق پوشش و گزارش', labelEn: 'Breadcrumb — coverage & family update', source: { kind: 'locale', path: 'breadcrumbs.philosophy' } },

  // --------------------------------------------------------- coverage
  { key: 'coverage.searchPlaceholder', section: 'coverage', labelFa: 'متن راهنمای جستجوی محله', labelEn: 'Coverage search placeholder', source: L('جستجوی محله (مثلاً: زعفرانیه، نیاوران، سعادت‌آباد، ونک)...', 'Type a neighborhood (e.g., Zafaranieh, Niavaran, Vanak)...') },
  { key: 'coverage.activePrefix', section: 'coverage', labelFa: 'پیشوند پیام «تحت پوشش فعال» (پیش از نام محله)', labelEn: 'Active coverage prefix (before zone name)', source: L('تحت پوشش فعال: ', 'Active Coverage: ') },
  { key: 'coverage.expansionPrefix', section: 'coverage', labelFa: 'پیام فاز توسعه — بخش اول (پیش از نام محله)', labelEn: 'Expansion message — first part (before query)', source: L('محله «', '"') },
  { key: 'coverage.expansionSuffix', section: 'coverage', labelFa: 'پیام فاز توسعه — بخش پایانی (پس از نام محله)', labelEn: 'Expansion message — final part (after query)', source: L('» در فاز بعدی توسعه آسا در تهران قرار دارد.', '" is in our upcoming Tehran expansion phase.') },
  { key: 'coverage.waitlistCta', section: 'coverage', labelFa: 'دکمه ثبت در فهرست انتظار محله', labelEn: 'District waitlist button', source: L('ثبت در فهرست انتظار محله ←', 'Join District Waitlist →') },
  { key: 'coverage.outsidePrompt', section: 'coverage', labelFa: 'پرسش «خارج از مناطق ۱ تا ۶»', labelEn: 'Outside Districts 1–6 prompt', source: L('محله والدین شما خارج از مناطق ۱ تا ۶ است؟', 'Parents live outside Districts 1–6?') },
  { key: 'coverage.waitlistCtaLong', section: 'coverage', labelFa: 'دکمه ثبت در فهرست انتظار افتتاح محله', labelEn: 'Expansion waitlist button', source: L('ثبت در فهرست انتظار افتتاح محله ←', 'Join Expansion Waitlist →') },

  // ------------------------------------------------------ supermarket
  { key: 'supermarket.searchPlaceholder', section: 'supermarket', labelFa: 'متن راهنمای جستجوی سوپرمارکت', labelEn: 'Supermarket search placeholder', source: L('جستجوی قورمه‌سبزی، سنگک، میوه، پنیر...', 'Search meals, Sangak bread, fruit, saffron...') },
  { key: 'supermarket.bundlesTitle', section: 'supermarket', labelFa: 'عنوان پکیج‌های آماده ۱-کلیکی', labelEn: 'Bundles heading', source: L('پکیج‌های آماده ۱-کلیکی (تکمیل کل یخچال و غذای هفته در یک انتخاب)', '1-Click Ready Family Bundles (Stock Their Fridge in Seconds)') },
  { key: 'supermarket.bundlesNote', section: 'supermarket', labelFa: 'یادداشت بدون سود پنهان (کنار عنوان پکیج‌ها)', labelEn: 'Bundles zero-markup note', source: L('بدون حاشیه سود پنهان روی کالاها', '0% Hidden Markup on Groceries') },

  // --------------------------------------------------------- services
  // Fix Package Phase 2: services.searchPlaceholder left the manifest
  // with the old services section (see the step-1 note above); its
  // site_content row was deleted live with this phase.

  // ----------------------------------------------------- familyUpdate
  { key: 'familyUpdate.sampleFamily', section: 'familyUpdate', labelFa: 'نام خانواده نمونه در کارت گزارش', labelEn: 'Sample family name (report card)', source: L('خانواده نمونه (زعفرانیه)', 'Sample family (Zafaranieh)') },
  { key: 'familyUpdate.verified', section: 'familyUpdate', labelFa: 'برچسب «تاییدشده» در کارت گزارش', labelEn: 'Verified badge (report card)', source: L('تاییدشده', 'Verified') },
  { key: 'familyUpdate.visitTimeLabel', section: 'familyUpdate', labelFa: 'برچسب ساعت حضور در کارت گزارش', labelEn: 'Visit time label (report card)', source: L('ساعت حضور:', 'Visit Time:') },
  { key: 'familyUpdate.receiptLabel', section: 'familyUpdate', labelFa: 'برچسب فاکتور رسمی در کارت گزارش', labelEn: 'Store receipt label (report card)', source: L('فاکتور رسمی فروشگاه:', 'Store Receipt:') },
  { key: 'familyUpdate.receiptValue', section: 'familyUpdate', labelFa: 'مقدار فاکتور در کارت گزارش', labelEn: 'Store receipt value (report card)', source: L('پیوست شده (۱۰۰٪ منطبق)', 'Attached (100% Match)') },
  { key: 'familyUpdate.body', section: 'familyUpdate', labelFa: 'متن نمونه گزارش خانواده', labelEn: 'Sample family update body', multiline: true, source: L('تمامی اقلام میوه دست‌چین، لبنیات و بسته‌های کم‌نمک «آسا خوراک» در یخچال چیده شد و برگه نوبت کلینیک چشم‌پزشکی روز سه‌شنبه تحویل گردید.', 'All hand-picked produce, dairy, and dated low-sodium Asa Khoraak meals were arranged in the fridge, and Tuesday’s clinic appointment slip was confirmed.') },
  { key: 'familyUpdate.channels', section: 'familyUpdate', labelFa: 'متن کانال‌های ارسال گزارش', labelEn: 'Report delivery channels', source: L('ارسال از طریق پنل، واتساپ و ایمیل', 'Sent via Portal, WhatsApp & Email') },
  { key: 'familyUpdate.trackerCta', section: 'familyUpdate', labelFa: 'دکمه مشاهده رهگیری زنده', labelEn: 'Live tracker button', source: L('مشاهده رهگیری زنده ←', 'Open Live Tracker →') },
  { key: 'familyUpdate.proofEyebrow', section: 'familyUpdate', labelFa: 'برچسب بالای بخش اثبات شفافیت (تب فاکتور)', labelEn: 'Proof tab eyebrow', source: L('ممیزی فاکتور رسمی فروشگاه + پروتکل ضدعفونی و چیدمان یخچال', 'Side-by-Side Receipt & Refrigerator Organization Audit') },
  { key: 'familyUpdate.proofTitle', section: 'familyUpdate', labelFa: 'عنوان بخش اثبات شفافیت (تب فاکتور)', labelEn: 'Proof tab title', source: L('هر سفارش با تصویر فاکتور رسمی فروشگاه و عکس چیدمان در آشپزخانه والدین تحویل می‌شود', 'Inspect How Every Visit Is Documented with Store Receipts & Kitchen Placement') },
  { key: 'familyUpdate.proofBody', section: 'familyUpdate', labelFa: 'متن بخش اثبات شفافیت (تب فاکتور)', labelEn: 'Proof tab body', multiline: true, source: L('همراهان آسا پس از خرید از فروشگاه‌های معتبر منطقه ۱ تا ۶ تهران، میوه‌ها و لبنیات را شست‌وشو و ضدعفونی کرده، ظروف دارای برچسب تاریخ «آسا خوراک» را در طبقات یخچال می‌چینند و فاکتور رسمی را بدون ۱ ریال اختلاف برای شما ارسال می‌کنند.', 'Our stewards sanitize produce, organize dated Asa Khoraak meal trays inside your parent’s refrigerator, and upload the itemized store receipt with zero markup.') },

  // --------------------------------------------------------- packages
  { key: 'packages.tab1Eyebrow', section: 'packages', labelFa: 'تب ۱ — برچسب بالای عنوان', labelEn: 'Tab 1 — eyebrow', source: L('بسته‌های ماهانه آسا همراه', 'Monthly Asa Hamrah Packages') },
  { key: 'packages.tab1Title', section: 'packages', labelFa: 'تب ۱ — عنوان (اشتراک ماهانه)', labelEn: 'Tab 1 — title (subscriptions)', source: L('۱. بسته‌های ماهانه', '1. Monthly Packages') },
  { key: 'packages.tab2Eyebrow', section: 'packages', labelFa: 'تب ۲ — برچسب بالای عنوان', labelEn: 'Tab 2 — eyebrow', source: L('۰٪ سود پنهان روی کالا', '0% Hidden Markup') },
  { key: 'packages.tab2Title', section: 'packages', labelFa: 'تب ۲ — عنوان (ماشین‌حساب شفافیت)', labelEn: 'Tab 2 — title (calculator)', source: L('۲. ماشین‌حساب شفافیت مالی', '2. Zero-Markup Calculator') },
  { key: 'packages.tab3Eyebrow', section: 'packages', labelFa: 'تب ۳ — برچسب بالای عنوان', labelEn: 'Tab 3 — eyebrow', source: L('تولد · روز مادر · یلدا · نوروز', 'Birthdays · Yalda · Nowruz') },
  { key: 'packages.tab3Title', section: 'packages', labelFa: 'تب ۳ — عنوان (تقویم مناسبت‌ها)', labelEn: 'Tab 3 — title (occasions)', source: L('۳. تقویم مناسبت‌های والدین', '3. Family Occasions & Gifts') },
  { key: 'packages.tab4Eyebrow', section: 'packages', labelFa: 'تب ۴ — برچسب بالای عنوان', labelEn: 'Tab 4 — eyebrow', source: L('تطبیق فاکتور و چیدمان', 'Receipt & Fridge Audit') },
  { key: 'packages.tab4Title', section: 'packages', labelFa: 'تب ۴ — عنوان (گواهی تصویری و فاکتور)', labelEn: 'Tab 4 — title (proof)', source: L('۴. گواهی تصویری و فاکتور', '4. Transparency Lightbox') },

  // ------------------------------------------------------------- team
  { key: 'team.eyebrow', section: 'team', labelFa: 'برچسب بالای عنوان بخش همراهان', labelEn: 'Team section eyebrow', source: L('آشنایی با مدیران و همراهان ما (Meet Our Stewards) · ویدیوی معرفی اختصاصی', 'Meet Our Stewards · Tehran Leadership & Personal Video Introductions') },
  { key: 'team.titlePrefix', section: 'team', labelFa: 'عنوان همراهان — بخش اول', labelEn: 'Team title — first part', source: L('آشنایی با ', 'Meet Our ') },
  { key: 'team.titleHighlight', section: 'team', labelFa: 'عنوان همراهان — بخش برجسته (طلایی)', labelEn: 'Team title — highlight (gold)', source: L('همراهان و مدیران', 'Stewards') },
  { key: 'team.titleSuffix', section: 'team', labelFa: 'عنوان همراهان — بخش پایانی', labelEn: 'Team title — final part', source: L(' آسا', '') },
  { key: 'team.intro', section: 'team', labelFa: 'متن معرفی بخش همراهان', labelEn: 'Team section intro', multiline: true, source: L('هر یک از مدیران و سرپرستان بخش‌های «آسا همراه»، «آسا پزشک» و «آسا خوراک» در کارت اختصاصی زیر دارای بیوگرافی، سوابق اجرایی و پلیر ویدیویی معرفی شخصی (با پوستر استایلایزشده پیش‌فرض) هستند.', 'Explore our structured grid of Asa Tehran Stewards below. Each profile card features their name, role, brief biography, safeguarding credentials, and an embedded video player with a stylized poster placeholder.') },

  // -------------------------------------------------------------- faq
  ...ASA_FAQS.flatMap((_, i) => [
    { key: `faq.q${i + 1}.question`, section: 'faq', labelFa: `پرسش ${FA_DIGITS[i]} — متن پرسش`, labelEn: `FAQ ${i + 1} — question`, source: { kind: 'faqData', index: i, field: 'q' } },
    { key: `faq.q${i + 1}.answer`, section: 'faq', labelFa: `پرسش ${FA_DIGITS[i]} — متن پاسخ`, labelEn: `FAQ ${i + 1} — answer`, multiline: true, source: { kind: 'faqData', index: i, field: 'a' } },
  ]),

  // ----------------------------------------------------- testimonials
  ...CLIENT_TESTIMONIALS.flatMap((_, i) => [
    { key: `testimonials.t${i + 1}.quote`, section: 'testimonials', labelFa: `تجربه ${FA_DIGITS[i]} — متن نقل‌قول`, labelEn: `Testimonial ${i + 1} — quote`, multiline: true, source: { kind: 'testimonialData', index: i, field: 'quote' } },
    { key: `testimonials.t${i + 1}.author`, section: 'testimonials', labelFa: `تجربه ${FA_DIGITS[i]} — نام گوینده`, labelEn: `Testimonial ${i + 1} — author`, source: { kind: 'testimonialData', index: i, field: 'author' } },
    { key: `testimonials.t${i + 1}.role`, section: 'testimonials', labelFa: `تجربه ${FA_DIGITS[i]} — نقش گوینده`, labelEn: `Testimonial ${i + 1} — author role`, source: { kind: 'testimonialData', index: i, field: 'role' } },
  ]),
];

// ---- resolve + verify ------------------------------------------------
const failures = [];
const resolveManifest = (manifest) =>
  manifest.map((entry) => {
  let fa;
  let en;
  const s = entry.source;
  if (s.kind === 'locale') {
    fa = localeValue(faJson, s.path);
    en = localeValue(enJson, s.path);
  } else if (s.kind === 'siteConfig') {
    fa = siteConfig[`${s.field}Fa`];
    en = siteConfig[`${s.field}En`];
    if (typeof fa !== 'string' || typeof en !== 'string') {
      failures.push(`${entry.key}: siteConfig field ${s.field}Fa/En not found`);
    }
  } else if (s.kind === 'faqData') {
    const item = ASA_FAQS[s.index];
    fa = item[`${s.field}Fa`];
    en = item[`${s.field}En`];
    if (typeof fa !== 'string' || typeof en !== 'string') {
      failures.push(`${entry.key}: ASA_FAQS[${s.index}] field ${s.field}Fa/En not found`);
    } else {
      if (!srcBlob.includes(fa)) failures.push(`${entry.key}: fa value not found verbatim in src`);
      if (!srcBlob.includes(en)) failures.push(`${entry.key}: en value not found verbatim in src`);
    }
  } else if (s.kind === 'testimonialData') {
    const item = CLIENT_TESTIMONIALS[s.index];
    fa = item[`${s.field}Fa`];
    en = item[s.field];
    if (typeof fa !== 'string' || typeof en !== 'string') {
      failures.push(`${entry.key}: CLIENT_TESTIMONIALS[${s.index}] field ${s.field}(Fa) not found`);
    } else {
      if (!srcBlob.includes(fa)) failures.push(`${entry.key}: fa value not found verbatim in src`);
      if (!srcBlob.includes(en)) failures.push(`${entry.key}: en value not found verbatim in src`);
    }
  } else {
    fa = s.fa;
    en = s.en;
    if (!srcBlob.includes(fa)) failures.push(`${entry.key}: fa literal not found verbatim in src`);
    if (!srcBlob.includes(en)) failures.push(`${entry.key}: en literal not found verbatim in src`);
  }
    return { ...entry, fa, en };
  });

const rows = resolveManifest(MANIFEST);
const rowsStep2 = resolveManifest(MANIFEST_STEP2);

if (failures.length) {
  console.error('Seed generator self-check FAILED:');
  failures.forEach((f) => console.error('  - ' + f));
  process.exit(1);
}

// ---- emit SQL ----------------------------------------------------------
const sqlStr = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const buildValuesSql = (list) =>
  list
    .map(
      (r) =>
        `  (${sqlStr(r.key)}, ${sqlStr(r.section)}, ${sqlStr(r.labelFa)}, ${sqlStr(r.labelEn)}, ${sqlStr(r.fa)}, ${sqlStr(r.en)}, ${r.multiline ? 'true' : 'false'})`
    )
    .join(',\n');
const valuesSql = buildValuesSql(rows);

const sql = `-- =====================================================================
-- ASA — CMS step 1 seed: public.site_content (homepage scope)
-- GENERATED by scripts/generate-content-seed.mjs — do not hand-edit;
-- change the manifest (or the locale files / INITIAL_SITE_CONFIG) and
-- re-run the generator instead.
--
-- STATUS: NOT RUN. Run AFTER ASA-cms-step1-schema.sql, into
-- ASA-Website-EU via the Management API / SQL Editor.
-- Idempotent: ON CONFLICT (key) DO NOTHING — re-running never
-- overwrites an admin's later edits.
-- Values are the site's CURRENT rendered copy (locale files,
-- INITIAL_SITE_CONFIG and component ternaries), so seeding changes
-- nothing visible; it only makes the text editable in Admin → Content.
-- Rows: ${rows.length}
-- =====================================================================

insert into public.site_content (key, section, label_fa, label_en, value_fa, value_en, multiline)
values
${valuesSql}
on conflict (key) do nothing;
`;

writeFileSync(outPath, sql, 'utf8');
console.log(`Wrote ${rows.length} rows to ${outPath}`);

// ---- emit SQL (step 2: ONLY the new rows) ------------------------------
const sqlStep2 = `-- =====================================================================
-- ASA — CMS step 2 seed: public.site_content (step-2 scope)
-- GENERATED by scripts/generate-content-seed.mjs — do not hand-edit;
-- change the step-2 manifest (or the locale files / catalogData.ts)
-- and re-run the generator instead.
--
-- STATUS: NOT RUN. Run AFTER ASA-cms-step1-schema.sql and the step-1
-- seed (ASA-cms-step1-seed.sql), into ASA-Website-EU via the
-- Management API / SQL Editor.
-- Idempotent: ON CONFLICT (key) DO NOTHING — re-running never
-- overwrites an admin's later edits.
-- Contains ONLY the rows added in CMS step 2 (FAQ + testimonial text,
-- coverage checker, search placeholders, sample family update + suite
-- tab headings, team headings, intro overlay, header/breadcrumb
-- labels). Values are the site's CURRENT rendered copy, so seeding
-- changes nothing visible; it only makes the text editable in
-- Admin → Content.
-- Rows: ${rowsStep2.length}
-- =====================================================================

insert into public.site_content (key, section, label_fa, label_en, value_fa, value_en, multiline)
values
${buildValuesSql(rowsStep2)}
on conflict (key) do nothing;
`;

writeFileSync(outPathStep2, sqlStep2, 'utf8');
console.log(`Wrote ${rowsStep2.length} rows to ${outPathStep2}`);

// ---- MANIFEST step 3 (Fix Package Phase 2: the six services) ----------
// The six display services' content lives in src/data/sixServices.ts as
// plain literals (SIX_SECTION_CONTENT + SIX_SERVICES_CONTENT); parse it
// the same way as catalogData.ts above so the seeded values are the
// rendered copy by construction. List fields (includes / excludes /
// capabilities) are stored newline-joined — the public section splits
// on '\n'. Per-service control keys (six.<slug>.active / .sort) are
// 'raw' values, not copy: active=false hides a service, sort reorders.
const sixTs = readFileSync(
  join(repoRoot, 'src/data/sixServices.ts'),
  'utf8'
);
function parseSix(name, open, close) {
  const match = sixTs.match(
    new RegExp(`export const ${name}(?:: [^=]+)? = (\\${open}[\\s\\S]*?\\n\\${close});`)
  );
  if (!match) throw new Error(`${name} not found in src/data/sixServices.ts`);
  return new Function(`return (${match[1]});`)();
}
const SIX_SECTION = parseSix('SIX_SECTION_CONTENT', '{', '}');
const SIX_SERVICES = parseSix('SIX_SERVICES_CONTENT', '[', ']');

const sixSectionRow = (key, field, labelFa, labelEn, multiline = false) => ({
  key,
  section: 'sixServices',
  labelFa,
  labelEn,
  multiline,
  source: { kind: 'sixSection', field },
});
const sixSectionListRow = (key, field, labelFa, labelEn) => ({
  key,
  section: 'sixServices',
  labelFa,
  labelEn,
  multiline: true,
  source: { kind: 'sixSectionList', field },
});
const sixServiceRow = (svc, suffix, field, labelFa, labelEn, multiline = false) => ({
  key: `six.${svc.slug}.${suffix}`,
  section: 'sixServices',
  labelFa: `${svc.nameFa} — ${labelFa}`,
  labelEn: `${svc.nameEn} — ${labelEn}`,
  multiline,
  source: { kind: 'sixService', slug: svc.slug, field },
});
const sixServiceListRow = (svc, suffix, field, labelFa, labelEn) => ({
  key: `six.${svc.slug}.${suffix}`,
  section: 'sixServices',
  labelFa: `${svc.nameFa} — ${labelFa}`,
  labelEn: `${svc.nameEn} — ${labelEn}`,
  multiline: true,
  source: { kind: 'sixServiceList', slug: svc.slug, field },
});

const MANIFEST_STEP3 = [
  sixSectionRow('six.eyebrow', 'eyebrow', 'برچسب بالای عنوان شش خدمت', 'Six services — eyebrow'),
  sixSectionRow('six.title', 'title', 'عنوان بخش شش خدمت', 'Six services — title'),
  sixSectionRow('six.positioning', 'positioning', 'متن جایگاه اسا (معرفی بخش)', 'ASA positioning (section intro)', true),
  sixSectionRow('six.definition', 'definition', 'جمله تعریف اسا', 'ASA definition line'),
  sixSectionRow('six.capabilitiesTitle', 'capabilitiesTitle', 'عنوان فهرست توانمندی‌ها', 'Capabilities list — title'),
  sixSectionListRow('six.capabilities', 'capabilities', 'فهرست هشت‌گانه توانمندی‌ها (هر مورد یک خط)', 'Eight capabilities (one per line)'),
  sixSectionRow('six.selectHint', 'selectHint', 'راهنمای انتخاب خدمت', 'Service selector hint'),
  sixSectionRow('six.includesTitle', 'includesTitle', 'عنوان «شامل چه چیزهایی می‌شود»', '"What\'s included" heading'),
  sixSectionRow('six.excludesTitle', 'excludesTitle', 'عنوان «شامل چه چیزهایی نمی‌شود»', '"What\'s not included" heading'),
  sixSectionRow('six.priceBasisTitle', 'priceBasisTitle', 'عنوان «مبنای قیمت»', '"How it is priced" heading'),
  sixSectionRow('six.consultCta', 'consultCta', 'دکمه درخواست مشاوره (داخل هر خدمت)', 'Consultation button (inside each service)'),
  ...SIX_SERVICES.flatMap((svc, i) => [
    sixServiceRow(svc, 'name', 'name', 'نام خدمت', 'Service name'),
    sixServiceRow(svc, 'tagline', 'tagline', 'توضیح یک‌خطی (کارت انتخاب)', 'Tagline (selector card)'),
    sixServiceRow(svc, 'description', 'description', 'توضیح کامل (متن همکار)', 'Full description (colleague text)', true),
    sixServiceListRow(svc, 'includes', 'includes', 'شامل می‌شود (هر مورد یک خط)', 'Included (one item per line)'),
    sixServiceListRow(svc, 'excludes', 'excludes', 'شامل نمی‌شود (هر مورد یک خط)', 'Not included (one item per line)'),
    sixServiceRow(svc, 'priceBasis', 'priceBasis', 'مبنای قیمت', 'Price basis'),
    sixServiceRow(svc, 'note', 'note', 'یادداشت مرزی (فقط سلامت: مرز غیردرمانی)', 'Boundary note (Salamat only: non-medical note)', true),
    {
      key: `six.${svc.slug}.active`,
      section: 'sixServices',
      labelFa: `${svc.nameFa} — نمایش در سایت (true یا false)`,
      labelEn: `${svc.nameEn} — visible on the site (true or false)`,
      source: { kind: 'raw', fa: 'true', en: 'true' },
    },
    {
      key: `six.${svc.slug}.sort`,
      section: 'sixServices',
      labelFa: `${svc.nameFa} — ترتیب نمایش (عدد)`,
      labelEn: `${svc.nameEn} — display order (number)`,
      source: { kind: 'raw', fa: `${i + 1}`, en: `${i + 1}` },
    },
  ]),
];

const resolveStep3 = (manifest) =>
  manifest.map((entry) => {
    const s = entry.source;
    let fa;
    let en;
    const checkLines = (value, langLabel) => {
      for (const line of value.split('\n')) {
        if (line.trim() && !srcBlob.includes(line)) {
          failures.push(`${entry.key}: ${langLabel} line not found verbatim in src: ${line}`);
        }
      }
    };
    if (s.kind === 'sixSection' || s.kind === 'sixSectionList') {
      fa = SIX_SECTION[`${s.field}Fa`];
      en = SIX_SECTION[`${s.field}En`];
      if (s.kind === 'sixSectionList') {
        if (!Array.isArray(fa) || !Array.isArray(en)) {
          failures.push(`${entry.key}: SIX_SECTION_CONTENT.${s.field} is not a list`);
          fa = en = '';
        } else {
          fa = fa.join('\n');
          en = en.join('\n');
          checkLines(fa, 'fa');
          checkLines(en, 'en');
        }
      } else if (typeof fa !== 'string' || typeof en !== 'string') {
        failures.push(`${entry.key}: SIX_SECTION_CONTENT.${s.field}Fa/En not found`);
      } else {
        if (!srcBlob.includes(fa)) failures.push(`${entry.key}: fa value not found verbatim in src`);
        if (!srcBlob.includes(en)) failures.push(`${entry.key}: en value not found verbatim in src`);
      }
    } else if (s.kind === 'sixService' || s.kind === 'sixServiceList') {
      const svc = SIX_SERVICES.find((x) => x.slug === s.slug);
      fa = svc[`${s.field}Fa`];
      en = svc[`${s.field}En`];
      if (s.kind === 'sixServiceList') {
        if (!Array.isArray(fa) || !Array.isArray(en)) {
          failures.push(`${entry.key}: SIX_SERVICES_CONTENT.${s.slug}.${s.field} is not a list`);
          fa = en = '';
        } else {
          fa = fa.join('\n');
          en = en.join('\n');
          checkLines(fa, 'fa');
          checkLines(en, 'en');
        }
      } else if (typeof fa !== 'string' || typeof en !== 'string') {
        failures.push(`${entry.key}: SIX_SERVICES_CONTENT.${s.slug}.${s.field}Fa/En not found`);
      } else if (fa !== '') {
        if (!srcBlob.includes(fa)) failures.push(`${entry.key}: fa value not found verbatim in src`);
        if (!srcBlob.includes(en)) failures.push(`${entry.key}: en value not found verbatim in src`);
      }
    } else {
      // 'raw' control values (active / sort) — not copy, no src check.
      fa = s.fa;
      en = s.en;
    }
    return { ...entry, fa, en };
  });

const rowsStep3 = resolveStep3(MANIFEST_STEP3);
if (failures.length) {
  console.error('Seed generator self-check FAILED (step 3):');
  failures.forEach((f) => console.error('  - ' + f));
  process.exit(1);
}

// ---- emit SQL (step 3: ONLY the new rows) ------------------------------
const outPathStep3 = resolve(scriptDir, '..', '..', 'ASA-cms-step3-seed.sql');
const sqlStep3 = `-- =====================================================================
-- ASA — CMS step 3 seed: public.site_content (Fix Package Phase 2)
-- GENERATED by scripts/generate-content-seed.mjs — do not hand-edit;
-- change src/data/sixServices.ts (or the step-3 manifest) and re-run
-- the generator instead.
--
-- STATUS: see the PR — run into ASA-Website-EU via the Management API.
-- Idempotent: ON CONFLICT (key) DO NOTHING — re-running never
-- overwrites an admin's later edits.
-- Contains ONLY the rows added in Fix Package Phase 2: the six
-- display services (section "sixServices", keys six.*) — names,
-- taglines, the colleague's descriptions, includes/excludes, price
-- basis, the Salamat non-medical note, ASA positioning/definition,
-- the eight capabilities, plus per-service visibility (active) and
-- order (sort) controls. Values are the site's rendered copy, so
-- seeding changes nothing visible; it makes the six services
-- editable in Admin → Content.
-- Rows: ${rowsStep3.length}
-- =====================================================================

insert into public.site_content (key, section, label_fa, label_en, value_fa, value_en, multiline)
values
${buildValuesSql(rowsStep3)}
on conflict (key) do nothing;
`;

writeFileSync(outPathStep3, sqlStep3, 'utf8');
console.log(`Wrote ${rowsStep3.length} rows to ${outPathStep3}`);

// ---- MANIFEST step 4 (Fix Package Phase 3: the staircase) ------------
// The Phase 3 sections' copy lives in src/data/staircaseContent.ts as
// plain literals (WHY/STEPS/FORWHOM/PROOF/CONTACT_SECTION_CONTENT);
// parse it the same way as sixServices.ts above so the seeded values
// are the rendered copy by construction. List fields are stored
// newline-joined — the public sections split on '\n'.
const stairTs = readFileSync(
  join(repoRoot, 'src/data/staircaseContent.ts'),
  'utf8'
);
function parseStair(name) {
  const match = stairTs.match(
    new RegExp(`export const ${name}(?:: [^=]+)? = (\\{[\\s\\S]*?\\n\\});`)
  );
  if (!match) throw new Error(`${name} not found in src/data/staircaseContent.ts`);
  return new Function(`return (${match[1]});`)();
}
const WHY_C = parseStair('WHY_SECTION_CONTENT');
const STEPS_C = parseStair('STEPS_SECTION_CONTENT');
const FORWHOM_C = parseStair('FORWHOM_SECTION_CONTENT');
const PROOF_C = parseStair('PROOF_SECTION_CONTENT');
const CONTACT_C = parseStair('CONTACT_SECTION_CONTENT');

const stairRow = (key, section, labelFa, labelEn, obj, field, multiline = false) => ({
  key,
  section,
  labelFa,
  labelEn,
  multiline,
  source: { kind: 'stair', obj, field },
});
const stairListRow = (key, section, labelFa, labelEn, obj, field) => ({
  key,
  section,
  labelFa,
  labelEn,
  multiline: true,
  source: { kind: 'stairList', obj, field },
});
const STAIR_OBJS = { WHY_C, STEPS_C, FORWHOM_C, PROOF_C, CONTACT_C };

const MANIFEST_STEP4 = [
  stairRow('why.eyebrow', 'whyAsa', 'چرا اسا؟ — برچسب بالای عنوان', 'Why ASA — eyebrow', 'WHY_C', 'eyebrow'),
  stairRow('why.title', 'whyAsa', 'چرا اسا؟ — عنوان بخش', 'Why ASA — title', 'WHY_C', 'title'),
  stairRow('why.belief', 'whyAsa', 'چرا اسا؟ — متن باور برند (همکار)', 'Why ASA — brand belief (colleague text)', 'WHY_C', 'belief', true),
  stairRow('why.advantagesTitle', 'whyAsa', 'عنوان فهرست مزیت‌ها', 'Advantages list — title', 'WHY_C', 'advantagesTitle'),
  stairListRow('why.advantages', 'whyAsa', 'مزیت‌های اسا (هر مورد یک خط)', 'ASA advantages (one per line)', 'WHY_C', 'advantages'),
  stairListRow('why.advantageDescs', 'whyAsa', 'توضیح هر مزیت (هر مورد یک خط)', 'Advantage descriptions (one per line)', 'WHY_C', 'advantageDescs'),
  stairRow('steps.eyebrow', 'howItWorks', 'نحوه دریافت خدمات — برچسب', 'How it works — eyebrow', 'STEPS_C', 'eyebrow'),
  stairRow('steps.title', 'howItWorks', 'نحوه دریافت خدمات — عنوان بخش', 'How it works — title', 'STEPS_C', 'title'),
  stairRow('steps.subtitle', 'howItWorks', 'نحوه دریافت خدمات — زیرعنوان', 'How it works — subtitle', 'STEPS_C', 'subtitle'),
  stairListRow('steps.stepTitles', 'howItWorks', 'عنوان چهار قدم (هر مورد یک خط)', 'Four step titles (one per line)', 'STEPS_C', 'stepTitles'),
  stairListRow('steps.stepDescs', 'howItWorks', 'توضیح چهار قدم (هر مورد یک خط)', 'Four step descriptions (one per line)', 'STEPS_C', 'stepDescs'),
  stairRow('steps.cta', 'howItWorks', 'دکمه ثبت درخواست (پایان چهار قدم)', 'Submit request button (end of steps)', 'STEPS_C', 'cta'),
  stairRow('forwhom.eyebrow', 'forWhom', 'برای چه کسانی؟ — برچسب', 'Who is ASA for — eyebrow', 'FORWHOM_C', 'eyebrow'),
  stairRow('forwhom.title', 'forWhom', 'برای چه کسانی؟ — عنوان بخش', 'Who is ASA for — title', 'FORWHOM_C', 'title'),
  stairRow('forwhom.intro', 'forWhom', 'برای چه کسانی؟ — متن معرفی', 'Who is ASA for — intro', 'FORWHOM_C', 'intro', true),
  stairListRow('forwhom.cardTitles', 'forWhom', 'کارت‌های موقعیت (هر مورد یک خط)', 'Situation cards (one per line)', 'FORWHOM_C', 'cardTitles'),
  stairListRow('forwhom.cardDescs', 'forWhom', 'توضیح کارت‌های موقعیت (هر مورد یک خط)', 'Situation card descriptions (one per line)', 'FORWHOM_C', 'cardDescs'),
  stairRow('proof.eyebrow', 'proof', 'نمونه گزارش — برچسب', 'Proof sample — eyebrow', 'PROOF_C', 'eyebrow'),
  stairRow('proof.title', 'proof', 'نمونه گزارش — عنوان بخش', 'Proof sample — title', 'PROOF_C', 'title'),
  stairRow('proof.intro', 'proof', 'نمونه گزارش — متن معرفی', 'Proof sample — intro', 'PROOF_C', 'intro', true),
  stairRow('contact.title', 'contact', 'پایان صفحه — تیتر تماس و درخواست', 'Closing contact — title', 'CONTACT_C', 'title'),
  stairRow('contact.subtitle', 'contact', 'پایان صفحه — زیرعنوان', 'Closing contact — subtitle', 'CONTACT_C', 'subtitle', true),
  stairRow('contact.cta', 'contact', 'پایان صفحه — دکمه درخواست مشاوره', 'Closing contact — consultation button', 'CONTACT_C', 'cta'),
];

const resolveStep4 = (manifest) =>
  manifest.map((entry) => {
    const s = entry.source;
    const obj = STAIR_OBJS[s.obj];
    let fa;
    let en;
    if (s.kind === 'stairList') {
      fa = obj[`${s.field}Fa`];
      en = obj[`${s.field}En`];
      if (!Array.isArray(fa) || !Array.isArray(en)) {
        failures.push(`${entry.key}: ${s.obj}.${s.field} is not a list`);
        fa = en = '';
      } else {
        fa = fa.join('\n');
        en = en.join('\n');
        for (const line of fa.split('\n')) {
          if (line.trim() && !srcBlob.includes(line)) {
            failures.push(`${entry.key}: fa line not found verbatim in src: ${line}`);
          }
        }
        for (const line of en.split('\n')) {
          if (line.trim() && !srcBlob.includes(line)) {
            failures.push(`${entry.key}: en line not found verbatim in src: ${line}`);
          }
        }
      }
    } else {
      fa = obj[`${s.field}Fa`];
      en = obj[`${s.field}En`];
      if (typeof fa !== 'string' || typeof en !== 'string') {
        failures.push(`${entry.key}: ${s.obj}.${s.field}Fa/En not found`);
        fa = en = '';
      } else {
        if (!srcBlob.includes(fa)) failures.push(`${entry.key}: fa value not found verbatim in src`);
        if (!srcBlob.includes(en)) failures.push(`${entry.key}: en value not found verbatim in src`);
      }
    }
    return { ...entry, fa, en };
  });

const rowsStep4 = resolveStep4(MANIFEST_STEP4);
if (failures.length) {
  console.error('Seed generator self-check FAILED (step 4):');
  failures.forEach((f) => console.error('  - ' + f));
  process.exit(1);
}

// ---- emit SQL (step 4: ONLY the new rows) ------------------------------
const outPathStep4 = resolve(scriptDir, '..', '..', 'ASA-cms-step4-seed.sql');
const sqlStep4 = `-- =====================================================================
-- ASA — CMS step 4 seed: public.site_content (Fix Package Phase 3)
-- GENERATED by scripts/generate-content-seed.mjs — do not hand-edit;
-- change src/data/staircaseContent.ts (or the step-4 manifest) and
-- re-run the generator instead.
--
-- STATUS: see the PR — run into ASA-Website-EU via the Management API.
-- Idempotent: ON CONFLICT (key) DO NOTHING — re-running never
-- overwrites an admin's later edits.
-- Contains ONLY the rows added in Fix Package Phase 3: the staircase
-- sections (whyAsa / howItWorks / forWhom / proof / contact) — why ASA
-- and the four advantages, the colleague's four steps, the for-whom
-- situation cards, the proof-sample header, and the closing contact
-- section. Values are the site's rendered copy, so seeding changes
-- nothing visible; it makes the new sections editable in Admin →
-- Content.
-- Rows: ${rowsStep4.length}
-- =====================================================================

insert into public.site_content (key, section, label_fa, label_en, value_fa, value_en, multiline)
values
${buildValuesSql(rowsStep4)}
on conflict (key) do nothing;
`;

writeFileSync(outPathStep4, sqlStep4, 'utf8');
console.log(`Wrote ${rowsStep4.length} rows to ${outPathStep4}`);

// ---- step 5: Fix Package Phase 4 — consultation request form ---------
// Parse src/data/requestFormContent.ts the same way as the staircase
// content above so the seeded values are the rendered copy by
// construction.
const requestTs = readFileSync(
  join(repoRoot, 'src/data/requestFormContent.ts'),
  'utf8'
);
function parseRequest() {
  const match = requestTs.match(
    /export const REQUEST_FORM_CONTENT(?:: [^=]+)? = (\{[\s\S]*?\n\});/
  );
  if (!match) throw new Error('REQUEST_FORM_CONTENT not found in src/data/requestFormContent.ts');
  return new Function(`return (${match[1]});`)();
}
const REQUEST_C = parseRequest();
const REQ_OBJS = { REQUEST_C };

const requestRow = (key, section, labelFa, labelEn, field, multiline = false) => ({
  key,
  section,
  labelFa,
  labelEn,
  multiline,
  source: { kind: 'stair', obj: 'REQUEST_C', field },
});
const requestListRow = (key, section, labelFa, labelEn, field) => ({
  key,
  section,
  labelFa,
  labelEn,
  multiline: true,
  source: { kind: 'stairList', obj: 'REQUEST_C', field },
});

const MANIFEST_STEP5 = [
  requestRow('request.title', 'requestForm', 'فرم درخواست — عنوان صفحه', 'Request form — page title', 'title'),
  requestRow('request.subtitle', 'requestForm', 'فرم درخواست — زیرعنوان صفحه', 'Request form — page subtitle', 'subtitle', true),
  requestRow('request.groupRequester', 'requestForm', 'گروه ۱ — اطلاعات درخواست‌دهنده', 'Group 1 — requester details', 'groupRequester'),
  requestRow('request.groupLovedOne', 'requestForm', 'گروه ۲ — اطلاعات عزیز شما', 'Group 2 — loved one details', 'groupLovedOne'),
  requestRow('request.groupServices', 'requestForm', 'گروه ۳ — انتخاب خدمات', 'Group 3 — service selection', 'groupServices'),
  requestRow('request.groupNotes', 'requestForm', 'گروه ۴ — توضیحات تکمیلی', 'Group 4 — additional details', 'groupNotes'),
  requestRow('request.fieldRequesterName', 'requestForm', 'فیلد — نام درخواست‌دهنده', 'Field — requester name', 'fieldRequesterName'),
  requestRow('request.fieldRequesterPhone', 'requestForm', 'فیلد — تماس و واتساپ درخواست‌دهنده', 'Field — requester phone / WhatsApp', 'fieldRequesterPhone'),
  requestRow('request.fieldRequesterCountry', 'requestForm', 'فیلد — کشور محل سکونت', 'Field — country of residence', 'fieldRequesterCountry'),
  requestRow('request.fieldRequesterRelation', 'requestForm', 'فیلد — نسبت با دریافت‌کننده خدمات', 'Field — relationship to the care recipient', 'fieldRequesterRelation'),
  requestRow('request.fieldLovedOneName', 'requestForm', 'فیلد — نام عزیز شما', 'Field — loved one name', 'fieldLovedOneName'),
  requestRow('request.fieldLovedOneAge', 'requestForm', 'فیلد — سن عزیز شما', 'Field — loved one age', 'fieldLovedOneAge'),
  requestRow('request.fieldLovedOneCity', 'requestForm', 'فیلد — شهر محل سکونت عزیز', 'Field — loved one city', 'fieldLovedOneCity'),
  requestRow('request.fieldLovedOneDistrict', 'requestForm', 'فیلد — منطقه تهران عزیز', 'Field — loved one Tehran district', 'fieldLovedOneDistrict'),
  requestRow('request.fieldLovedOnePhone', 'requestForm', 'فیلد — شماره تماس عزیز (اختیاری)', 'Field — loved one phone (optional)', 'fieldLovedOnePhone'),
  requestRow('request.fieldNotesHelp', 'requestForm', 'فیلد — چه کمکی لازم است', 'Field — what help is needed', 'fieldNotesHelp', true),
  requestRow('request.fieldNotesTime', 'requestForm', 'فیلد — زمان/روز مدنظر', 'Field — preferred day/time', 'fieldNotesTime'),
  requestRow('request.fieldNotesSpecial', 'requestForm', 'فیلد — درخواست‌های خاص خانواده', 'Field — special family requests', 'fieldNotesSpecial', true),
  requestListRow('request.relationOptions', 'requestForm', 'گزینه‌های نسبت (هر مورد یک خط)', 'Relationship options (one per line)', 'relationOptions'),
  requestRow('request.submit', 'requestForm', 'دکمه — ارسال درخواست به اسا', 'Submit button — Send Request to ASA', 'submit'),
  requestRow('request.successTitle', 'requestForm', 'صفحه تأیید — تیتر', 'Confirmation page — title', 'successTitle'),
  requestRow('request.successText', 'requestForm', 'صفحه تأیید — متن بعد از ثبت', 'Confirmation page — after-submit text', 'successText', true),
  requestRow('request.referenceLabel', 'requestForm', 'صفحه تأیید — برچسب کد پیگیری', 'Confirmation page — reference label', 'referenceLabel'),
  requestRow('request.backHome', 'requestForm', 'دکمه — بازگشت به صفحه اصلی', 'Button — Back to homepage', 'backHome'),
  requestRow('request.signInNotice', 'requestForm', 'اعلان ورود برای مهمان', 'Sign-in notice for guests', 'signInNotice', true),
];

const resolveStep5 = (manifest) =>
  manifest.map((entry) => {
    const s = entry.source;
    const obj = REQ_OBJS[s.obj];
    let fa;
    let en;
    if (s.kind === 'stairList') {
      fa = obj[`${s.field}Fa`];
      en = obj[`${s.field}En`];
      if (!Array.isArray(fa) || !Array.isArray(en)) {
        failures.push(`${entry.key}: REQUEST_C.${s.field} is not a list`);
        fa = en = '';
      } else {
        fa = fa.join('\n');
        en = en.join('\n');
        for (const line of fa.split('\n')) {
          if (line.trim() && !srcBlob.includes(line)) {
            failures.push(`${entry.key}: fa line not found verbatim in src: ${line}`);
          }
        }
        for (const line of en.split('\n')) {
          if (line.trim() && !srcBlob.includes(line)) {
            failures.push(`${entry.key}: en line not found verbatim in src: ${line}`);
          }
        }
      }
    } else {
      fa = obj[`${s.field}Fa`];
      en = obj[`${s.field}En`];
      if (typeof fa !== 'string' || typeof en !== 'string') {
        failures.push(`${entry.key}: REQUEST_C.${s.field}Fa/En not found`);
        fa = en = '';
      } else {
        if (!srcBlob.includes(fa)) failures.push(`${entry.key}: fa value not found verbatim in src`);
        if (!srcBlob.includes(en)) failures.push(`${entry.key}: en value not found verbatim in src`);
      }
    }
    return { ...entry, fa, en };
  });

const rowsStep5 = resolveStep5(MANIFEST_STEP5);
if (failures.length) {
  console.error('Seed generator self-check FAILED (step 5):');
  failures.forEach((f) => console.error('  - ' + f));
  process.exit(1);
}

// ---- emit SQL (step 5: ONLY the new rows) ------------------------------
const outPathStep5 = resolve(scriptDir, '..', '..', 'ASA-cms-step5-seed.sql');
const sqlStep5 = `-- =====================================================================
-- ASA — CMS step 5 seed: public.site_content (Fix Package Phase 4)
-- GENERATED by scripts/generate-content-seed.mjs — do not hand-edit;
-- change src/data/requestFormContent.ts (or the step-5 manifest) and
-- re-run the generator instead.
--
-- STATUS: see the PR — run into ASA-Website-EU via the Management API.
-- Idempotent: ON CONFLICT (key) DO NOTHING — re-running never
-- overwrites an admin's later edits.
-- Contains ONLY the rows added in Fix Package Phase 4: the
-- consultation request form copy (section «فرم درخواست») — title,
-- subtitle, the four field groups, all field labels, the relation
-- options, the submit button, and the confirmation-page copy.
-- Values are the site's rendered copy, so seeding changes nothing
-- visible; it makes the form editable in Admin → Content.
-- Rows: ${rowsStep5.length}
-- =====================================================================

insert into public.site_content (key, section, label_fa, label_en, value_fa, value_en, multiline)
values
${buildValuesSql(rowsStep5)}
on conflict (key) do nothing;
`;

writeFileSync(outPathStep5, sqlStep5, 'utf8');
console.log(`Wrote ${rowsStep5.length} rows to ${outPathStep5}`);
