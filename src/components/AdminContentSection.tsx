import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Save,
  RefreshCw,
  Check,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLocalization } from '../i18n/LocalizationContext';
import { Language } from '../data/catalogData';

/**
 * Admin → Site Content (CMS step 1)
 *
 * Live editor for public.site_content: the homepage copy the public
 * site reads through useSiteContent (hero, section headings, CTAs).
 * Rows are grouped by their `section` value; saving a row writes it
 * straight to Supabase and the change is public on the next page load.
 * Saving an empty value restores the site's built-in default text,
 * because the public hook treats empty values as "not set".
 */

interface DbContentRow {
  key: string;
  section: string;
  label_fa: string | null;
  label_en: string | null;
  value_fa: string | null;
  value_en: string | null;
  multiline: boolean;
  updated_at: string;
}

const inputCls =
  'w-full bg-[#0D0F0E] border border-white/15 focus:border-[#C8A96A] px-3 py-2 text-xs text-[#F5F2EB] outline-none';
const labelCls = 'text-[#9E988E] block mb-1 text-[11px]';

export const AdminContentSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const { t } = useLocalization();
  const isFa = lang === 'fa';

  const [rows, setRows] = useState<DbContentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const { data, error } = await supabase
        .from('site_content')
        .select(
          'key, section, label_fa, label_en, value_fa, value_en, multiline, updated_at'
        )
        .order('section', { ascending: true })
        .order('key', { ascending: true });
      if (error) throw error;
      setRows((data as DbContentRow[]) ?? []);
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

  const patchRow = (key: string, patch: Partial<DbContentRow>) =>
    setRows((prev) =>
      prev.map((r) => (r.key === key ? { ...r, ...patch } : r))
    );

  const saveRow = async (row: DbContentRow) => {
    setSavingKey(row.key);
    const { error } = await supabase
      .from('site_content')
      .update({
        value_fa: row.value_fa,
        value_en: row.value_en,
        updated_at: new Date().toISOString(),
      })
      .eq('key', row.key);
    setSavingKey(null);
    flash(
      error ? 'error' : 'success',
      error ? t('admin.content.saveError') : t('admin.content.saved')
    );
  };

  // Group rows by section, preserving the alphabetical section order
  // produced by the query (brand → coverage → faq → hero → ...).
  const groups = useMemo(() => {
    const map = new Map<string, DbContentRow[]>();
    for (const row of rows) {
      const list = map.get(row.section) ?? [];
      list.push(row);
      map.set(row.section, list);
    }
    return Array.from(map.entries());
  }, [rows]);

  const sectionLabel = (section: string) => {
    const key = `admin.content.sections.${section}`;
    const label = t(key);
    // t() returns the key itself when the entry is missing — fall back
    // to the raw section name for any future section not yet localised.
    return label === key ? section : label;
  };

  const guidanceItems = [
    t('admin.content.guidance.live'),
    t('admin.content.guidance.fallback'),
    t('admin.content.guidance.structure'),
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl text-[#C8A96A] flex items-center gap-2">
            <FileText className="w-5 h-5" />
            <span>{t('admin.content.title')}</span>
          </h3>
          <p className="text-xs text-[#9E988E] mt-1.5 leading-relaxed max-w-2xl">
            {t('admin.content.subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="px-3 py-2 text-xs bg-[#0D0F0E] border border-white/15 hover:border-[#C8A96A] text-[#F5F2EB] flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-[#C8A96A] ${loading ? 'animate-spin' : ''}`}
          />
          <span>{t('admin.content.retry')}</span>
        </button>
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 text-xs flex items-center gap-2 border ${
            notice.kind === 'success'
              ? 'bg-[#2E5A44]/40 border-[#3E7B5E] text-[#F5F2EB]'
              : 'bg-[#5A2E2E]/40 border-[#C85A5A] text-[#F5F2EB]'
          }`}
        >
          {notice.kind === 'success' ? (
            <Check className="w-4 h-4 text-[#C8A96A] shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[#C85A5A] shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Guidance */}
      <div className="bg-[#151816] border border-[#3E7B5E]/50 p-5">
        <h4 className="text-sm font-semibold text-[#8FE3B8] flex items-center gap-2 mb-3">
          <Info className="w-4 h-4" />
          <span>{t('admin.content.guidance.title')}</span>
        </h4>
        <ul className="space-y-2">
          {guidanceItems.map((item, i) => (
            <li
              key={i}
              className="text-xs text-[#F5F2EB]/85 leading-relaxed flex items-start gap-2"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#C8A96A] shrink-0 mt-1.5" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {loading ? (
        <div className="bg-[#151816] border border-white/10 p-8 text-center text-xs text-[#9E988E]">
          {t('admin.content.loading')}
        </div>
      ) : loadFailed ? (
        <div className="bg-[#151816] border border-[#C85A5A]/60 p-8 text-center space-y-3">
          <p className="text-xs text-[#F5F2EB]">{t('admin.content.loadError')}</p>
          <button
            type="button"
            onClick={loadAll}
            className="px-4 py-2 bg-[#C8A96A] hover:bg-[#DFC48D] text-[#0D0F0E] text-xs font-semibold cursor-pointer"
          >
            {t('admin.content.retry')}
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="bg-[#151816] border border-white/10 p-8 text-center space-y-2">
          <p className="text-xs text-[#F5F2EB]">{t('admin.content.empty')}</p>
          <p className="text-[11px] text-[#9E988E] leading-relaxed">
            {t('admin.content.emptyHint')}
          </p>
        </div>
      ) : (
        groups.map(([section, sectionRows]) => (
          <div key={section} className="space-y-4">
            <h4 className="font-serif text-lg text-[#F5F2EB]">
              {sectionLabel(section)}
            </h4>

            {sectionRows.map((row) => (
              <div
                key={row.key}
                className="bg-[#151816] border border-white/10 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F5F2EB]">
                    {(isFa ? row.label_fa : row.label_en) || row.key}
                  </span>
                  <span className="text-[10px] font-mono text-[#9E988E]">
                    {row.key}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>{t('admin.content.valueFa')}</label>
                    {row.multiline ? (
                      <textarea
                        rows={3}
                        dir="rtl"
                        value={row.value_fa ?? ''}
                        onChange={(e) =>
                          patchRow(row.key, { value_fa: e.target.value })
                        }
                        className={`${inputCls} resize-none`}
                      />
                    ) : (
                      <input
                        type="text"
                        dir="rtl"
                        value={row.value_fa ?? ''}
                        onChange={(e) =>
                          patchRow(row.key, { value_fa: e.target.value })
                        }
                        className={inputCls}
                      />
                    )}
                  </div>
                  <div>
                    <label className={labelCls}>{t('admin.content.valueEn')}</label>
                    {row.multiline ? (
                      <textarea
                        rows={3}
                        dir="ltr"
                        value={row.value_en ?? ''}
                        onChange={(e) =>
                          patchRow(row.key, { value_en: e.target.value })
                        }
                        className={`${inputCls} resize-none`}
                      />
                    ) : (
                      <input
                        type="text"
                        dir="ltr"
                        value={row.value_en ?? ''}
                        onChange={(e) =>
                          patchRow(row.key, { value_en: e.target.value })
                        }
                        className={inputCls}
                      />
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={savingKey === row.key}
                    onClick={() => saveRow(row)}
                    className="px-4 py-2 bg-[#C8A96A] hover:bg-[#DFC48D] disabled:opacity-50 text-[#0D0F0E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>
                      {savingKey === row.key
                        ? t('admin.content.saving')
                        : t('admin.content.save')}
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))
      )}
    </div>
  );
};
