/**
 * ASA — Phase C: consultation-first checkout creating REAL orders.
 *
 * Turns the OrderDrawer basket into rows in public.orders (+ order_items,
 * + a payments row for the Khoraak paid path) instead of the old local
 * demo records. Two order shapes, mirroring the two checkout paths in
 * ASA-next-phases-brief.md:
 *
 *   1. Service / package requests (selected catalogue services):
 *      a consultation-first order in status 'request' for the
 *      coordinator board (Phase A). NO payments row is created — a
 *      quote comes first, the family pays after consultation.
 *   2. Khoraak cart (grocery products): an order with
 *      service_id='khoraak', status 'request', one order_items row per
 *      cart item, and a payments row (method 'manual_transfer',
 *      status 'awaiting_confirmation') for the manual-confirmation
 *      workflow — ASA has no online gateway yet.
 *   3. Direct package start ("Start with this package" on a live
 *      Hamrah package card): its own consultation-first order with
 *      service_id='hamrah', status 'request', NO payments row, and
 *      exactly one order_items row — the bilingual package name with
 *      item_note = the packages.id, so the coordinator board can trace
 *      the request back to the exact package. No subscription or
 *      visit credits are issued here; those follow the coordinator's
 *      manual payment confirmation, exactly like a service request.
 *
 * A basket holding several shapes creates one order per shape.
 * Amounts are stored in the currency the UI presents (the drawer's
 * selected display currency): the drawer's internal math is a USD
 * display base, converted here at the same rates formatPrice uses
 * (EUR ×0.92, IRR ×600,000). store_receipt_total stays null on the
 * Khoraak order until the real market receipt exists; its grand_total
 * is the on-screen estimate.
 *
 * CURRENCY DECISION (package orders only): a package's canonical
 * price lives in public.packages.price_toman (Toman). The package
 * order is therefore ALWAYS stored with currency 'IRR' and
 * grand_total = price_toman × 10 — an exact integer with no FX
 * rounding — regardless of the drawer's display currency. Routing it
 * through the USD display base instead would store a rounded,
 * rate-dependent figure the coordinator could not reconcile back to
 * the package's Toman price when quoting. The drawer still shows the
 * package inside its multi-currency totals via the USD display base
 * (price_toman ÷ 60,000, the exact inverse of the IRR rate), but the
 * stored order — the number the quote is built from — is exact IRR.
 *
 * RLS (Phase 1 policies): the signed-in family account inserts orders
 * only for itself and only at status 'request', items only into its
 * own orders, and payments only as 'awaiting_confirmation'. Callers
 * must pass the Supabase Auth user id as accountId.
 */

import { supabase } from './supabase';
import type {
  CurrencyCode,
  EstateService,
  GroceryProduct,
} from '../data/catalogData';

/** Sentinel error message: the caller must prompt sign-in first. */
export const SIGN_IN_REQUIRED_ERROR = 'asa-sign-in-required';

/**
 * A live Hamrah package chosen via "Start with this package"
 * (public.packages row, as mapped by the caller from LivePackage).
 */
export interface PackageSelection {
  /** public.packages.id — stored as the order item's item_note. */
  id: string;
  nameFa: string;
  nameEn: string;
  /** Canonical package price in Toman (packages.price_toman). */
  priceToman: number | null;
  visitsIncluded: number | null;
}

export interface CreateOrderInput {
  /** Supabase Auth user id (=== public.profiles.id === orders.account_id). */
  accountId: string;
  /** The currency the drawer is presenting totals in. */
  currency: CurrencyCode;
  services: EstateService[];
  products: { product: GroceryProduct; quantity: number }[];
  /** Optional live package started directly from its package card. */
  pkg?: PackageSelection | null;
  recipientName: string;
  residenceAddress: string;
  deliveryWindow: string;
  /** Drawer-level substitution choice (UI value, mapped here). */
  substitutionRule: string;
  specialInstructions: string;
  personalMessageCard: string;
}

export interface CreatedOrders {
  /** Primary reference (services order when present, else Khoraak). */
  referenceCode: string;
  /** Every created order's reference code, in creation order. */
  referenceCodes: string[];
  orderIds: string[];
}

type SubstitutionRule = 'replace_similar' | 'ask_me' | 'skip';

/** Drawer UI values → substitution_rule enum (default replace_similar). */
export function mapSubstitutionRule(uiValue: string): SubstitutionRule {
  switch (uiValue) {
    case 'call-approver-first':
      return 'ask_me';
    case 'omit-item-refund':
      return 'skip';
    case 'replace-closest-grade-a':
    default:
      return 'replace_similar';
  }
}

const DEPARTMENT_TO_SERVICE_ID: Record<string, string> = {
  'Asa Hamrah': 'hamrah',
  'Asa Khoraak': 'khoraak',
  'Asa Pezeshk': 'pezeshk',
};

/** USD display base → presented currency, at formatPrice's own rates. */
export function convertFromUsdBase(
  usdAmount: number,
  currency: CurrencyCode
): number {
  if (currency === 'EUR') return Math.round(usdAmount * 0.92 * 100) / 100;
  if (currency === 'IRR') return Math.round(usdAmount * 600000);
  return Math.round(usdAmount * 100) / 100;
}

/**
 * Toman per one USD of display base — the exact inverse of the IRR
 * display rate above (IRR 600,000 per USD ÷ 10 IRR per Toman). Used
 * ONLY for drawer display math; package orders themselves are stored
 * in exact IRR (see the currency decision in the file header).
 */
export const TOMAN_PER_USD_DISPLAY_BASE = 60000;

export function tomanToUsdDisplayBase(toman: number): number {
  return toman / TOMAN_PER_USD_DISPLAY_BASE;
}

function bilingualName(nameFa: string, nameEn: string): string {
  const fa = (nameFa || '').trim();
  const en = (nameEn || '').trim();
  if (fa && en && fa !== en) return `${fa} / ${en}`;
  return fa || en;
}

/**
 * Best-effort recipient resolution: reuse the account's recipient with
 * the same name when one exists, otherwise create it, so the order can
 * carry recipient_id (the family panel and admin board read the name /
 * address from public.recipients). A failure here never blocks the
 * order itself — it simply proceeds without a recipient link.
 */
async function resolveRecipientId(
  accountId: string,
  recipientName: string,
  residenceAddress: string
): Promise<string | null> {
  const name = recipientName.trim();
  if (!name) return null;
  try {
    const { data: existing } = await supabase
      .from('recipients')
      .select('id')
      .eq('account_id', accountId)
      .eq('full_name', name)
      .limit(1);
    if (existing && existing.length > 0) {
      return (existing[0] as { id: string }).id;
    }
    const { data: inserted, error } = await supabase
      .from('recipients')
      .insert({
        account_id: accountId,
        full_name: name,
        residence_address: residenceAddress.trim() || null,
      })
      .select('id')
      .single();
    if (error || !inserted) return null;
    return (inserted as { id: string }).id;
  } catch {
    return null;
  }
}

interface OrderInsert {
  account_id: string;
  recipient_id: string | null;
  service_id: string | null;
  status: 'request';
  delivery_window: string | null;
  special_instructions: string | null;
  personal_message_card: string | null;
  store_receipt_total: number | null;
  asa_service_fee: number | null;
  grand_total: number | null;
  currency: CurrencyCode;
}

async function insertOrder(
  order: OrderInsert,
  items: {
    item_name: string;
    quantity: number;
    substitution_rule: SubstitutionRule;
    item_note: string | null;
    store_price: number | null;
  }[]
): Promise<{ id: string; reference_code: string }> {
  const { data, error } = await supabase
    .from('orders')
    .insert(order)
    .select('id, reference_code')
    .single();
  if (error || !data) {
    throw error ?? new Error('order-insert-failed');
  }
  const created = data as { id: string; reference_code: string };
  if (items.length > 0) {
    const { error: itemsError } = await supabase.from('order_items').insert(
      items.map((item) => ({ ...item, order_id: created.id }))
    );
    if (itemsError) throw itemsError;
  }
  return created;
}

/**
 * Create the real order(s) for a submitted drawer basket.
 * Throws on any database error — the caller must surface a bilingual
 * error and keep the basket intact (never fake success).
 */
export async function createCheckoutOrders(
  input: CreateOrderInput
): Promise<CreatedOrders> {
  const {
    accountId,
    currency,
    services,
    products,
    pkg,
    recipientName,
    residenceAddress,
    deliveryWindow,
    substitutionRule,
    specialInstructions,
    personalMessageCard,
  } = input;

  const recipientId = await resolveRecipientId(
    accountId,
    recipientName,
    residenceAddress
  );

  const shared = {
    account_id: accountId,
    recipient_id: recipientId,
    status: 'request' as const,
    delivery_window: deliveryWindow || null,
    special_instructions: specialInstructions.trim() || null,
    personal_message_card: personalMessageCard.trim() || null,
    currency,
  };

  const orderIds: string[] = [];
  const referenceCodes: string[] = [];
  let servicesReference: string | null = null;

  // 1) Consultation-first service / package request.
  if (services.length > 0) {
    const servicesTotalUsd = services.reduce((sum, s) => sum + s.price, 0);
    const pillarIds = services
      .map((s) => DEPARTMENT_TO_SERVICE_ID[s.department])
      .filter(Boolean);
    const serviceId =
      pillarIds.length > 0 && pillarIds.every((p) => p === pillarIds[0])
        ? pillarIds[0]
        : pillarIds[0] ?? null;

    const created = await insertOrder(
      {
        ...shared,
        service_id: serviceId,
        store_receipt_total: null,
        asa_service_fee: convertFromUsdBase(servicesTotalUsd, currency),
        grand_total: convertFromUsdBase(servicesTotalUsd, currency),
      },
      services.map((srv) => ({
        item_name: bilingualName(srv.titleFa, srv.title),
        quantity: 1,
        substitution_rule: 'ask_me' as SubstitutionRule,
        // Catalogue id ('asa-h-01', …) keeps the item traceable to the
        // services catalogue entry it was requested from.
        item_note: srv.id,
        store_price: null,
      }))
    );
    orderIds.push(created.id);
    referenceCodes.push(created.reference_code);
    servicesReference = created.reference_code;
  }

  // 2) Khoraak cart — ASA-operated shopping (buy, pack, deliver, put away).
  if (products.length > 0) {
    const passThroughUsd = products.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );
    // Same rule as the drawer: the grocery coordination fee applies
    // only when no ASA service (catalogue service or package) is part
    // of the same basket.
    const coordinationFeeUsd = services.length === 0 && !pkg ? 12 : 0;
    const grandTotal = convertFromUsdBase(
      passThroughUsd + coordinationFeeUsd,
      currency
    );
    const rule = mapSubstitutionRule(substitutionRule);

    const created = await insertOrder(
      {
        ...shared,
        service_id: 'khoraak',
        // Null until the real market receipt exists — the 0% markup
        // promise is proven against the receipt, not the estimate.
        store_receipt_total: null,
        asa_service_fee: convertFromUsdBase(coordinationFeeUsd, currency),
        grand_total: grandTotal,
      },
      products.map(({ product, quantity }) => ({
        item_name: bilingualName(product.nameFa, product.name),
        quantity,
        substitution_rule: rule,
        // Product slug ('prd-01', …) traces the item to its catalogue
        // entry for the companion-shopper pick list.
        item_note: product.slug || product.id,
        // Approximate unit price in the order's currency (the live
        // catalogue's approx Toman price, via the USD display base);
        // the receipt records what was actually paid.
        store_price: convertFromUsdBase(product.price, currency),
      }))
    );
    orderIds.push(created.id);
    referenceCodes.push(created.reference_code);

    // Manual payment confirmation path (no online gateway exists):
    // the family records the transfer, finance/admin confirm it.
    const { error: paymentError } = await supabase.from('payments').insert({
      order_id: created.id,
      method: 'manual_transfer',
      amount: grandTotal,
      currency,
      status: 'awaiting_confirmation',
    });
    if (paymentError) throw paymentError;
  }

  // 3) Direct package start — consultation-first, like a service
  // request: NO payments row (no quote exists yet) and no subscription
  // or visit credits are issued in this slice. Stored in exact IRR
  // (price_toman × 10) per the currency decision in the file header,
  // NOT in the drawer's display currency.
  let packageReference: string | null = null;
  if (pkg) {
    const packageTotalIrr =
      pkg.priceToman != null ? Math.round(pkg.priceToman * 10) : null;

    const created = await insertOrder(
      {
        ...shared,
        currency: 'IRR',
        service_id: 'hamrah',
        store_receipt_total: null,
        asa_service_fee: packageTotalIrr,
        grand_total: packageTotalIrr,
      },
      [
        {
          item_name: bilingualName(pkg.nameFa, pkg.nameEn),
          quantity: 1,
          substitution_rule: 'ask_me' as SubstitutionRule,
          // packages.id keeps the item traceable to the exact live
          // package the family started with.
          item_note: pkg.id,
          store_price: null,
        },
      ]
    );
    orderIds.push(created.id);
    referenceCodes.push(created.reference_code);
    packageReference = created.reference_code;
  }

  return {
    referenceCode: packageReference ?? servicesReference ?? referenceCodes[0],
    referenceCodes,
    orderIds,
  };
}
