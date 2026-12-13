/**
 * ASA — Phase B (Khoraak): live supermarket catalogue hook.
 *
 * Fetches public.products once (module-level cache shared by every
 * component, same pattern as useSiteContent) and merges each active
 * row over the built-in catalogue entry with the same slug. The
 * database owns: names (fa/en), category, unit, approximate price and
 * photo. The built-in catalogue keeps owning everything the products
 * table does not model: descriptions, dietary notes, provenance,
 * harvest notes and imagery (until a photo_url is set).
 *
 * Fallback discipline (identical to packages / site content): the
 * hook returns `products: null` while loading, on any fetch error,
 * and when the table has no active rows — every caller then renders
 * the built-in GROCERY_PRODUCTS exactly as before this phase.
 *
 * Identity: a merged product's `id` IS its slug ('prd-01', …). Cart
 * state is keyed by product id, the complementary-pairing map and the
 * pre-seeded basket all speak in slugs, and every cart item therefore
 * carries the product slug a later checkout phase needs to build
 * order_items. `slug` is also set explicitly on the product object.
 *
 * Prices: the built-in catalogue prices in a USD display base and
 * formatPrice converts at 1 USD ≈ 600,000 IRR (60,000 Toman). The
 * products table stores approximate Toman, so the merge divides by
 * the same 60,000 — an untouched seed row displays the exact price
 * the site shows today in every currency.
 */

import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import {
  BRAND_IMAGES,
  GROCERY_CAT_FA,
  GROCERY_PRODUCTS,
  GroceryCategory,
  GroceryProduct,
} from '../data/catalogData';

export interface DbProduct {
  id: string;
  slug: string | null;
  name_fa: string;
  name_en: string;
  category: string | null;
  unit: string | null;
  approx_price_toman: number | null;
  photo_url: string | null;
  active: boolean;
  sort: number | null;
}

/** Toman per 1 unit of the built-in USD display base (see formatPrice). */
export const TOMAN_PER_DISPLAY_BASE = 60000;

const VALID_CATEGORIES = new Set<string>([
  'Asa Khoraak Prepared Meals',
  'Fresh Tehran Orchard Produce',
  'Sangak Bakery & Traditional Dairy',
  'Persian Pantry & Healthy Oils',
  'Fresh Butcher & Daily Catch',
  'Home Comfort & Senior Care Essentials',
]);

type RealCategory = Exclude<GroceryCategory, 'All Provisions'>;

const FALLBACK_CATEGORY: RealCategory = 'Fresh Tehran Orchard Produce';

/**
 * Merge live DB rows over the built-in catalogue. Pure and exported
 * so the mapping stays testable and reusable (admin previews, Phase C
 * checkout) without a network call.
 */
export function mergeDbProducts(rows: DbProduct[]): GroceryProduct[] {
  const localById = new Map(GROCERY_PRODUCTS.map((p) => [p.id, p]));

  // Phase 7: one catalogue entry per slug, even if the table ever
  // gains a duplicated row.
  const seenSlugs = new Set<string>();
  const uniqueRows = rows.filter((row) => {
    const slug = (row.slug ?? '').trim() || row.id;
    if (seenSlugs.has(slug)) return false;
    seenSlugs.add(slug);
    return true;
  });

  return uniqueRows.map((row) => {
    const slug = (row.slug ?? '').trim() || row.id;
    const local = localById.get(slug);

    const category: RealCategory =
      row.category && VALID_CATEGORIES.has(row.category)
        ? (row.category as RealCategory)
        : local?.category ?? FALLBACK_CATEGORY;

    // Unit: the DB has a single unit string, the built-in catalogue a
    // bilingual pair. An untouched seed row stores the English unit,
    // so the local pair survives; a unit the admin actually changed
    // (matches neither local string) wins for both languages.
    let unitSize = local?.unitSize ?? '';
    let unitSizeFa = local?.unitSizeFa ?? '';
    if (row.unit) {
      if (!local) {
        unitSize = row.unit;
        unitSizeFa = row.unit;
      } else {
        unitSize = row.unit;
        if (row.unit !== local.unitSize && row.unit !== local.unitSizeFa) {
          unitSizeFa = row.unit;
        }
      }
    }

    return {
      id: slug,
      slug,
      name: row.name_en?.trim() ? row.name_en : local?.name ?? row.name_en,
      nameFa: row.name_fa?.trim() ? row.name_fa : local?.nameFa ?? row.name_fa,
      category,
      categoryFa: GROCERY_CAT_FA[category],
      origin: local?.origin ?? 'Tehran Market',
      originFa: local?.originFa ?? 'بازار تهران',
      unitSize,
      unitSizeFa,
      price:
        row.approx_price_toman != null
          ? Number(row.approx_price_toman) / TOMAN_PER_DISPLAY_BASE
          : local?.price ?? 0,
      shortDescription: local?.shortDescription ?? '',
      shortDescriptionFa: local?.shortDescriptionFa ?? '',
      provenanceNote: local?.provenanceNote ?? '',
      provenanceNoteFa: local?.provenanceNoteFa ?? '',
      dietaryMeta: local?.dietaryMeta ?? '',
      dietaryMetaFa: local?.dietaryMetaFa ?? '',
      harvestAvailability: local?.harvestAvailability ?? '',
      harvestAvailabilityFa: local?.harvestAvailabilityFa ?? '',
      image: row.photo_url || local?.image || BRAND_IMAGES.marketHarvest,
      isSignatureSelection: local?.isSignatureSelection,
    };
  });
}

let cache: GroceryProduct[] | null = null;
let settled = false;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

function ensureLoaded(): Promise<void> {
  if (cache) return Promise.resolve();
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(
          'id, slug, name_fa, name_en, category, unit, approx_price_toman, photo_url, active, sort'
        )
        .eq('active', true)
        .order('sort', { ascending: true });
      if (error) throw error;
      const rows = (data ?? []) as DbProduct[];
      // Zero live rows is a fallback state, not an empty supermarket.
      cache = rows.length > 0 ? mergeDbProducts(rows) : null;
    } catch {
      // Quiet fallback: callers keep the built-in catalogue.
      cache = null;
    } finally {
      settled = true;
      inflight = null;
      notify();
    }
  })();
  return inflight;
}

/**
 * Returns { products, loaded }. `products` is the live merged
 * catalogue, or null while loading / on error / when the products
 * table has no active rows — null always means "use the built-in
 * catalogue exactly as before".
 */
export function useLiveProducts(): {
  products: GroceryProduct[] | null;
  loaded: boolean;
} {
  const [, setTick] = useState(0);

  useEffect(() => {
    const listener = () => setTick((n) => n + 1);
    listeners.add(listener);
    void ensureLoaded();
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return { products: cache, loaded: settled };
}
