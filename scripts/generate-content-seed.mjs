#!/usr/bin/env node
/**
 * ASA — CMS step 1 seed generator.
 *
 * Emits ~/workspace/ASA-cms-step1-seed.sql with idempotent inserts
 * (ON CONFLICT (key) DO NOTHING) into public.site_content, covering
 * the homepage-visible copy wired in branch phase2/cms-step1.
 *
 * Where does each value come from? The site renders homepage copy
 * from three places today, and the seed must match the RENDERED text
 * byte-for-byte (otherwise seeding would change visible copy):
 *   - locale:     src/i18n/locales/fa.json + en.json (hero metrics,
 *                 brand name/motto) — read live from the JSON files.
 *   - siteConfig: INITIAL_SITE_CONFIG in src/App.tsx (hero headline,
 *                 subtitle, coverage note) — parsed out of App.tsx.
 *   - literal:    fa/en ternaries hard-coded in components (section
 *                 headings, CTAs, steps). Transcribed in MANIFEST
 *                 below and VERIFIED: the script fails if a literal
 *                 is not found verbatim in the src tree.
 *
 * Usage:  node scripts/generate-content-seed.mjs
 * Output: ../../ASA-cms-step1-seed.sql (i.e. ~/workspace/), printed
 *         row count on stdout. Run AFTER ASA-cms-step1-schema.sql.
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '..');
const outPath = resolve(scriptDir, '..', '..', 'ASA-cms-step1-seed.sql');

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
  { key: 'hero.primaryCta', section: 'hero', labelFa: 'دکمه اصلی (خدمات)', labelEn: 'Primary button (services)', source: L('انتخاب سریع خدمات', 'Choose Services') },
  { key: 'hero.secondaryCta', section: 'hero', labelFa: 'دکمه دوم (سوپرمارکت)', labelEn: 'Secondary button (supermarket)', source: L('سوپرمارکت و آسا خوراک', 'Shop Supermarket') },
  { key: 'hero.reorderCta', section: 'hero', labelFa: 'دکمه تکرار آخرین سفارش', labelEn: 'Reorder button', source: L('تکرار آخرین سفارش', 'Reorder from Last') },
  { key: 'hero.checkoutCta', section: 'hero', labelFa: 'دکمه پرداخت در باکس سفارش فوری', labelEn: 'Checkout button (express box)', source: L('تکمیل و پرداخت ←', 'Checkout Now →') },
  { key: 'hero.expressEyebrow', section: 'hero', labelFa: 'برچسب باکس سفارش فوری', labelEn: 'Express box eyebrow', source: L('آسایش · سهولت · آرامش', 'Express Order Summary') },
  { key: 'hero.expressTitle', section: 'hero', labelFa: 'عنوان باکس سفارش فوری', labelEn: 'Express box title', source: L('ثبت فوری سفارش در کمتر از ۱ دقیقه', 'Wrap Up & Dispatch in 60 Seconds') },
  { key: 'hero.expressBadge', section: 'hero', labelFa: 'نشان ۰٪ سود کالا', labelEn: 'Zero-markup badge (express box)', source: L('۰٪ سود پنهان کالا', '0% Item Markup') },
  { key: 'hero.step1Title', section: 'hero', labelFa: 'گام ۱ — عنوان', labelEn: 'Step 1 — title', source: L('۱. سهولت', '1. Ease') },
  { key: 'hero.step1Sub', section: 'hero', labelFa: 'گام ۱ — توضیح', labelEn: 'Step 1 — caption', source: L('کلیکی یا صوتی', 'Click or Voice') },
  { key: 'hero.step2Title', section: 'hero', labelFa: 'گام ۲ — عنوان', labelEn: 'Step 2 — title', source: L('۲. آسایش', '2. Comfort') },
  { key: 'hero.step2Sub', section: 'hero', labelFa: 'گام ۲ — توضیح', labelEn: 'Step 2 — caption', source: L('با فاکتور رسمی', 'Store Receipt') },
  { key: 'hero.step3Title', section: 'hero', labelFa: 'گام ۳ — عنوان', labelEn: 'Step 3 — title', source: L('۳. آرامش', '3. Peace') },
  { key: 'hero.step3Sub', section: 'hero', labelFa: 'گام ۳ — توضیح', labelEn: 'Step 3 — caption', source: L('گزارش خانواده', 'Family Report') },
  { key: 'hero.metricPillarsTitle', section: 'hero', labelFa: 'کارت شاخص ۱ — عنوان (ستون‌ها)', labelEn: 'Metric card 1 — title (pillars)', source: { kind: 'locale', path: 'hero.metricPillarsTitle' } },
  { key: 'hero.metricPillarsSub', section: 'hero', labelFa: 'کارت شاخص ۱ — توضیح', labelEn: 'Metric card 1 — caption', source: { kind: 'locale', path: 'hero.metricPillarsSub' } },
  { key: 'hero.metricReceiptTitle', section: 'hero', labelFa: 'کارت شاخص ۲ — عنوان (فاکتور)', labelEn: 'Metric card 2 — title (receipt)', source: { kind: 'locale', path: 'hero.metricReceiptTitle' } },
  { key: 'hero.metricReceiptSub', section: 'hero', labelFa: 'کارت شاخص ۲ — توضیح', labelEn: 'Metric card 2 — caption', source: { kind: 'locale', path: 'hero.metricReceiptSub' } },
  { key: 'hero.metricGatewaysTitle', section: 'hero', labelFa: 'کارت شاخص ۳ — عنوان (درگاه‌ها)', labelEn: 'Metric card 3 — title (gateways)', source: { kind: 'locale', path: 'hero.metricGatewaysTitle' } },
  { key: 'hero.metricGatewaysSub', section: 'hero', labelFa: 'کارت شاخص ۳ — توضیح', labelEn: 'Metric card 3 — caption', source: { kind: 'locale', path: 'hero.metricGatewaysSub' } },
  { key: 'hero.metricReportTitle', section: 'hero', labelFa: 'کارت شاخص ۴ — عنوان (گزارش)', labelEn: 'Metric card 4 — title (family update)', source: { kind: 'locale', path: 'hero.metricReportTitle' } },
  { key: 'hero.metricReportSub', section: 'hero', labelFa: 'کارت شاخص ۴ — توضیح', labelEn: 'Metric card 4 — caption', source: { kind: 'locale', path: 'hero.metricReportSub' } },

  // ------------------------------------------------------- services
  { key: 'services.eyebrow', section: 'services', labelFa: 'برچسب بالای عنوان خدمات', labelEn: 'Services section eyebrow', source: L('انتخاب آسان در ۳ ستون اصلی', '3 Simple Pillars · Choose & Go') },
  { key: 'services.title', section: 'services', labelFa: 'عنوان خدمات — بخش اول', labelEn: 'Services title — first part', source: L('خدمات', 'Asa') },
  { key: 'services.titleHighlight', section: 'services', labelFa: 'عنوان خدمات — بخش برجسته (طلایی)', labelEn: 'Services title — highlight (gold)', source: L('آسا', 'Tehran') },
  { key: 'services.titleSuffix', section: 'services', labelFa: 'عنوان خدمات — بخش پایانی', labelEn: 'Services title — final part', source: L(' در تهران', ' Services') },

  // ---------------------------------------------------- supermarket
  { key: 'supermarket.eyebrow', section: 'supermarket', labelFa: 'برچسب بالای عنوان سوپرمارکت', labelEn: 'Supermarket section eyebrow', source: L('آسا خوراک و سوپرمارکت خانواده · قیمت خالص فاکتور فروشگاه', 'Asa Khoraak & Family Supermarket · Exact Store Receipt Pricing') },
  { key: 'supermarket.title', section: 'supermarket', labelFa: 'عنوان سوپرمارکت — بخش اول', labelEn: 'Supermarket title — first part', source: L('سوپرمارکت خانواده و', 'Asa Khoraak &') },
  { key: 'supermarket.titleHighlight', section: 'supermarket', labelFa: 'عنوان سوپرمارکت — بخش برجسته (طلایی)', labelEn: 'Supermarket title — highlight (gold)', source: L('آسا خوراک', 'Family Market') },

  // ------------------------------------------------------- packages
  { key: 'packages.eyebrow', section: 'packages', labelFa: 'برچسب بالای عنوان بسته‌ها', labelEn: 'Packages section eyebrow', source: L('ابزارهای هوشمند برنامه‌ریزی و شفافیت مالی آسا (آسایش · سهولت · آرامش)', 'ASA Smart Family Planning & Financial Transparency Suite') },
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
  { key: 'testimonials.title', section: 'testimonials', labelFa: 'عنوان بخش تجربه خانواده‌ها', labelEn: 'Testimonials section title', source: L('تجربه خانواده‌ها با آسا (آسایش · سهولت · آرامش)', 'What Families Say About ASA') },

  // ------------------------------------------------------------ faq
  { key: 'faq.title', section: 'faq', labelFa: 'عنوان بخش پرسش‌های متداول', labelEn: 'FAQ section title', source: L('پرسش‌های متداول', 'Frequently Asked Questions') },
];

// ---- resolve + verify ------------------------------------------------
const failures = [];
const rows = MANIFEST.map((entry) => {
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
  } else {
    fa = s.fa;
    en = s.en;
    if (!srcBlob.includes(fa)) failures.push(`${entry.key}: fa literal not found verbatim in src`);
    if (!srcBlob.includes(en)) failures.push(`${entry.key}: en literal not found verbatim in src`);
  }
  return { ...entry, fa, en };
});

if (failures.length) {
  console.error('Seed generator self-check FAILED:');
  failures.forEach((f) => console.error('  - ' + f));
  process.exit(1);
}

// ---- emit SQL ----------------------------------------------------------
const sqlStr = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const valuesSql = rows
  .map(
    (r) =>
      `  (${sqlStr(r.key)}, ${sqlStr(r.section)}, ${sqlStr(r.labelFa)}, ${sqlStr(r.labelEn)}, ${sqlStr(r.fa)}, ${sqlStr(r.en)}, ${r.multiline ? 'true' : 'false'})`
  )
  .join(',\n');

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
