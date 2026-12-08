import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  Save,
  RefreshCw,
  Check,
  AlertTriangle,
  Info,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLocalization } from '../i18n/LocalizationContext';
import { Language } from '../data/catalogData';
import { TeamMemberRow } from '../lib/siteLists';
import { PhotoField } from './PhotoField';

/**
 * Admin → Team (Phase 6): the team biography manager.
 *
 * Add/remove/edit real team members in public.team_members — name,
 * role, photo and biography in both languages, display order and an
 * active flag. The public team section renders only active members
 * and renders nothing at all while the table is empty: no sample or
 * fabricated biographies (the old sample members were deleted in
 * Phase 6). New members start inactive until their details are ready.
 */

const inputCls =
  'w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none';
const labelCls = 'text-[var(--asa-muted)] block mb-1 text-[11px]';

type DraftRow = TeamMemberRow & { isNew?: boolean };

export const AdminTeamSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const { t } = useLocalization();
  const isFa = lang === 'fa';

  const [rows, setRows] = useState<DraftRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select(
          'id, name_fa, name_en, role_fa, role_en, bio_fa, bio_en, photo_url, sort_order, is_active, updated_at'
        )
        .order('sort_order', { ascending: true });
      if (error) throw error;
      setRows((data as TeamMemberRow[]) ?? []);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const flash = (kind: 'success' | 'error', text: string) => {
    setNotice({ kind, text });
    setTimeout(() => setNotice(null), 3200);
  };

  const items = [...rows].sort((a, b) => a.sort_order - b.sort_order);

  const patchRow = (id: string, patch: Partial<DraftRow>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const addMember = () => {
    const maxSort = items.reduce((m, r) => Math.max(m, r.sort_order), 0);
    setRows((prev) => [
      ...prev,
      {
        id: `new-${Date.now()}`,
        isNew: true,
        name_fa: '',
        name_en: '',
        role_fa: '',
        role_en: '',
        bio_fa: '',
        bio_en: '',
        photo_url: '',
        sort_order: maxSort + 1,
        is_active: false,
        updated_at: new Date().toISOString(),
      },
    ]);
  };

  const saveRow = async (row: DraftRow) => {
    setSavingId(row.id);
    const payload = {
      name_fa: row.name_fa,
      name_en: row.name_en,
      role_fa: row.role_fa,
      role_en: row.role_en,
      bio_fa: row.bio_fa,
      bio_en: row.bio_en,
      photo_url: row.photo_url,
      sort_order: row.sort_order,
      is_active: row.is_active,
      updated_at: new Date().toISOString(),
    };
    try {
      if (row.isNew) {
        const { data, error } = await supabase
          .from('team_members')
          .insert(payload)
          .select('id')
          .single();
        if (error) throw error;
        patchRow(row.id, { id: (data as { id: string }).id, isNew: false });
      } else {
        const { error } = await supabase
          .from('team_members')
          .update(payload)
          .eq('id', row.id);
        if (error) throw error;
      }
      flash('success', t('admin.team.saved'));
    } catch {
      flash('error', t('admin.team.saveError'));
    } finally {
      setSavingId(null);
    }
  };

  const deleteRow = async (row: DraftRow) => {
    if (!window.confirm(t('admin.team.deleteConfirm'))) return;
    if (row.isNew) {
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      return;
    }
    const { error } = await supabase
      .from('team_members')
      .delete()
      .eq('id', row.id);
    if (error) {
      flash('error', t('admin.team.saveError'));
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== row.id));
    flash('success', t('admin.team.deleted'));
  };

  const move = async (index: number, dir: -1 | 1) => {
    const other = items[index + dir];
    const row = items[index];
    if (!other || !row || row.isNew || other.isNew) return;
    const a = row.sort_order;
    const b = other.sort_order;
    patchRow(row.id, { sort_order: b });
    patchRow(other.id, { sort_order: a });
    const [r1, r2] = await Promise.all([
      supabase.from('team_members').update({ sort_order: b }).eq('id', row.id),
      supabase
        .from('team_members')
        .update({ sort_order: a })
        .eq('id', other.id),
    ]);
    if (r1.error || r2.error) {
      flash('error', t('admin.team.saveError'));
      void loadAll();
    }
  };

  const fieldPair = (
    row: DraftRow,
    field: 'name' | 'role' | 'bio',
    multiline: boolean
  ) => {
    const label = t(`admin.team.${field}`);
    const faKey = `${field}_fa` as const;
    const enKey = `${field}_en` as const;
    const render = (
      dir: 'rtl' | 'ltr',
      value: string | null,
      onChange: (v: string) => void
    ) =>
      multiline ? (
        <textarea
          rows={4}
          dir={dir}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputCls} resize-none`}
        />
      ) : (
        <input
          type="text"
          dir={dir}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className={inputCls}
        />
      );
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>
            {label} — {t('admin.team.fa')}
          </label>
          {render('rtl', row[faKey], (v) => patchRow(row.id, { [faKey]: v }))}
        </div>
        <div>
          <label className={labelCls}>
            {label} — {t('admin.team.en')}
          </label>
          {render('ltr', row[enKey], (v) => patchRow(row.id, { [enKey]: v }))}
        </div>
      </div>
    );
  };

  const guideItems = [
    t('admin.team.guide.real'),
    t('admin.team.guide.photo'),
    t('admin.team.guide.active'),
    t('admin.team.guide.empty'),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl text-[var(--asa-gold)] flex items-center gap-2">
            <Users className="w-5 h-5" />
            <span>{t('admin.team.title')}</span>
          </h3>
          <p className="text-xs text-[var(--asa-muted)] mt-1.5 leading-relaxed max-w-2xl">
            {t('admin.team.subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="px-3 py-2 text-xs bg-[var(--asa-bg)] border border-white/15 hover:border-[var(--asa-gold)] text-[var(--asa-ink)] flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-[var(--asa-gold)] ${loading ? 'animate-spin' : ''}`}
          />
          <span>{t('admin.team.retry')}</span>
        </button>
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 text-xs flex items-center gap-2 border ${
            notice.kind === 'success'
              ? 'bg-[var(--asa-green-deep)]/40 border-[var(--asa-green-mid)] text-[var(--asa-ink)]'
              : 'bg-[var(--asa-danger-bg)]/40 border-[#C85A5A] text-[var(--asa-ink)]'
          }`}
        >
          {notice.kind === 'success' ? (
            <Check className="w-4 h-4 text-[var(--asa-gold)] shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[#C85A5A] shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="bg-[var(--asa-surface)] border border-[var(--asa-green-mid)]/50 p-5">
        <h4 className="text-sm font-semibold text-[var(--asa-green-bright)] flex items-center gap-2 mb-3">
          <Info className="w-4 h-4" />
          <span>{t('admin.team.guide.title')}</span>
        </h4>
        <ul className="space-y-2">
          {guideItems.map((item, i) => (
            <li
              key={i}
              className="text-xs text-[var(--asa-ink)]/85 leading-relaxed flex items-start gap-2"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--asa-gold)] shrink-0 mt-1.5" />
              <span>{item}</span>
            </li>
            ))}
        </ul>
      </div>

      {loading ? (
        <div className="bg-[var(--asa-surface)] border border-white/10 p-8 text-center text-xs text-[var(--asa-muted)]">
          {t('admin.team.loading')}
        </div>
      ) : loadFailed ? (
        <div className="bg-[var(--asa-surface)] border border-[#C85A5A]/60 p-8 text-center space-y-3">
          <p className="text-xs text-[var(--asa-ink)]">{t('admin.team.loadError')}</p>
          <button
            type="button"
            onClick={loadAll}
            className="px-4 py-2 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-xs font-semibold cursor-pointer"
          >
            {t('admin.team.retry')}
          </button>
        </div>
      ) : (
        <>
          {items.length === 0 && (
            <div className="bg-[var(--asa-surface)] border border-white/10 p-8 text-center text-xs text-[var(--asa-muted)] leading-relaxed">
              {t('admin.team.empty')}
            </div>
          )}

          {items.map((row, index) => (
            <div
              key={row.id}
              className={`bg-[var(--asa-surface)] border border-white/10 p-4 space-y-3 ${
                row.is_active ? '' : 'opacity-75'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[var(--asa-ink)]">
                  {(isFa ? row.name_fa : row.name_en)?.trim() ||
                    t('admin.team.untitled')}
                </span>
                {row.isNew && (
                  <span className="text-[10px] px-2 py-0.5 border border-[var(--asa-gold)]/50 text-[var(--asa-gold)]">
                    {t('admin.team.newBadge')}
                  </span>
                )}
                {!row.is_active && (
                  <span className="text-[10px] px-2 py-0.5 border border-white/20 text-[var(--asa-muted)]">
                    {t('admin.team.inactiveBadge')}
                  </span>
                )}
                <span className="ms-auto flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={t('admin.team.moveUp')}
                    disabled={index === 0 || row.isNew}
                    onClick={() => move(index, -1)}
                    className="p-1.5 border border-white/15 hover:border-[var(--asa-gold)] text-[var(--asa-muted)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={t('admin.team.moveDown')}
                    disabled={index === items.length - 1 || row.isNew}
                    onClick={() => move(index, 1)}
                    className="p-1.5 border border-white/15 hover:border-[var(--asa-gold)] text-[var(--asa-muted)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </span>
              </div>

              {fieldPair(row, 'name', false)}
              {fieldPair(row, 'role', false)}
              <PhotoField
                label={t('admin.team.photo')}
                value={row.photo_url ?? ''}
                onChange={(url) => patchRow(row.id, { photo_url: url })}
              />
              {fieldPair(row, 'bio', true)}

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="flex items-center gap-2 text-xs text-[var(--asa-ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={row.is_active}
                    onChange={(e) =>
                      patchRow(row.id, { is_active: e.target.checked })
                    }
                    className="accent-[var(--asa-gold)]"
                  />
                  <span>{t('admin.team.active')}</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-[var(--asa-muted)]">
                  <span>{t('admin.team.sortOrder')}</span>
                  <input
                    type="number"
                    value={row.sort_order}
                    onChange={(e) =>
                      patchRow(row.id, {
                        sort_order: Number(e.target.value) || 0,
                      })
                    }
                    className="w-20 bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-2 py-1.5 text-xs text-[var(--asa-ink)] outline-none"
                  />
                </label>
                <span className="ms-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => deleteRow(row)}
                    className="px-3 py-2 text-xs bg-[var(--asa-bg)] border border-white/15 hover:border-[#C85A5A] text-[var(--asa-muted)] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t('admin.team.delete')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingId === row.id}
                    onClick={() => saveRow(row)}
                    className="px-4 py-2 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] disabled:opacity-50 text-[var(--asa-on-gold)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>
                      {savingId === row.id
                        ? t('admin.team.saving')
                        : t('admin.team.save')}
                    </span>
                  </button>
                </span>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addMember}
            className="px-4 py-2.5 text-xs font-semibold bg-[var(--asa-bg)] border border-dashed border-[var(--asa-gold)]/60 hover:border-[var(--asa-gold)] text-[var(--asa-gold)] flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('admin.team.add')}</span>
          </button>
        </>
      )}
    </div>
  );
};
