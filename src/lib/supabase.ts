/**
 * ASA — Supabase client (Phase 1 wiring)
 *
 * Single entry point for every Supabase call in the app: auth, Postgres
 * queries and storage. Components must import `supabase` (or
 * `createSupabaseClient` in tests) from here — never call
 * `createClient` from `@supabase/supabase-js` directly elsewhere.
 *
 * Configuration comes from Vite env vars (see `.env.example`):
 *   VITE_SUPABASE_URL       project URL — public, safe to commit in .env.example
 *   VITE_SUPABASE_ANON_KEY  anon/public key — safe in the browser ONLY because
 *                           Row-Level Security is enabled on every table.
 *                           The service_role key must NEVER appear in this
 *                           codebase or in any VITE_ variable: it bypasses RLS.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** Mirrors the `app_role` enum in the Phase 1 schema (public.profiles.role). */
export type AppRole =
  | 'family_customer'
  | 'care_recipient'
  | 'companion'
  | 'coordinator'
  | 'finance'
  | 'admin';

/**
 * Mirrors public.profiles. One row per login; `id` is the Supabase Auth
 * user id (auth.users.id). Created on sign-up — see WIRING-PLAN.md §3.
 */
export interface Profile {
  id: string;
  role: AppRole;
  full_name: string;
  whatsapp: string | null;
  email: string | null;
  country_of_residence: string | null;
  preferred_language: 'fa' | 'en';
  created_at: string;
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as
  | string
  | undefined;

export function createSupabaseClient(): SupabaseClient {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      '[ASA] Missing Supabase configuration. Copy .env.example to .env.local ' +
        'and set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY ' +
        '(Supabase dashboard → project ASA-Website-EU → Settings → API).',
    );
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      // Families return days later to check a report — keep the session.
      persistSession: true,
      autoRefreshToken: true,
      // Required for the email confirmation / magic-link redirects.
      detectSessionInUrl: true,
    },
  });
}

/** Shared singleton — use this everywhere in the app. */
export const supabase: SupabaseClient = createSupabaseClient();
