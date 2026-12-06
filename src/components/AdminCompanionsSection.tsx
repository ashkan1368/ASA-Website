import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshCw,
  HeartHandshake,
  ShieldCheck,
  MapPin,
  Phone,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLocalization } from '../i18n/LocalizationContext';
import { Language } from '../data/catalogData';

/**
 * Admin → Companions (Phase 4 follow-on)
 *
 * Read-only roster of public.companions wired to live data: identity,
 * verification, coverage districts and languages, the linked login
 * account (companions.profile_id → profiles), and current workload
 * counted from live rows — visits (total / done), orders currently
 * assigned, and visit reports still waiting in the QA queue.
 *
 * Staff read access is the schema's own: "staff read companions",
 * "staff read all profiles", "staff manage visits" and the orders
 * policies from Phase A. Nothing here writes.
 *
 * Fallback discipline: loading / error / empty states only — never demo
 * data.
 */

interface DbCompanion {
  id: string;
  profile_id: string | null;
  full_name: string;
  photo_url: string | null;
  phone: string | null;
  zones: number[];
  languages: string[];
  verified: boolean;
  created_at: string;
  profiles: { full_name: string; email: string | null } | null;
}

interface Workload {
  visitsTotal: number;
  visitsDone: number;
  ordersAssigned: number;
  reportsPending: number;
}

export const AdminCompanionsSection: React.FC<{ lang: Language }> = ({
  lang,
}) => {
  const { t } = useLocalization();
  const isFa = lang === 'fa';

  const [companions, setCompanions] = useState<DbCompanion[]>([]);
  const [workload, setWorkload] = useState<Record<string, Workload>>({});
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const fmtDate = useCallback(
    (iso: string | null) => {
      if (!iso) return '—';
      return new Date(iso).toLocaleDateString(isFa ? 'fa-IR' : 'en-US');
    },
    [isFa]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const [companionsRes, visitsRes, ordersRes, reportsRes] =
        await Promise.all([
          supabase
            .from('companions')
            .select(
              'id, profile_id, full_name, photo_url, phone, zones, ' +
                'languages, verified, created_at, ' +
                'profiles ( full_name, email )'
            )
            .order('full_name', { ascending: true }),
          supabase.from('visits').select('id, companion_id, status'),
          supabase.from('orders').select('assigned_companion_id'),
          supabase
            .from('reports')
            .select('visit_id, status, visits ( companion_id )')
            .eq('status', 'submitted'),
        ]);
      if (companionsRes.error) throw companionsRes.error;
      const list = (companionsRes.data as unknown as DbCompanion[]) ?? [];
      setCompanions(list);

      const counts: Record<string, Workload> = {};
      const ensure = (id: string): Workload => {
        if (!counts[id]) {
          counts[id] = {
            visitsTotal: 0,
            visitsDone: 0,
            ordersAssigned: 0,
            reportsPending: 0,
          };
        }
        return counts[id];
      };
      if (!visitsRes.error) {
        for (const v of (visitsRes.data as {
          companion_id: string | null;
          status: string;
        }[]) ?? []) {
          if (!v.companion_id) continue;
          const w = ensure(v.companion_id);
          w.visitsTotal += 1;
          if (v.status === 'done') w.visitsDone += 1;
        }
      }
      if (!ordersRes.error) {
        for (const o of (ordersRes.data as {
          assigned_companion_id: string | null;
        }[]) ?? []) {
          if (!o.assigned_companion_id) continue;
          ensure(o.assigned_companion_id).ordersAssigned += 1;
        }
      }
      if (!reportsRes.error) {
        for (const r of (reportsRes.data as unknown as {
          visits: { companion_id: string | null } | null;
        }[]) ?? []) {
          const cid = r.visits?.companion_id;
          if (!cid) continue;
          ensure(cid).reportsPending += 1;
        }
      }
      setWorkload(counts);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl text-[var(--asa-ink)] flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-[var(--asa-gold)]" />
            <span>{t('admin.companions.title')}</span>
          </h3>
          <p className="text-xs text-[var(--asa-muted)] mt-1 max-w-2xl">
            {t('admin.companions.subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="px-3 py-2 text-xs bg-[var(--asa-bg)] border border-white/15 hover:border-[var(--asa-gold)] text-[var(--asa-muted)] hover:text-[var(--asa-ink)] flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
          <span>{t('admin.companions.refresh')}</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-[var(--asa-surface)] border border-white/10 p-8 text-center text-xs text-[var(--asa-muted)]">
          {t('admin.companions.loading')}
        </div>
      ) : loadFailed ? (
        <div className="bg-[var(--asa-surface)] border border-white/10 p-8 text-center space-y-3">
          <p className="text-xs text-[var(--asa-muted)]">
            {t('admin.companions.loadError')}
          </p>
          <button
            type="button"
            onClick={load}
            className="px-3.5 py-1.5 bg-[var(--asa-gold)] text-[var(--asa-on-gold)] text-xs font-semibold cursor-pointer"
          >
            {t('admin.companions.retry')}
          </button>
        </div>
      ) : companions.length === 0 ? (
        <div className="bg-[var(--asa-surface)] border border-white/10 p-8 text-center text-xs text-[var(--asa-muted)]">
          {t('admin.companions.empty')}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {companions.map((c) => {
            const w = workload[c.id] ?? {
              visitsTotal: 0,
              visitsDone: 0,
              ordersAssigned: 0,
              reportsPending: 0,
            };
            return (
              <article
                key={c.id}
                className="bg-[var(--asa-surface)] border border-white/10 p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  {c.photo_url ? (
                    <img
                      src={c.photo_url}
                      alt={c.full_name}
                      className="w-11 h-11 rounded-full object-cover border border-white/15"
                    />
                  ) : (
                    <span className="w-11 h-11 rounded-full bg-[var(--asa-bg)] border border-white/15 flex items-center justify-center font-serif text-[var(--asa-gold)]">
                      {c.full_name.trim().charAt(0) || '؟'}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm text-[var(--asa-ink)] font-semibold truncate">
                      {c.full_name}
                    </p>
                    <p className="text-[11px] text-[var(--asa-muted)] truncate">
                      {c.profiles?.email ?? t('admin.companions.noAccount')}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 text-[10px] border ${
                        c.verified
                          ? 'border-[var(--asa-green-mid)] text-[var(--asa-green-bright)]'
                          : 'border-white/20 text-[var(--asa-muted)]'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {c.verified
                        ? t('admin.companions.verified')
                        : t('admin.companions.notVerified')}
                    </span>
                  </div>
                </div>

                <div className="space-y-1 text-[11px] text-[var(--asa-muted)]">
                  {c.phone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-[var(--asa-gold)]" />
                      <span dir="ltr">{c.phone}</span>
                    </p>
                  )}
                  {c.zones.length > 0 && (
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-[var(--asa-gold)]" />
                      {t('admin.companions.zones')}:{' '}
                      {c.zones
                        .map((z) =>
                          isFa ? Number(z).toLocaleString('fa-IR') : z
                        )
                        .join('، ')}
                    </p>
                  )}
                  {c.languages.length > 0 && (
                    <p>
                      {t('admin.companions.languages')}:{' '}
                      {c.languages.join(' · ')}
                    </p>
                  )}
                  <p>
                    {t('admin.companions.joined')}: {fmtDate(c.created_at)}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
                  <div>
                    <p className="text-sm text-[var(--asa-ink)] font-semibold">
                      {w.visitsTotal}
                      <span className="text-[var(--asa-muted)] text-[11px]">
                        {' '}
                        ({w.visitsDone} {t('admin.companions.visitsDone')})
                      </span>
                    </p>
                    <p className="text-[10px] text-[var(--asa-muted)]">
                      {t('admin.companions.visits')}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-[var(--asa-ink)] font-semibold">
                      {w.ordersAssigned}
                    </p>
                    <p className="text-[10px] text-[var(--asa-muted)]">
                      {t('admin.companions.ordersAssigned')}
                    </p>
                  </div>
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        w.reportsPending > 0
                          ? 'text-[var(--asa-gold)]'
                          : 'text-[var(--asa-ink)]'
                      }`}
                    >
                      {w.reportsPending}
                    </p>
                    <p className="text-[10px] text-[var(--asa-muted)]">
                      {t('admin.companions.reportsPending')}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
