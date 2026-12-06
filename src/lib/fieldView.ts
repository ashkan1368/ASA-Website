/**
 * ASA — Phase D: companion field view data layer.
 *
 * Everything a signed-in companion (public.profiles.role = 'companion')
 * needs on their phone in the field, read and written through the
 * Phase 1 RLS policies — no new tables, no service-role key:
 *
 *   - their own companions row (companions.profile_id = auth.uid()),
 *   - today's visits assigned to them (visits.companion_id), with the
 *     order, the recipient and the recipient's care notes chained in,
 *   - the order's task / pick list (order_items),
 *   - start / finish a visit (visits.status transitions only — the
 *     schema has no timestamp columns for this),
 *   - a store-receipt photo: file into the private 'receipts' storage
 *     bucket at <order_id>/<file>, then a public.receipts row,
 *   - a short visit report into public.reports at status 'submitted'
 *     (the admin QA queue; families see it only after QA approval),
 *     with an optional photo into the 'reports' bucket at
 *     <report_id>/<file> + a public.report_media row.
 *
 * Delivery / put-away confirmation for Khoraak rides on the report:
 * the companion ticks the two confirmations, they are written as the
 * first lines of the report body in both languages, the visit is
 * marked 'done', and staff advance the order itself — companions
 * cannot change orders.status (the orders_status_guard trigger
 * reserves that for coordinator / finance / admin, by design).
 *
 * Storage access uses the additive Phase D storage policies
 * (ASA-phase4-companion-policies.sql): before that file was run, the
 * buckets had no storage.objects policies at all and every upload
 * was rejected.
 */

import { supabase } from './supabase';

export type VisitStatus =
  | 'scheduled'
  | 'in_progress'
  | 'done'
  | 'missed'
  | 'rescheduled';

export interface CompanionRow {
  id: string;
  full_name: string;
  photo_url: string | null;
  zones: number[];
  languages: string[];
}

export interface FieldOrder {
  id: string;
  reference_code: string;
  service_id: string | null;
  status: string;
  delivery_window: string | null;
  special_instructions: string | null;
  recipient_id: string | null;
}

export interface FieldRecipient {
  id: string;
  full_name: string;
  age: number | null;
  tehran_district: number | null;
  residence_address: string | null;
  relationship_to_account: string | null;
}

export interface FieldCareProfile {
  id: string;
  dietary_notes: string | null;
  allergies: string | null;
  favourite_foods: string | null;
  doctor_clinic: string | null;
  pharmacy: string | null;
  gate_code_notes: string | null;
  emergency_contacts: string | null;
  companion_do_notes: string | null;
  companion_dont_notes: string | null;
}

export interface FieldOrderItem {
  id: string;
  item_name: string;
  quantity: number;
  substitution_rule: 'replace_similar' | 'ask_me' | 'skip';
  item_note: string | null;
  store_price: number | null;
}

export interface FieldVisit {
  id: string;
  order_id: string;
  scheduled_at: string | null;
  status: VisitStatus;
  order: FieldOrder | null;
  recipient: FieldRecipient | null;
  careProfile: FieldCareProfile | null;
  items: FieldOrderItem[];
  receiptCount: number;
  hasReport: boolean;
}

/** The signed-in user's companion row, or null when none is linked. */
export async function fetchMyCompanion(
  profileId: string
): Promise<CompanionRow | null> {
  const { data, error } = await supabase
    .from('companions')
    .select('id, full_name, photo_url, zones, languages')
    .eq('profile_id', profileId)
    .maybeSingle();
  if (error) throw error;
  return (data as CompanionRow | null) ?? null;
}

function startOfTodayIso(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function startOfTomorrowIso(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  return d.toISOString();
}

/**
 * Today's visits for one companion, fully chained. "Today" is the
 * device's local day; visits still 'in_progress' from earlier days are
 * included so a companion can always finish what they started, and
 * unscheduled visits (scheduled_at null) assigned for an active order
 * are shown too. RLS already restricts every table touched here to
 * this companion's own work — the explicit filters only order the day.
 */
export async function fetchTodaysVisits(
  companionId: string
): Promise<FieldVisit[]> {
  const { data: visitRows, error } = await supabase
    .from('visits')
    .select('id, order_id, scheduled_at, status')
    .eq('companion_id', companionId)
    .or(
      `and(scheduled_at.gte.${startOfTodayIso()},scheduled_at.lt.${startOfTomorrowIso()}),status.eq.in_progress,scheduled_at.is.null`
    )
    .order('scheduled_at', { ascending: true, nullsFirst: false });
  if (error) throw error;

  const visits = (visitRows ?? []) as {
    id: string;
    order_id: string;
    scheduled_at: string | null;
    status: VisitStatus;
  }[];
  if (visits.length === 0) return [];

  const orderIds = Array.from(new Set(visits.map((v) => v.order_id)));

  const [ordersRes, itemsRes, receiptsRes, reportsRes] = await Promise.all([
    supabase
      .from('orders')
      .select(
        'id, reference_code, service_id, status, delivery_window, special_instructions, recipient_id'
      )
      .in('id', orderIds),
    supabase
      .from('order_items')
      .select(
        'id, order_id, item_name, quantity, substitution_rule, item_note, store_price'
      )
      .in('order_id', orderIds),
    supabase.from('receipts').select('id, order_id').in('order_id', orderIds),
    supabase
      .from('reports')
      .select('id, visit_id')
      .in(
        'visit_id',
        visits.map((v) => v.id)
      ),
  ]);
  if (ordersRes.error) throw ordersRes.error;
  if (itemsRes.error) throw itemsRes.error;
  if (receiptsRes.error) throw receiptsRes.error;
  if (reportsRes.error) throw reportsRes.error;

  const ordersById = new Map<string, FieldOrder>(
    ((ordersRes.data ?? []) as FieldOrder[]).map((o) => [o.id, o])
  );

  const recipientIds = Array.from(
    new Set(
      ((ordersRes.data ?? []) as FieldOrder[])
        .map((o) => o.recipient_id)
        .filter((x): x is string => !!x)
    )
  );

  let recipientsById = new Map<string, FieldRecipient>();
  let careByRecipientId = new Map<string, FieldCareProfile>();
  if (recipientIds.length > 0) {
    const [recRes, careRes] = await Promise.all([
      supabase
        .from('recipients')
        .select(
          'id, full_name, age, tehran_district, residence_address, relationship_to_account'
        )
        .in('id', recipientIds),
      supabase
        .from('care_profiles')
        .select(
          'id, recipient_id, dietary_notes, allergies, favourite_foods, doctor_clinic, pharmacy, gate_code_notes, emergency_contacts, companion_do_notes, companion_dont_notes'
        )
        .in('recipient_id', recipientIds),
    ]);
    if (recRes.error) throw recRes.error;
    if (careRes.error) throw careRes.error;
    recipientsById = new Map(
      ((recRes.data ?? []) as FieldRecipient[]).map((r) => [r.id, r])
    );
    careByRecipientId = new Map(
      ((careRes.data ?? []) as (FieldCareProfile & { recipient_id: string })[]).map(
        (cp) => [cp.recipient_id, cp]
      )
    );
  }

  const itemsByOrder = new Map<string, FieldOrderItem[]>();
  for (const item of (itemsRes.data ?? []) as (FieldOrderItem & {
    order_id: string;
  })[]) {
    const list = itemsByOrder.get(item.order_id) ?? [];
    list.push(item);
    itemsByOrder.set(item.order_id, list);
  }

  const receiptCountByOrder = new Map<string, number>();
  for (const r of (receiptsRes.data ?? []) as { order_id: string }[]) {
    receiptCountByOrder.set(
      r.order_id,
      (receiptCountByOrder.get(r.order_id) ?? 0) + 1
    );
  }

  const reportedVisitIds = new Set(
    ((reportsRes.data ?? []) as { visit_id: string }[]).map((r) => r.visit_id)
  );

  return visits.map((v) => {
    const order = ordersById.get(v.order_id) ?? null;
    const recipient =
      order?.recipient_id != null
        ? recipientsById.get(order.recipient_id) ?? null
        : null;
    return {
      id: v.id,
      order_id: v.order_id,
      scheduled_at: v.scheduled_at,
      status: v.status,
      order,
      recipient,
      careProfile:
        order?.recipient_id != null
          ? careByRecipientId.get(order.recipient_id) ?? null
          : null,
      items: itemsByOrder.get(v.order_id) ?? [],
      receiptCount: receiptCountByOrder.get(v.order_id) ?? 0,
      hasReport: reportedVisitIds.has(v.id),
    };
  });
}

/** Start ('in_progress') or finish ('done') one of my own visits. */
export async function updateVisitStatus(
  visitId: string,
  status: Extract<VisitStatus, 'in_progress' | 'done'>
): Promise<void> {
  const { error } = await supabase
    .from('visits')
    .update({ status })
    .eq('id', visitId);
  if (error) throw error;
}

function safeFileName(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80) || 'photo.jpg';
}

/**
 * Upload the market receipt photo for an order and record it in
 * public.receipts. Path convention <order_id>/<file> is what the
 * Phase D storage policies authorise.
 */
export async function uploadReceiptPhoto(
  orderId: string,
  file: File,
  storeTotal: number | null
): Promise<void> {
  const path = `${orderId}/${Date.now()}-${safeFileName(file.name)}`;
  const { error: uploadError } = await supabase.storage
    .from('receipts')
    .upload(path, file, { contentType: file.type || 'image/jpeg' });
  if (uploadError) throw uploadError;

  const { error: insertError } = await supabase.from('receipts').insert({
    order_id: orderId,
    storage_path: path,
    store_total: storeTotal,
  });
  if (insertError) throw insertError;
}

export interface SubmitReportInput {
  visitId: string;
  orderId: string;
  bodyFa: string;
  bodyEn: string;
  /** Khoraak confirmations, written as the report's first lines. */
  delivered: boolean;
  putAway: boolean;
  photo: File | null;
}

const CONFIRM_FA = {
  delivered: 'تحویل: سفارش به گیرنده تحویل داده شد.',
  putAway: 'جاگذاری: اقلام در یخچال / انباری جاگذاری شد.',
};
const CONFIRM_EN = {
  delivered: 'Delivery: the order was handed to the recipient.',
  putAway: 'Put-away: items were put away in the fridge / storage.',
};

function withConfirmations(
  body: string,
  lines: string[]
): string | null {
  const merged = [...lines, body.trim()].filter(Boolean).join('\n');
  return merged.length > 0 ? merged : null;
}

/**
 * Submit the visit report at status 'submitted' (the admin QA queue).
 * At least one of bodyFa / bodyEn / the Khoraak confirmations must be
 * present — the caller validates and localises the error.
 */
export async function submitVisitReport(
  input: SubmitReportInput
): Promise<void> {
  const faLines: string[] = [];
  const enLines: string[] = [];
  if (input.delivered) {
    faLines.push(CONFIRM_FA.delivered);
    enLines.push(CONFIRM_EN.delivered);
  }
  if (input.putAway) {
    faLines.push(CONFIRM_FA.putAway);
    enLines.push(CONFIRM_EN.putAway);
  }

  const { data, error } = await supabase
    .from('reports')
    .insert({
      visit_id: input.visitId,
      order_id: input.orderId,
      body_fa: withConfirmations(input.bodyFa, faLines),
      body_en: withConfirmations(input.bodyEn, enLines),
      status: 'submitted',
    })
    .select('id')
    .single();
  if (error) throw error;

  if (input.photo) {
    const reportId = (data as { id: string }).id;
    const path = `${reportId}/${Date.now()}-${safeFileName(input.photo.name)}`;
    const { error: uploadError } = await supabase.storage
      .from('reports')
      .upload(path, input.photo, {
        contentType: input.photo.type || 'image/jpeg',
      });
    if (uploadError) throw uploadError;
    const { error: mediaError } = await supabase.from('report_media').insert({
      report_id: reportId,
      storage_path: path,
      kind: 'photo',
    });
    if (mediaError) throw mediaError;
  }
}
