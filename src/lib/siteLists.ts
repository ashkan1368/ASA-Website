/**
 * ASA — Fix Package Phase 6: repeatable-list CMS + team biographies.
 *
 * Two live tables (see ~/workspace/ASA-fix-phase6-cms.sql):
 *   public.site_list_items — repeatable homepage lists, one row per
 *     item, grouped by `collection`: capabilities, advantages, steps,
 *     forwhom, testimonials, faq. Each item is bilingual with a
 *     display order and an active flag; admins add/remove/edit them
 *     in Admin → Lists.
 *   public.team_members — real team biographies, managed in
 *     Admin → Team. Empty until Ashkan adds real people.
 *
 * Public behaviour mirrors useSiteContent: when a table is empty,
 * unreachable, or RLS denies the read, callers silently fall back to
 * the built-in defaults (for testimonials/team the "default" is an
 * empty list, so the section renders nothing — no fabricated people
 * or quotes, ever). RLS exposes only active rows to the public;
 * admins read everything, including inactive drafts.
 */

import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { Language } from '../data/catalogData';

export type ListCollection =
  | 'capabilities'
  | 'advantages'
  | 'steps'
  | 'forwhom'
  | 'testimonials'
  | 'faq';

export const LIST_COLLECTIONS: ListCollection[] = [
  'capabilities',
  'advantages',
  'steps',
  'forwhom',
  'testimonials',
  'faq',
];

export interface SiteListItemRow {
  id: string;
  collection: ListCollection;
  title_fa: string | null;
  title_en: string | null;
  body_fa: string | null;
  body_en: string | null;
  extra_fa: string | null;
  extra_en: string | null;
  photo_url: string | null;
  link_slug: string | null;
  sort_order: number;
  is_active: boolean;
  updated_at: string;
}

export interface TeamMemberRow {
  id: string;
  name_fa: string | null;
  name_en: string | null;
  role_fa: string | null;
  role_en: string | null;
  bio_fa: string | null;
  bio_en: string | null;
  photo_url: string | null;
  sort_order: number;
  is_active: boolean;
  updated_at: string;
}

/** A list item resolved into the visitor's language. */
export interface ResolvedListItem {
  id: string;
  title: string;
  body: string;
  extra: string;
  photoUrl: string;
  linkSlug: string;
}

export interface ResolvedTeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  photoUrl: string;
}

const pick = (
  lang: Language,
  fa: string | null,
  en: string | null
): string => {
  const primary = (lang === 'fa' ? fa : en)?.trim() ?? '';
  if (primary !== '') return primary;
  return (lang === 'fa' ? en : fa)?.trim() ?? '';
};

export function resolveListItem(
  row: SiteListItemRow,
  lang: Language
): ResolvedListItem {
  return {
    id: row.id,
    title: pick(lang, row.title_fa, row.title_en),
    body: pick(lang, row.body_fa, row.body_en),
    extra: pick(lang, row.extra_fa, row.extra_en),
    photoUrl: row.photo_url?.trim() ?? '',
    linkSlug: row.link_slug?.trim() ?? '',
  };
}

export function resolveTeamMember(
  row: TeamMemberRow,
  lang: Language
): ResolvedTeamMember {
  return {
    id: row.id,
    name: pick(lang, row.name_fa, row.name_en),
    role: pick(lang, row.role_fa, row.role_en),
    bio: pick(lang, row.bio_fa, row.bio_en),
    photoUrl: row.photo_url?.trim() ?? '',
  };
}

/* ------------------------------------------------------------------ */
/* Module-level caches, same pattern as useSiteContent: one fetch per  */
/* table per page load, shared by every section. A failed fetch       */
/* caches an empty result so sections use their built-in defaults.    */
/* ------------------------------------------------------------------ */

let listCache: Map<ListCollection, SiteListItemRow[]> | null = null;
let listInflight: Promise<void> | null = null;
let teamCache: TeamMemberRow[] | null = null;
let teamInflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

function ensureListsLoaded(): Promise<void> {
  if (listCache) return Promise.resolve();
  if (listInflight) return listInflight;
  listInflight = (async () => {
    try {
      const { data, error } = await supabase
        .from('site_list_items')
        .select(
          'id, collection, title_fa, title_en, body_fa, body_en, extra_fa, extra_en, photo_url, link_slug, sort_order, is_active, updated_at'
        )
        .eq('is_active', true)
        .order('collection', { ascending: true })
        .order('sort_order', { ascending: true });
      if (error) throw error;
      const map = new Map<ListCollection, SiteListItemRow[]>();
      for (const row of (data ?? []) as SiteListItemRow[]) {
        const list = map.get(row.collection) ?? [];
        list.push(row);
        map.set(row.collection, list);
      }
      listCache = map;
    } catch {
      listCache = new Map();
    } finally {
      listInflight = null;
      notify();
    }
  })();
  return listInflight;
}

function ensureTeamLoaded(): Promise<void> {
  if (teamCache) return Promise.resolve();
  if (teamInflight) return teamInflight;
  teamInflight = (async () => {
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select(
          'id, name_fa, name_en, role_fa, role_en, bio_fa, bio_en, photo_url, sort_order, is_active, updated_at'
        )
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      teamCache = ((data ?? []) as TeamMemberRow[]).filter(
        (m) => (m.name_fa?.trim() ?? '') !== '' || (m.name_en?.trim() ?? '') !== ''
      );
    } catch {
      teamCache = [];
    } finally {
      teamInflight = null;
      notify();
    }
  })();
  return teamInflight;
}

function useCacheTick(ensure: () => Promise<void>) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const listener = () => setTick((n) => n + 1);
    listeners.add(listener);
    void ensure();
    return () => {
      listeners.delete(listener);
    };
  }, [ensure]);
}

/**
 * Active items of one collection, resolved into `lang`.
 * Returns null while loading and when the collection has no active
 * rows (or the fetch failed) — the caller then renders its built-in
 * defaults, or nothing for testimonials.
 */
export function useSiteList(
  collection: ListCollection,
  lang: Language
): ResolvedListItem[] | null {
  useCacheTick(ensureListsLoaded);
  const rows = listCache?.get(collection);
  if (!rows || rows.length === 0) return null;
  const items = rows
    .map((row) => resolveListItem(row, lang))
    .filter((item) => item.title !== '' || item.body !== '');
  return items.length > 0 ? items : null;
}

/** Published team members; empty array = render no team section. */
export function useTeamMembers(lang: Language): ResolvedTeamMember[] {
  useCacheTick(ensureTeamLoaded);
  return (teamCache ?? []).map((row) => resolveTeamMember(row, lang));
}
