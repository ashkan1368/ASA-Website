/**
 * ASA — CMS step 1: live site content hook.
 *
 * Fetches public.site_content once (module-level cache shared by every
 * component) and exposes `get(key, fallback)`. The fallback is always
 * the text the site already renders today (a locale string or the
 * built-in site config), so behaviour is byte-identical when:
 *   - the site_content table is empty or not created yet,
 *   - the fetch fails (offline, RLS, project unreachable),
 *   - the row exists but its value for the current language is empty.
 *
 * An admin edit in Admin → Content therefore goes live on the next
 * page load, and clearing a value restores the built-in text.
 */

import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { Language } from '../data/catalogData';

export interface SiteContentEntry {
  value_fa: string | null;
  value_en: string | null;
}

let cache: Map<string, SiteContentEntry> | null = null;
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
        .from('site_content')
        .select('key, value_fa, value_en');
      if (error) throw error;
      const map = new Map<string, SiteContentEntry>();
      for (const row of (data ?? []) as {
        key: string;
        value_fa: string | null;
        value_en: string | null;
      }[]) {
        map.set(row.key, { value_fa: row.value_fa, value_en: row.value_en });
      }
      cache = map;
    } catch {
      // Quiet fallback: an empty cache makes every get() return its
      // built-in fallback. Retry on the next mount is fine.
      cache = new Map();
    } finally {
      inflight = null;
      notify();
    }
  })();
  return inflight;
}

/**
 * Returns { get, loaded }.
 * `get(key, fallback)` returns the admin-edited value for the current
 * language when one is saved, otherwise `fallback` unchanged.
 */
export function useSiteContent(lang: Language): {
  get: (key: string, fallback: string) => string;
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

  const get = (key: string, fallback: string): string => {
    const entry = cache?.get(key);
    if (!entry) return fallback;
    const value = lang === 'fa' ? entry.value_fa : entry.value_en;
    return value != null && value.trim() !== '' ? value : fallback;
  };

  return { get, loaded: cache !== null };
}
