import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ListOrdered,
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
import {
  LIST_COLLECTIONS,
  ListCollection,
  SiteListItemRow,
} from '../lib/siteLists';
import { PhotoField } from './PhotoField';

/**
 * Admin → Lists (Phase 6): the repeatable-list CMS.
 *
 * One editor for every repeatable homepage list in
 * public.site_list_items — capabilities, why-ASA advantages, the four
 * steps, for-whom cards, testimonials and FAQ. Each item is bilingual
 * with a display order and an active flag; saving publishes it on the
 * next page load, deactivating hides it without deleting, and the
 * public site falls back to its built-in defaults when a collection
 * has no active items (testimonials simply stay hidden while empty —
 * only real, consented family quotes may be published there).
 */

interface CollectionConfig {
  body: boolean;
  extra: boolean;
  photo: boolean;
  link: boolean;
}

const COLLECTION_CONFIG: Record<ListCollection, CollectionConfig> = {
  capabilities: { body: false, extra: false, photo: false, link: false },
  advantages: { body: true, extra: false, photo: false, link: false },
  steps: { body: true, extra: false, photo: false, link: false },
  forwhom: { body: true, extra: false, photo: false, link: true },
  testimonials: { body: true, extra: true, photo: true, link: false },
  faq: { body: true, extra: false, photo: false, link: false },
};

const inputCls =
  'w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none';
const labelCls = 'text-[var(--asa-muted)] block mb-1 text-[11px]';

type DraftRow = SiteListItemRow & { isNew?: boolean };

export const AdminListsSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const { t } = useLocalization();
  const isFa = lang === 'fa';

  const [rows, setRows] = useState<DraftRow[]>([]);
  const [collection, setCollection] = useState<ListCollection>('capabilities');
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
        .from('site_list_items')
        .select(
          'id, collection, title_fa, title_en, body_fa, body_en, extra_fa, extra_en, photo_url, link_slug, sort_order, is_active, updated_at'
        )
        .order('collection', { ascending: true })
        .order('sort_order', { ascending: true });
      if (error) throw error;
      setRows((data as SiteListItemRow[]) ?? []);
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

  const items = useMemo(
    () =>
      rows
        .filter((r) => r.collection === collection)
        .sort((a, b) => a.sort_order - b.sort_order),
    [rows, collection]
  );
  const config = COLLECTION_CONFIG[collection];

  const patchRow = (id: string, patch: Partial<DraftRow>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const addItem = () => {
    const maxSort = items.reduce((m, r) => Math.max(m, r.sort_order), 0);
    const draft: DraftRow = {
      id: `new-${Date.now()}`,
      isNew: true,
      collection,
      title_fa: '',
      title_en: '',
      body_fa: '',
      body_en: '',
      extra_fa: '',
      extra_en: '',
      photo_url: '',
      link_slug: '',
      sort_order: maxSort + 1,
      // New items start inactive so nothing half-written goes public;
      // the admin activates when both languages are ready.
      is_active: false,
      updated_at: new Date().toISOString(),
    };
    setRows((prev) => [...prev, draft]);
  };

  const saveRow = async (row: DraftRow) => {
    setSavingId(row.id);
    const payload = {
      collection: row.collection,
      title_fa: row.title_fa,
      title_en: row.title_en,
      body_fa: row.body_fa,
      body_en: row.body_en,
      extra_fa: row.extra_fa,
      extra_en: row.extra_en,
      photo_url: row.photo_url,
      link_slug: row.link_slug,
      sort_order: row.sort_order,
      is_active: row.is_active,
      updated_at: new Date().toISOString(),
    };
    try {
      if (row.isNew) {
        const { data, error } = await supabase
          .from('site_list_items')
          .insert(payload)
          .select('id')
          .single();
        if (error) throw error;
        patchRow(row.id, { id: (data as { id: string }).id, isNew: false });
      } else {
        const { error } = await supabase
          .from('site_list_items')
          .update(payload)
          .eq('id', row.id);
        if (error) throw error;
      }
      flash('success', t('admin.lists.saved'));
    } catch {
      flash('error', t('admin.lists.saveError'));
    } finally {
      setSavingId(null);
    }
  };

  const deleteRow = async (row: DraftRow) => {
    if (!window.confirm(t('admin.lists.deleteConfirm'))) return;
    if (row.isNew) {
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      return;
    }
    const { error } = await supabase
      .from('site_list_items')
      .delete()
      .eq('id', row.id);
    if (error) {
      flash('error', t('admin.lists.saveError'));
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== row.id));
    flash('success', t('admin.lists.deleted'));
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
      supabase
        .from('site_list_items')
        .update({ sort_order: b })
        .eq('id', row.id),
      supabase
        .from('site_list_items')
        .update({ sort_order: a })
        .eq('id', other.id),
    ]);
    if (r1.error || r2.error) {
      flash('error', t('admin.lists.saveError'));
      void loadAll();
    }
  };

  const fieldPair = (
    row: DraftRow,
    field: 'title' | 'body' | 'extra',
    multiline: boolean
  ) => {
    const label = t(`admin.lists.collections.${collection}.${field}`);
    const faKey = `${field}_fa` as const;
    const enKey = `${field}_en` as const;
    const render = (
      dir: 'rtl' | 'ltr',
      value: string | null,
      onChange: (v: string) => void
    ) =>
      multiline ? (
        <textarea
          rows={3}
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
            {label} — {t('admin.lists.fa')}
          </label>
          {render('rtl', row[faKey], (v) => patchRow(row.id, { [faKey]: v }))}
        </div>
        <div>
          <label className={labelCls}>
            {label} — {t('admin.lists.en')}
          </label>
          {render('ltr', row[enKey], (v) => patchRow(row.id, { [enKey]: v }))}
        </div>
      </div>
    );
  };

  const guideItems = [
    t('admin.lists.guide.collections'),
    t('admin.lists.guide.active'),
    t('admin.lists.guide.order'),
    t('admin.lists.guide.testimonials'),
    t('admin.lists.guide.fallback'),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl text-[var(--asa-gold)] flex items-center gap-2">
            <ListOrdered className="w-5 h-5" />
            <span>{t('admin.lists.title')}</span>
          </h3>
          <p className="text-xs text-[var(--asa-muted)] mt-1.5 leading-relaxed max-w-2xl">
            {t('admin.lists.subtitle')}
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
          <span>{t('admin.lists.retry')}</span>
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

      {/* Simple bilingual admin guide */}
      <div className="bg-[var(--asa-surface)] border border-[var(--asa-green-mid)]/50 p-5">
        <h4 className="text-sm font-semibold text-[var(--asa-green-bright)] flex items-center gap-2 mb-3">
          <Info className="w-4 h-4" />
          <span>{t('admin.lists.guide.title')}</span>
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

      {/* Collection selector */}
      <div className="flex flex-wrap gap-1.5">
        {LIST_COLLECTIONS.map((c) => {
          const active = c === collection;
          const count = rows.filter((r) => r.collection === c).length;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCollection(c)}
              className={`px-3 py-2 text-xs font-medium border transition-all cursor-pointer ${
                active
                  ? 'bg-[var(--asa-gold)] text-[var(--asa-on-gold)] border-[var(--asa-gold)] font-semibold'
                  : 'bg-[var(--asa-surface)] text-[var(--asa-muted)] border-white/10 hover:text-[var(--asa-ink)] hover:border-[var(--asa-gold)]/45'
              }`}
            >
              {t(`admin.lists.collections.${c}.label`)} ({count})
            </button>
          );
        })}
      </div>
      <p className="text-xs text-[var(--asa-muted)] leading-relaxed -mt-3">
        {t(`admin.lists.collections.${collection}.hint`)}
      </p>

      {loading ? (
        <div className="bg-[var(--asa-surface)] border border-white/10 p-8 text-center text-xs text-[var(--asa-muted)]">
          {t('admin.lists.loading')}
        </div>
      ) : loadFailed ? (
        <div className="bg-[var(--asa-surface)] border border-[#C85A5A]/60 p-8 text-center space-y-3">
          <p className="text-xs text-[var(--asa-ink)]">{t('admin.lists.loadError')}</p>
          <button
            type="button"
            onClick={loadAll}
            className="px-4 py-2 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-xs font-semibold cursor-pointer"
          >
            {t('admin.lists.retry')}
          </button>
        </div>
      ) : (
        <>
          {items.length === 0 && (
            <div className="bg-[var(--asa-surface)] border border-white/10 p-8 text-center text-xs text-[var(--asa-muted)] leading-relaxed">
              {collection === 'testimonials'
                ? t('admin.lists.emptyTestimonials')
                : t('admin.lists.empty')}
            </div>
          )}

          {items.map((row, index) => (
            <div
              key={row.id}
              className={`bg-[var(--asa-surface)] border p-4 space-y-3 ${
                row.is_active ? 'border-white/10' : 'border-white/10 opacity-75'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[var(--asa-ink)]">
                  {(isFa ? row.title_fa : row.title_en)?.trim() ||
                    t('admin.lists.untitled')}
                </span>
                {row.isNew && (
                  <span className="text-[10px] px-2 py-0.5 border border-[var(--asa-gold)]/50 text-[var(--asa-gold)]">
                    {t('admin.lists.newBadge')}
                  </span>
                )}
                {!row.is_active && (
                  <span className="text-[10px] px-2 py-0.5 border border-white/20 text-[var(--asa-muted)]">
                    {t('admin.lists.inactiveBadge')}
                  </span>
                )}
                <span className="ms-auto flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={t('admin.lists.moveUp')}
                    disabled={index === 0 || row.isNew}
                    onClick={() => move(index, -1)}
                    className="p-1.5 border border-white/15 hover:border-[var(--asa-gold)] text-[var(--asa-muted)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={t('admin.lists.moveDown')}
                    disabled={index === items.length - 1 || row.isNew}
                    onClick={() => move(index, 1)}
                    className="p-1.5 border border-white/15 hover:border-[var(--asa-gold)] text-[var(--asa-muted)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </span>
              </div>

              {fieldPair(row, 'title', collection === 'testimonials' ? false : false)}
              {config.body && fieldPair(row, 'body', true)}
              {config.extra && fieldPair(row, 'extra', false)}
              {config.photo && (
                <PhotoField
                  label={t('admin.lists.photo')}
                  value={row.photo_url ?? ''}
                  onChange={(url) => patchRow(row.id, { photo_url: url })}
                />
              )}
              {config.link && (
                <div className="max-w-xs">
                  <label className={labelCls}>{t('admin.lists.linkSlug')}</label>
                  <select
                    value={row.link_slug ?? ''}
                    onChange={(e) =>
                      patchRow(row.id, { link_slug: e.target.value })
                    }
                    className={inputCls}
                  >
                    <option value="">{t('admin.lists.linkNone')}</option>
                    <option value="hamrah">آسا همراه · Asa Hamrah</option>
                    <option value="ghaza">آسا غذا · Asa Ghaza</option>
                    <option value="salamat">آسا سلامت · Asa Salamat</option>
                    <option value="neshat">آسا نشاط · Asa Neshat</option>
                    <option value="khaneh">آسا خانه · Asa Khaneh</option>
                    <option value="gozaresh">آسا گزارش · Asa Gozaresh</option>
                  </select>
                </div>
              )}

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
                  <span>{t('admin.lists.active')}</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-[var(--asa-muted)]">
                  <span>{t('admin.lists.sortOrder')}</span>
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
                    <span>{t('admin.lists.delete')}</span>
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
                        ? t('admin.lists.saving')
                        : t('admin.lists.save')}
                    </span>
                  </button>
                </span>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addItem}
            className="px-4 py-2.5 text-xs font-semibold bg-[var(--asa-bg)] border border-dashed border-[var(--asa-gold)]/60 hover:border-[var(--asa-gold)] text-[var(--asa-gold)] flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('admin.lists.add')}</span>
          </button>
        </>
      )}
    </div>
  );
};
