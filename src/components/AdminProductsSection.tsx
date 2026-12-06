import React, { useCallback, useEffect, useState } from 'react';
import {
  Save,
  Plus,
  RefreshCw,
  Check,
  AlertTriangle,
  Info,
  Power,
  ShoppingBag,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLocalization } from '../i18n/LocalizationContext';
import {
  GROCERY_CATEGORIES,
  GROCERY_CAT_FA,
  GroceryCategory,
  Language,
} from '../data/catalogData';
import type { DbProduct } from '../lib/useLiveProducts';

/**
 * Admin → Products (Phase B, Khoraak)
 *
 * Live manager for public.products — the ASA-operated supermarket
 * catalogue. ASA has no partner stores: ASA buys at the market, so
 * approx_price_toman is an approximate market price in Toman and the
 * receipt photo is what proves the price actually paid (0% markup).
 * Active rows are public immediately; the public supermarket merges
 * each row over the built-in catalogue entry with the same slug, and
 * falls back to the built-in catalogue entirely when this table is
 * empty or unreachable.
 */

const PRODUCT_CATEGORIES = GROCERY_CATEGORIES.filter(
  (c) => c.name !== 'All Provisions'
).map((c) => c.name) as Exclude<GroceryCategory, 'All Provisions'>[];

const inputCls =
  'w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none';
const labelCls = 'text-[var(--asa-muted)] block mb-1 text-[11px]';

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

export const AdminProductsSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const { t } = useLocalization();
  const isFa = lang === 'fa';

  const [products, setProducts] = useState<DbProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const [newProd, setNewProd] = useState({
    slug: '',
    name_fa: '',
    name_en: '',
    category: PRODUCT_CATEGORIES[0] as string,
    unit: '',
    approx_price_toman: '',
    sort: '250',
  });
  const [adding, setAdding] = useState(false);

  const fmtToman = useCallback(
    (n: number) =>
      isFa
        ? Math.round(n).toLocaleString('fa-IR')
        : Math.round(n).toLocaleString('en-US'),
    [isFa]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const { data, error } = await supabase
        .from('products')
        .select(
          'id, slug, name_fa, name_en, category, unit, approx_price_toman, photo_url, active, sort'
        )
        .order('sort', { ascending: true });
      if (error) throw error;
      setProducts((data as DbProduct[]) ?? []);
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

  const patchProduct = (id: string, patch: Partial<DbProduct>) =>
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );

  const saveProduct = async (prod: DbProduct) => {
    setSavingId(prod.id);
    const { error } = await supabase
      .from('products')
      .update({
        name_fa: prod.name_fa,
        name_en: prod.name_en,
        category: prod.category,
        unit: prod.unit,
        approx_price_toman: prod.approx_price_toman,
        photo_url: prod.photo_url,
        sort: prod.sort ?? 0,
        active: prod.active,
      })
      .eq('id', prod.id);
    setSavingId(null);
    flash(
      error ? 'error' : 'success',
      error ? t('admin.products.saveError') : t('admin.products.saved')
    );
  };

  const toggleProductActive = async (prod: DbProduct) => {
    const next = !prod.active;
    setSavingId(prod.id);
    const { error } = await supabase
      .from('products')
      .update({ active: next })
      .eq('id', prod.id);
    setSavingId(null);
    if (error) {
      flash('error', t('admin.products.saveError'));
    } else {
      patchProduct(prod.id, { active: next });
      flash('success', t('admin.products.saved'));
    }
  };

  const addProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug =
      slugify(newProd.slug) || slugify(newProd.name_en) || `item-${Date.now()}`;
    if (!newProd.name_fa.trim() || !newProd.name_en.trim()) {
      flash('error', t('admin.products.addError'));
      return;
    }
    setAdding(true);
    const { data, error } = await supabase
      .from('products')
      .insert({
        slug,
        name_fa: newProd.name_fa.trim(),
        name_en: newProd.name_en.trim(),
        category: newProd.category,
        unit: newProd.unit.trim() || null,
        approx_price_toman:
          newProd.approx_price_toman === ''
            ? null
            : Math.max(0, Number(newProd.approx_price_toman) || 0),
        sort: Math.max(0, Number(newProd.sort) || 0),
        active: true,
      })
      .select(
        'id, slug, name_fa, name_en, category, unit, approx_price_toman, photo_url, active, sort'
      )
      .single();
    setAdding(false);
    if (error || !data) {
      flash('error', t('admin.products.addError'));
      return;
    }
    setProducts((prev) =>
      [...prev, data as DbProduct].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    );
    setNewProd({
      slug: '',
      name_fa: '',
      name_en: '',
      category: newProd.category,
      unit: '',
      approx_price_toman: '',
      sort: String((Number(newProd.sort) || 0) + 10),
    });
    flash('success', t('admin.products.added'));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl text-[var(--asa-gold)] flex items-center gap-2">
            <ShoppingBag className="w-5 h-5" />
            <span>{t('admin.products.title')}</span>
          </h3>
          <p className="text-xs text-[var(--asa-muted)] mt-1.5 leading-relaxed max-w-2xl">
            {t('admin.products.subtitle')}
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
          <span>{t('admin.products.retry')}</span>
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

      {/* Guidance */}
      <div className="bg-[var(--asa-surface)] border border-[var(--asa-green-mid)]/50 p-5">
        <h4 className="text-sm font-semibold text-[var(--asa-green-bright)] flex items-center gap-2 mb-3">
          <Info className="w-4 h-4" />
          <span>{t('admin.products.guidanceTitle')}</span>
        </h4>
        <ul className="space-y-2">
          {[1, 2, 3].map((i) => (
            <li
              key={i}
              className="text-xs text-[var(--asa-ink)]/85 leading-relaxed flex items-start gap-2"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--asa-gold)] shrink-0 mt-1.5" />
              <span>{t(`admin.products.guidance${i}`)}</span>
            </li>
          ))}
        </ul>
      </div>

      {loading ? (
        <div className="bg-[var(--asa-surface)] border border-white/10 p-8 text-center text-xs text-[var(--asa-muted)]">
          {t('admin.products.loading')}
        </div>
      ) : loadFailed ? (
        <div className="bg-[var(--asa-surface)] border border-[#C85A5A]/60 p-8 text-center space-y-3">
          <p className="text-xs text-[var(--asa-ink)]">{t('admin.products.loadError')}</p>
          <button
            type="button"
            onClick={loadAll}
            className="px-4 py-2 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-xs font-semibold cursor-pointer"
          >
            {t('admin.products.retry')}
          </button>
        </div>
      ) : (
        <>
          {products.length === 0 && (
            <p className="text-xs text-[var(--asa-muted)] bg-[var(--asa-surface)] border border-white/10 p-4">
              {t('admin.products.empty')}
            </p>
          )}

          {products.map((prod) => (
            <div
              key={prod.id}
              className={`bg-[var(--asa-surface)] border p-4 space-y-3 ${
                prod.active ? 'border-[var(--asa-gold)]/45' : 'border-white/10 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 border ${
                    prod.active
                      ? 'bg-[var(--asa-green-deep)]/40 border-[var(--asa-green-mid)] text-[var(--asa-green-bright)]'
                      : 'bg-[var(--asa-bg)] border-white/15 text-[var(--asa-muted)]'
                  }`}
                >
                  {prod.active
                    ? t('admin.products.active')
                    : t('admin.products.inactive')}
                </span>
                <span className="text-[10px] font-mono text-[var(--asa-muted)]">
                  {prod.slug ?? prod.id}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>{t('admin.products.nameFa')}</label>
                  <input
                    type="text"
                    dir="rtl"
                    value={prod.name_fa}
                    onChange={(e) =>
                      patchProduct(prod.id, { name_fa: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t('admin.products.nameEn')}</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={prod.name_en}
                    onChange={(e) =>
                      patchProduct(prod.id, { name_en: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t('admin.products.category')}</label>
                  <select
                    value={prod.category ?? PRODUCT_CATEGORIES[0]}
                    onChange={(e) =>
                      patchProduct(prod.id, { category: e.target.value })
                    }
                    className={inputCls}
                  >
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {isFa ? GROCERY_CAT_FA[cat] : cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{t('admin.products.unit')}</label>
                  <input
                    type="text"
                    value={prod.unit ?? ''}
                    onChange={(e) =>
                      patchProduct(prod.id, { unit: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>{t('admin.products.price')}</label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      dir="ltr"
                      value={prod.approx_price_toman ?? ''}
                      onChange={(e) =>
                        patchProduct(prod.id, {
                          approx_price_toman:
                            e.target.value === ''
                              ? null
                              : Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t('admin.products.sort')}</label>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      dir="ltr"
                      value={prod.sort ?? 0}
                      onChange={(e) =>
                        patchProduct(prod.id, {
                          sort: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>{t('admin.products.photoUrl')}</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={prod.photo_url ?? ''}
                    onChange={(e) =>
                      patchProduct(prod.id, {
                        photo_url: e.target.value === '' ? null : e.target.value,
                      })
                    }
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={savingId === prod.id}
                  onClick={() => saveProduct(prod)}
                  className="px-4 py-2 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] disabled:opacity-50 text-[var(--asa-on-gold)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {savingId === prod.id
                      ? t('admin.products.saving')
                      : t('admin.products.save')}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={savingId === prod.id}
                  onClick={() => toggleProductActive(prod)}
                  className="px-3 py-2 bg-[var(--asa-bg)] border border-white/15 hover:border-[var(--asa-gold)] disabled:opacity-50 text-xs text-[var(--asa-ink)] flex items-center gap-1.5 cursor-pointer"
                >
                  <Power className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
                  <span>
                    {prod.active
                      ? t('admin.products.deactivate')
                      : t('admin.products.activate')}
                  </span>
                </button>
                {prod.approx_price_toman != null && (
                  <span className="ms-auto font-mono text-sm text-[var(--asa-gold)] font-bold">
                    {fmtToman(Number(prod.approx_price_toman))}{' '}
                    {t('admin.products.toman')}
                  </span>
                )}
              </div>
            </div>
          ))}

          {/* Add product */}
          <form
            onSubmit={addProduct}
            className="bg-[var(--asa-surface)] border border-dashed border-[var(--asa-gold)]/50 p-4 space-y-3"
          >
            <h5 className="text-sm font-semibold text-[var(--asa-gold)] flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>{t('admin.products.addTitle')}</span>
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>{t('admin.products.nameFa')}</label>
                <input
                  type="text"
                  dir="rtl"
                  value={newProd.name_fa}
                  onChange={(e) => setNewProd({ ...newProd, name_fa: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>{t('admin.products.nameEn')}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={newProd.name_en}
                  onChange={(e) => setNewProd({ ...newProd, name_en: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>{t('admin.products.slug')}</label>
                <input
                  type="text"
                  dir="ltr"
                  value={newProd.slug}
                  onChange={(e) => setNewProd({ ...newProd, slug: e.target.value })}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>{t('admin.products.category')}</label>
                <select
                  value={newProd.category}
                  onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
                  className={inputCls}
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {isFa ? GROCERY_CAT_FA[cat] : cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>{t('admin.products.unit')}</label>
                <input
                  type="text"
                  value={newProd.unit}
                  onChange={(e) => setNewProd({ ...newProd, unit: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>{t('admin.products.price')}</label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    dir="ltr"
                    value={newProd.approx_price_toman}
                    onChange={(e) =>
                      setNewProd({ ...newProd, approx_price_toman: e.target.value })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t('admin.products.sort')}</label>
                  <input
                    type="number"
                    min={0}
                    step={10}
                    dir="ltr"
                    value={newProd.sort}
                    onChange={(e) => setNewProd({ ...newProd, sort: e.target.value })}
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
            </div>
            <button
              type="submit"
              disabled={adding}
              className="px-4 py-2 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] disabled:opacity-50 text-[var(--asa-on-gold)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {adding ? t('admin.products.saving') : t('admin.products.addButton')}
              </span>
            </button>
          </form>
        </>
      )}
    </div>
  );
};
