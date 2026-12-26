import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Save,
  Plus,
  RefreshCw,
  Check,
  AlertTriangle,
  Info,
  Power,
  Tags,
  Layers,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLocalization } from '../i18n/LocalizationContext';
import { Language } from '../data/catalogData';

/**
 * Admin → Packages & Pricing (Phase 2, step 1)
 *
 * Live editor for public.services and public.packages in Supabase, with the
 * first-principles pricing calculator and a short admin guide beside it.
 * Everything an admin saves here is public the moment the row is active —
 * the public site reads active packages from the same tables.
 */

interface DbService {
  id: string;
  name_fa: string;
  name_en: string;
  description_fa: string | null;
  description_en: string | null;
  active: boolean;
}

interface DbPackage {
  id: string;
  service_id: string;
  name_fa: string;
  name_en: string;
  visits_included: number | null;
  price_toman: number | null;
  active: boolean;
}

const inputCls =
  'w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none';
const labelCls = 'text-[var(--asa-muted)] block mb-1 text-[11px]';

export const AdminPricingSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const { t } = useLocalization();
  const isFa = lang === 'fa';

  const [services, setServices] = useState<DbService[]>([]);
  const [packages, setPackages] = useState<DbPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  // New-package form
  const [newPkg, setNewPkg] = useState({
    name_fa: '',
    name_en: '',
    service_id: 'hamrah',
    visits_included: '4',
    price_toman: '',
  });
  const [adding, setAdding] = useState(false);

  // Pricing calculator — Ashk's approved model (2026-12-26): base rate
  // 2,200,000 Toman/hour, a visit is 2 hours + same-day report, and
  // transport is free in Tehran districts 1–6 (outside districts 1–6,
  // over 20 km, or peak traffic: +1% of the hourly rate per hour =
  // 22,000 Toman/hour). The discount defaults reproduce the approved
  // package prices: trial 4.4M, آسا همراه 17M, آسا اطمینان 32M,
  // آسا آرامش 45M Toman.
  const [calc, setCalc] = useState({
    hourlyWage: 2200000,
    visitHours: 2,
    transportSurchargePct: 1,
    discount1: 0,
    discount4: 3.41,
    discount8: 9.09,
    discount12: 14.77,
  });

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
      const [svcRes, pkgRes] = await Promise.all([
        supabase
          .from('services')
          .select('id, name_fa, name_en, description_fa, description_en, active')
          .order('id'),
        supabase
          .from('packages')
          .select('id, service_id, name_fa, name_en, visits_included, price_toman, active')
          .order('visits_included', { ascending: true }),
      ]);
      if (svcRes.error) throw svcRes.error;
      if (pkgRes.error) throw pkgRes.error;
      setServices((svcRes.data as DbService[]) ?? []);
      setPackages((pkgRes.data as DbPackage[]) ?? []);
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

  // ---------------------------------------------------------- packages CRUD
  const patchPackage = (id: string, patch: Partial<DbPackage>) =>
    setPackages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );

  const savePackage = async (pkg: DbPackage) => {
    setSavingId(pkg.id);
    const { error } = await supabase
      .from('packages')
      .update({
        name_fa: pkg.name_fa,
        name_en: pkg.name_en,
        service_id: pkg.service_id,
        visits_included: pkg.visits_included,
        price_toman: pkg.price_toman,
        active: pkg.active,
      })
      .eq('id', pkg.id);
    setSavingId(null);
    flash(
      error ? 'error' : 'success',
      error ? t('admin.pricing.saveError') : t('admin.pricing.saved')
    );
  };

  const togglePackageActive = async (pkg: DbPackage) => {
    const next = !pkg.active;
    setSavingId(pkg.id);
    const { error } = await supabase
      .from('packages')
      .update({ active: next })
      .eq('id', pkg.id);
    setSavingId(null);
    if (error) {
      flash('error', t('admin.pricing.saveError'));
    } else {
      patchPackage(pkg.id, { active: next });
      flash('success', t('admin.pricing.saved'));
    }
  };

  const addPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPkg.name_fa.trim() || !newPkg.name_en.trim()) {
      flash('error', t('admin.pricing.addError'));
      return;
    }
    setAdding(true);
    const { data, error } = await supabase
      .from('packages')
      .insert({
        service_id: newPkg.service_id,
        name_fa: newPkg.name_fa.trim(),
        name_en: newPkg.name_en.trim(),
        visits_included: Math.max(0, Number(newPkg.visits_included) || 0),
        price_toman: Math.max(0, Number(newPkg.price_toman) || 0),
        active: true,
      })
      .select('id, service_id, name_fa, name_en, visits_included, price_toman, active')
      .single();
    setAdding(false);
    if (error || !data) {
      flash('error', t('admin.pricing.addError'));
      return;
    }
    setPackages((prev) =>
      [...prev, data as DbPackage].sort(
        (a, b) => (a.visits_included ?? 0) - (b.visits_included ?? 0)
      )
    );
    setNewPkg({
      name_fa: '',
      name_en: '',
      service_id: newPkg.service_id,
      visits_included: '4',
      price_toman: '',
    });
    flash('success', t('admin.pricing.added'));
  };

  // ---------------------------------------------------------- services CRUD
  const patchService = (id: string, patch: Partial<DbService>) =>
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );

  const saveService = async (svc: DbService) => {
    setSavingId(`svc-${svc.id}`);
    const { error } = await supabase
      .from('services')
      .update({
        name_fa: svc.name_fa,
        name_en: svc.name_en,
        description_fa: svc.description_fa,
        description_en: svc.description_en,
        active: svc.active,
      })
      .eq('id', svc.id);
    setSavingId(null);
    flash(
      error ? 'error' : 'success',
      error ? t('admin.pricing.saveError') : t('admin.pricing.saved')
    );
  };

  // ------------------------------------------------------------- calculator
  const calcResult = useMemo(() => {
    const perVisitPrice = calc.hourlyWage * calc.visitHours;
    const transportSurchargePerHour =
      (calc.hourlyWage * calc.transportSurchargePct) / 100;
    const round100k = (n: number) => Math.round(n / 100000) * 100000;
    return {
      perVisitPrice,
      transportSurchargePerHour,
      packages: [
        { visits: 1, price: round100k(perVisitPrice * 1 * (1 - calc.discount1 / 100)) },
        { visits: 4, price: round100k(perVisitPrice * 4 * (1 - calc.discount4 / 100)) },
        { visits: 8, price: round100k(perVisitPrice * 8 * (1 - calc.discount8 / 100)) },
        { visits: 12, price: round100k(perVisitPrice * 12 * (1 - calc.discount12 / 100)) },
      ],
    };
  }, [calc]);

  const applyCalculatedPrices = () => {
    setPackages((prev) =>
      prev.map((p) => {
        const match = calcResult.packages.find(
          (cp) => cp.visits === p.visits_included
        );
        return match ? { ...p, price_toman: match.price } : p;
      })
    );
    flash('success', t('admin.pricing.calculator.applied'));
  };

  const calcField = (
    key: keyof typeof calc,
    labelKey: string,
    step = 1
  ) => (
    <div>
      <label className={labelCls}>{t(labelKey)}</label>
      <input
        type="number"
        min={0}
        step={step}
        value={calc[key]}
        onChange={(e) =>
          setCalc((prev) => ({
            ...prev,
            [key]: Math.max(0, Number(e.target.value) || 0),
          }))
        }
        className={`${inputCls} font-mono`}
        dir="ltr"
      />
    </div>
  );

  const guidanceItems = [
    t('admin.pricing.guidance.build'),
    t('admin.pricing.guidance.review'),
    t('admin.pricing.guidance.tariff'),
    t('admin.pricing.guidance.public'),
    t('admin.pricing.guidance.markup'),
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl text-[var(--asa-gold)] flex items-center gap-2">
            <Tags className="w-5 h-5" />
            <span>{t('admin.pricing.title')}</span>
          </h3>
          <p className="text-xs text-[var(--asa-muted)] mt-1.5 leading-relaxed max-w-2xl">
            {t('admin.pricing.subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="px-3 py-2 text-xs bg-[var(--asa-bg)] border border-white/15 hover:border-[var(--asa-gold)] text-[var(--asa-ink)] flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[var(--asa-gold)] ${loading ? 'animate-spin' : ''}`} />
          <span>{t('admin.pricing.retry')}</span>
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
          <span>{t('admin.pricing.guidance.title')}</span>
        </h4>
        <ul className="space-y-2">
          {guidanceItems.map((item, i) => (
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
          {t('admin.pricing.loading')}
        </div>
      ) : loadFailed ? (
        <div className="bg-[var(--asa-surface)] border border-[#C85A5A]/60 p-8 text-center space-y-3">
          <p className="text-xs text-[var(--asa-ink)]">{t('admin.pricing.loadError')}</p>
          <button
            type="button"
            onClick={loadAll}
            className="px-4 py-2 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-xs font-semibold cursor-pointer"
          >
            {t('admin.pricing.retry')}
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* ------------------------------------------------ Packages editor */}
            <div className="xl:col-span-7 space-y-4">
              <h4 className="font-serif text-lg text-[var(--asa-ink)]">
                {t('admin.pricing.packagesTitle')}
              </h4>

              {packages.length === 0 && (
                <p className="text-xs text-[var(--asa-muted)] bg-[var(--asa-surface)] border border-white/10 p-4">
                  {t('admin.pricing.emptyPackages')}
                </p>
              )}

              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className={`bg-[var(--asa-surface)] border p-4 space-y-3 ${
                    pkg.active ? 'border-[var(--asa-gold)]/45' : 'border-white/10 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 border ${
                        pkg.active
                          ? 'bg-[var(--asa-green-deep)]/40 border-[var(--asa-green-mid)] text-[var(--asa-green-bright)]'
                          : 'bg-[var(--asa-bg)] border-white/15 text-[var(--asa-muted)]'
                      }`}
                    >
                      {pkg.active
                        ? t('admin.pricing.active')
                        : t('admin.pricing.inactive')}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--asa-muted)]">
                      {services.find((s) => s.id === pkg.service_id)
                        ? isFa
                          ? services.find((s) => s.id === pkg.service_id)!.name_fa
                          : services.find((s) => s.id === pkg.service_id)!.name_en
                        : pkg.service_id}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>{t('admin.pricing.nameFa')}</label>
                      <input
                        type="text"
                        dir="rtl"
                        value={pkg.name_fa}
                        onChange={(e) => patchPackage(pkg.id, { name_fa: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>{t('admin.pricing.nameEn')}</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={pkg.name_en}
                        onChange={(e) => patchPackage(pkg.id, { name_en: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>{t('admin.pricing.service')}</label>
                      <select
                        value={pkg.service_id}
                        onChange={(e) => patchPackage(pkg.id, { service_id: e.target.value })}
                        className={inputCls}
                      >
                        {services.map((s) => (
                          <option key={s.id} value={s.id}>
                            {isFa ? s.name_fa : s.name_en}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls}>{t('admin.pricing.visits')}</label>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          dir="ltr"
                          value={pkg.visits_included ?? ''}
                          onChange={(e) =>
                            patchPackage(pkg.id, {
                              visits_included:
                                e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className={`${inputCls} font-mono`}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>{t('admin.pricing.price')}</label>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          dir="ltr"
                          value={pkg.price_toman ?? ''}
                          onChange={(e) =>
                            patchPackage(pkg.id, {
                              price_toman:
                                e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className={`${inputCls} font-mono`}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={savingId === pkg.id}
                      onClick={() => savePackage(pkg)}
                      className="px-4 py-2 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] disabled:opacity-50 text-[var(--asa-on-gold)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>
                        {savingId === pkg.id
                          ? t('admin.pricing.saving')
                          : t('admin.pricing.save')}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={savingId === pkg.id}
                      onClick={() => togglePackageActive(pkg)}
                      className="px-3 py-2 bg-[var(--asa-bg)] border border-white/15 hover:border-[var(--asa-gold)] disabled:opacity-50 text-xs text-[var(--asa-ink)] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Power className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
                      <span>
                        {pkg.active
                          ? t('admin.pricing.deactivate')
                          : t('admin.pricing.activate')}
                      </span>
                    </button>
                    {pkg.price_toman != null && (
                      <span className="ms-auto font-mono text-sm text-[var(--asa-gold)] font-bold">
                        {fmtToman(pkg.price_toman)} {t('admin.pricing.toman')}
                      </span>
                    )}
                  </div>
                </div>
              ))}

              {/* Add package */}
              <form
                onSubmit={addPackage}
                className="bg-[var(--asa-surface)] border border-dashed border-[var(--asa-gold)]/50 p-4 space-y-3"
              >
                <h5 className="text-sm font-semibold text-[var(--asa-gold)] flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  <span>{t('admin.pricing.addTitle')}</span>
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>{t('admin.pricing.nameFa')}</label>
                    <input
                      type="text"
                      dir="rtl"
                      value={newPkg.name_fa}
                      onChange={(e) => setNewPkg({ ...newPkg, name_fa: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t('admin.pricing.nameEn')}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={newPkg.name_en}
                      onChange={(e) => setNewPkg({ ...newPkg, name_en: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t('admin.pricing.service')}</label>
                    <select
                      value={newPkg.service_id}
                      onChange={(e) => setNewPkg({ ...newPkg, service_id: e.target.value })}
                      className={inputCls}
                    >
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {isFa ? s.name_fa : s.name_en}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>{t('admin.pricing.visits')}</label>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        dir="ltr"
                        value={newPkg.visits_included}
                        onChange={(e) => setNewPkg({ ...newPkg, visits_included: e.target.value })}
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>{t('admin.pricing.price')}</label>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        dir="ltr"
                        value={newPkg.price_toman}
                        onChange={(e) => setNewPkg({ ...newPkg, price_toman: e.target.value })}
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
                  <span>{t('admin.pricing.addButton')}</span>
                </button>
              </form>
            </div>

            {/* ------------------------------------------------------ Calculator */}
            <div className="xl:col-span-5 bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 p-5 space-y-4 xl:sticky xl:top-0">
              <div>
                <h4 className="font-serif text-lg text-[var(--asa-gold)] flex items-center gap-2">
                  <Calculator className="w-5 h-5" />
                  <span>{t('admin.pricing.calculator.title')}</span>
                </h4>
                <p className="text-[11px] text-[var(--asa-muted)] mt-1.5 leading-relaxed">
                  {t('admin.pricing.calculator.subtitle')}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {calcField('hourlyWage', 'admin.pricing.calculator.hourlyWage', 10000)}
                {calcField('visitHours', 'admin.pricing.calculator.visitHours', 0.5)}
                {calcField('transportSurchargePct', 'admin.pricing.calculator.transportSurchargePct', 0.5)}
                {calcField('discount1', 'admin.pricing.calculator.discount1', 0.5)}
                {calcField('discount4', 'admin.pricing.calculator.discount4', 0.5)}
                {calcField('discount8', 'admin.pricing.calculator.discount8', 0.5)}
                {calcField('discount12', 'admin.pricing.calculator.discount12', 0.5)}
              </div>

              <div className="bg-[var(--asa-bg)] border border-white/10 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--asa-muted)]">
                    {t('admin.pricing.calculator.perVisitPrice')}
                  </span>
                  <span className="font-mono text-[var(--asa-gold)] font-bold">
                    {fmtToman(calcResult.perVisitPrice)} {t('admin.pricing.toman')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--asa-muted)]">
                    {t('admin.pricing.calculator.transportSurchargePerHour')}
                  </span>
                  <span className="font-mono text-[var(--asa-ink)]">
                    {fmtToman(calcResult.transportSurchargePerHour)} {t('admin.pricing.toman')}
                  </span>
                </div>
                <div className="border-t border-white/10 pt-2.5 space-y-2">
                  {calcResult.packages.map((cp) => (
                    <div
                      key={cp.visits}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="text-[var(--asa-ink)]">
                        {t('admin.pricing.calculator.packageOf', { visits: cp.visits })}
                        {' · '}
                        {t('admin.pricing.calculator.perMonth')}
                      </span>
                      <span className="font-mono text-[var(--asa-gold)] font-bold">
                        {fmtToman(cp.price)} {t('admin.pricing.toman')}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-[var(--asa-muted)] leading-relaxed">
                  {t('admin.pricing.calculator.roundingNote')}
                </p>
              </div>

              <button
                type="button"
                onClick={applyCalculatedPrices}
                className="w-full py-2.5 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Calculator className="w-4 h-4" />
                <span>{t('admin.pricing.calculator.apply')}</span>
              </button>
            </div>
          </div>

          {/* ------------------------------------------------------ Services editor */}
          <div className="space-y-4">
            <h4 className="font-serif text-lg text-[var(--asa-ink)] flex items-center gap-2">
              <Layers className="w-5 h-5 text-[var(--asa-gold)]" />
              <span>{t('admin.pricing.servicesTitle')}</span>
            </h4>

            {services.length === 0 && (
              <p className="text-xs text-[var(--asa-muted)] bg-[var(--asa-surface)] border border-white/10 p-4">
                {t('admin.pricing.emptyServices')}
              </p>
            )}

            {services.map((svc) => (
              <div
                key={svc.id}
                className={`bg-[var(--asa-surface)] border p-4 space-y-3 ${
                  svc.active ? 'border-white/15' : 'border-white/10 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-[var(--asa-muted)]">{svc.id}</span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 border ${
                      svc.active
                        ? 'bg-[var(--asa-green-deep)]/40 border-[var(--asa-green-mid)] text-[var(--asa-green-bright)]'
                        : 'bg-[var(--asa-bg)] border-white/15 text-[var(--asa-muted)]'
                    }`}
                  >
                    {svc.active
                      ? t('admin.pricing.active')
                      : t('admin.pricing.inactive')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>{t('admin.pricing.serviceNameFa')}</label>
                    <input
                      type="text"
                      dir="rtl"
                      value={svc.name_fa}
                      onChange={(e) => patchService(svc.id, { name_fa: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t('admin.pricing.serviceNameEn')}</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={svc.name_en}
                      onChange={(e) => patchService(svc.id, { name_en: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t('admin.pricing.descriptionFa')}</label>
                    <textarea
                      rows={3}
                      dir="rtl"
                      value={svc.description_fa ?? ''}
                      onChange={(e) =>
                        patchService(svc.id, { description_fa: e.target.value })
                      }
                      className={`${inputCls} resize-none`}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t('admin.pricing.descriptionEn')}</label>
                    <textarea
                      rows={3}
                      dir="ltr"
                      value={svc.description_en ?? ''}
                      onChange={(e) =>
                        patchService(svc.id, { description_en: e.target.value })
                      }
                      className={`${inputCls} resize-none`}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={savingId === `svc-${svc.id}`}
                    onClick={() => saveService(svc)}
                    className="px-4 py-2 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] disabled:opacity-50 text-[var(--asa-on-gold)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>
                      {savingId === `svc-${svc.id}`
                        ? t('admin.pricing.saving')
                        : t('admin.pricing.save')}
                    </span>
                  </button>
                  <label className="flex items-center gap-2 text-xs text-[var(--asa-ink)] cursor-pointer ms-1">
                    <input
                      type="checkbox"
                      checked={svc.active}
                      onChange={(e) => patchService(svc.id, { active: e.target.checked })}
                      className="accent-[var(--asa-gold)] w-4 h-4 cursor-pointer"
                    />
                    <span>{t('admin.pricing.active')}</span>
                  </label>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
