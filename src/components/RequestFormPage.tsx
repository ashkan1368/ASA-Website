/**
 * ASA — Fix Package Phase 4: the consultation request form page.
 *
 * A dedicated, linkable page (hash route `#/request`, see App.tsx) —
 * not a drawer or a modal. The form follows the colleague's structure
 * exactly (plan §6): requester details, the loved one's details, a
 * multi-select of the six display services, free-text notes, and the
 * «ارسال درخواست به اسا» submit. Copy comes from the CMS
 * (section «فرم درخواست», keys request.*) with the built-in text in
 * src/data/requestFormContent.ts as fallback.
 *
 * Guests are gated to sign-in first (the site's standing rule — no
 * anonymous orders): submitting while signed out opens the sign-in
 * flow and keeps everything entered; once the session appears the
 * pending submit fires automatically. A successful submit creates a
 * real 'request' order (+ CRM lead + recipient record) through
 * createConsultationRequest — no payment row, consultation-first.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  Send,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import type { Language } from '../data/catalogData';
import {
  SIX_SERVICES_CONTENT,
  SIX_SERVICE_SLUGS,
  type SixServiceSlug,
} from '../data/sixServices';
import { REQUEST_FORM_CONTENT } from '../data/requestFormContent';
import { useSiteContent } from '../lib/useSiteContent';
import { useLocalization } from '../i18n/LocalizationContext';
import {
  SIGN_IN_REQUIRED_ERROR,
  type ConsultationRequestInput,
} from '../lib/createOrder';

export interface RequestFormPageProps {
  lang: Language;
  /** Services pre-selected by the CTA that opened the page. */
  initialSlugs: SixServiceSlug[];
  /** Bumps on every navigation to the page so a new CTA re-applies its pre-selection. */
  navigationNonce: number;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onSubmitRequest: (
    input: Omit<ConsultationRequestInput, 'accountId'>
  ) => Promise<{ referenceCode: string }>;
  onBackHome: () => void;
}

type FieldErrors = Partial<Record<string, string>>;

const inputCls =
  'w-full bg-[var(--asa-surface)] border border-white/15 focus:border-[var(--asa-gold)] focus:outline-none px-3.5 py-3 text-sm text-[var(--asa-ink)] placeholder:text-[var(--asa-muted)]/60 transition-colors';
const labelCls =
  'block text-xs font-semibold text-[var(--asa-ink)] mb-1.5';
const errorCls = 'mt-1 text-xs text-red-500';

export const RequestFormPage: React.FC<RequestFormPageProps> = ({
  lang,
  initialSlugs,
  navigationNonce,
  isSignedIn,
  onRequireSignIn,
  onSubmitRequest,
  onBackHome,
}) => {
  const { isFa, t } = useLocalization();
  const { get: contentGet } = useSiteContent(lang);
  const c = (key: string, faValue: string, enValue: string) =>
    contentGet(key, isFa ? faValue : enValue);

  const [requesterName, setRequesterName] = useState('');
  const [requesterPhone, setRequesterPhone] = useState('');
  const [requesterCountry, setRequesterCountry] = useState('');
  const [requesterRelation, setRequesterRelation] = useState('');
  const [lovedOneName, setLovedOneName] = useState('');
  const [lovedOneAge, setLovedOneAge] = useState('');
  const [lovedOneCity, setLovedOneCity] = useState('');
  const [lovedOneDistrict, setLovedOneDistrict] = useState('');
  const [lovedOnePhone, setLovedOnePhone] = useState('');
  const [selectedSlugs, setSelectedSlugs] = useState<SixServiceSlug[]>(initialSlugs);
  const [notesHelp, setNotesHelp] = useState('');
  const [notesTime, setNotesTime] = useState('');
  const [notesSpecial, setNotesSpecial] = useState('');

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showSignInNotice, setShowSignInNotice] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const pendingAfterSignIn = useRef(false);
  const submittingRef = useRef(false);

  // A fresh navigation to the page (hero CTA, a service CTA, the
  // steps CTA…) re-applies that CTA's pre-selection.
  useEffect(() => {
    setSelectedSlugs(initialSlugs);
  }, [navigationNonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const relationOptions = c(
    'request.relationOptions',
    REQUEST_FORM_CONTENT.relationOptionsFa.join('\n'),
    REQUEST_FORM_CONTENT.relationOptionsEn.join('\n')
  )
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const requiredMsg = t('requestForm.required');
  const invalidAgeMsg = t('requestForm.invalidAge');

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!requesterName.trim()) next.requesterName = requiredMsg;
    if (requesterPhone.trim().length < 6) next.requesterPhone = requiredMsg;
    if (!requesterCountry.trim()) next.requesterCountry = requiredMsg;
    if (!requesterRelation) next.requesterRelation = requiredMsg;
    if (!lovedOneName.trim()) next.lovedOneName = requiredMsg;
    if (!lovedOneCity.trim()) next.lovedOneCity = requiredMsg;
    if (lovedOneAge.trim() !== '') {
      const n = Number(lovedOneAge);
      if (!Number.isInteger(n) || n < 0 || n > 120) {
        next.lovedOneAge = invalidAgeMsg;
      }
    }
    if (selectedSlugs.length === 0) {
      next.services = t('requestForm.selectService');
    }
    return next;
  };

  const buildInput = (): Omit<ConsultationRequestInput, 'accountId'> => ({
    requester: {
      fullName: requesterName.trim(),
      phone: requesterPhone.trim(),
      country: requesterCountry.trim(),
      relation: requesterRelation,
    },
    lovedOne: {
      fullName: lovedOneName.trim(),
      age: lovedOneAge.trim() === '' ? null : Number(lovedOneAge),
      city: lovedOneCity.trim(),
      district: lovedOneDistrict === '' ? null : Number(lovedOneDistrict),
      phone: lovedOnePhone.trim(),
    },
    serviceSlugs: selectedSlugs,
    notes: {
      helpNeeded: notesHelp,
      preferredTime: notesTime,
      specialRequests: notesSpecial,
    },
  });

  const doSubmit = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const { referenceCode } = await onSubmitRequest(buildInput());
      pendingAfterSignIn.current = false;
      setSubmittedRef(referenceCode);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof Error && err.message === SIGN_IN_REQUIRED_ERROR) {
        // Guest gate: keep the draft, open sign-in, and fire the
        // pending submit automatically once the session appears.
        pendingAfterSignIn.current = true;
        setShowSignInNotice(true);
        onRequireSignIn();
      } else {
        setSubmitError(t('requestForm.submitError'));
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // After a guest signs in, the pending submit fires once.
  useEffect(() => {
    if (isSignedIn && pendingAfterSignIn.current && !submittedRef) {
      setShowSignInNotice(false);
      void doSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittedRef) return;
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const firstId =
        found.requesterName
          ? 'rf-requester-name'
          : found.requesterPhone
            ? 'rf-requester-phone'
            : found.requesterCountry
              ? 'rf-requester-country'
              : found.requesterRelation
                ? 'rf-requester-relation'
                : found.lovedOneName
                  ? 'rf-loved-name'
                  : found.lovedOneCity
                    ? 'rf-loved-city'
                    : found.lovedOneAge
                      ? 'rf-loved-age'
                      : 'rf-services';
      document
        .getElementById(firstId)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    void doSubmit();
  };

  const toggleSlug = (slug: SixServiceSlug) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
    setErrors((prev) => {
      if (!prev.services) return prev;
      const next = { ...prev };
      delete next.services;
      return next;
    });
  };

  const ChevronBack = isFa ? ChevronRight : ChevronLeft;
  const serviceName = (slug: SixServiceSlug) => {
    const content = SIX_SERVICES_CONTENT.find((s) => s.slug === slug);
    return c(
      `six.${slug}.name`,
      content?.nameFa ?? slug,
      content?.nameEn ?? slug
    );
  };
  const serviceTagline = (slug: SixServiceSlug) => {
    const content = SIX_SERVICES_CONTENT.find((s) => s.slug === slug);
    return c(
      `six.${slug}.tagline`,
      content?.taglineFa ?? '',
      content?.taglineEn ?? ''
    );
  };

  const groupHeading = (num: string, title: string, Icon: React.ElementType) => (
    <div className="flex items-center gap-3 border-b border-white/10 pb-3">
      <span className="w-8 h-8 shrink-0 rounded-full bg-[var(--asa-gold)]/15 border border-[var(--asa-gold)]/50 text-[var(--asa-gold)] flex items-center justify-center text-sm font-bold">
        {num}
      </span>
      <h2 className="font-serif text-lg sm:text-xl text-[var(--asa-ink)] flex items-center gap-2">
        <Icon className="w-5 h-5 text-[var(--asa-gold)]" />
        {title}
      </h2>
    </div>
  );

  // ---- success view -------------------------------------------------
  if (submittedRef) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-8 py-12 sm:py-16">
        <div className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 rounded-md p-6 sm:p-10 text-center space-y-5">
          <span className="mx-auto w-14 h-14 rounded-full bg-[var(--asa-green)]/15 border border-[var(--asa-green)]/50 flex items-center justify-center">
            <Check className="w-7 h-7 text-[var(--asa-green)]" />
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl text-[var(--asa-ink)]">
            {c(
              'request.successTitle',
              REQUEST_FORM_CONTENT.successTitleFa,
              REQUEST_FORM_CONTENT.successTitleEn
            )}
          </h1>
          <p className="text-sm sm:text-base text-[var(--asa-muted)] leading-relaxed max-w-xl mx-auto">
            {c(
              'request.successText',
              REQUEST_FORM_CONTENT.successTextFa,
              REQUEST_FORM_CONTENT.successTextEn
            )}
          </p>
          <div className="inline-flex flex-col items-center gap-1 bg-[var(--asa-bg)] border border-white/10 rounded-md px-6 py-4">
            <span className="text-xs text-[var(--asa-muted)]">
              {c(
                'request.referenceLabel',
                REQUEST_FORM_CONTENT.referenceLabelFa,
                REQUEST_FORM_CONTENT.referenceLabelEn
              )}
            </span>
            <span className="font-mono text-lg sm:text-xl font-bold text-[var(--asa-gold)] tracking-wider">
              {submittedRef}
            </span>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={onBackHome}
              className="px-6 py-3 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <ChevronBack className="w-4 h-4" />
              {c(
                'request.backHome',
                REQUEST_FORM_CONTENT.backHomeFa,
                REQUEST_FORM_CONTENT.backHomeEn
              )}
            </button>
          </div>
        </div>
      </main>
    );
  }

  // ---- form view ----------------------------------------------------
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <button
        type="button"
        onClick={onBackHome}
        className="text-xs text-[var(--asa-muted)] hover:text-[var(--asa-gold)] transition-colors inline-flex items-center gap-1 cursor-pointer mb-6"
      >
        <ChevronBack className="w-3.5 h-3.5" />
        {c(
          'request.backHome',
          REQUEST_FORM_CONTENT.backHomeFa,
          REQUEST_FORM_CONTENT.backHomeEn
        )}
      </button>

      <div className="space-y-3 mb-8">
        <h1 className="font-serif text-3xl sm:text-4xl leading-snug text-[var(--asa-ink)]">
          {c(
            'request.title',
            REQUEST_FORM_CONTENT.titleFa,
            REQUEST_FORM_CONTENT.titleEn
          )}
        </h1>
        <p className="text-sm sm:text-base text-[var(--asa-muted)] leading-relaxed">
          {c(
            'request.subtitle',
            REQUEST_FORM_CONTENT.subtitleFa,
            REQUEST_FORM_CONTENT.subtitleEn
          )}
        </p>
      </div>

      {showSignInNotice && !isSignedIn && (
        <div className="mb-6 bg-[var(--asa-gold)]/10 border border-[var(--asa-gold)]/50 rounded-md px-4 py-3 text-sm text-[var(--asa-ink)] flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[var(--asa-gold)] shrink-0 mt-0.5" />
          <span>
            {c(
              'request.signInNotice',
              REQUEST_FORM_CONTENT.signInNoticeFa,
              REQUEST_FORM_CONTENT.signInNoticeEn
            )}
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-10">
        {/* 1 — Requester */}
        <section className="space-y-4">
          {groupHeading(
            isFa ? '۱' : '1',
            c(
              'request.groupRequester',
              REQUEST_FORM_CONTENT.groupRequesterFa,
              REQUEST_FORM_CONTENT.groupRequesterEn
            ),
            User
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rf-requester-name" className={labelCls}>
                {c(
                  'request.fieldRequesterName',
                  REQUEST_FORM_CONTENT.fieldRequesterNameFa,
                  REQUEST_FORM_CONTENT.fieldRequesterNameEn
                )}{' '}
                *
              </label>
              <input
                id="rf-requester-name"
                type="text"
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                placeholder={t('requestForm.phName')}
                className={inputCls}
                autoComplete="name"
              />
              {errors.requesterName && (
                <p className={errorCls}>{errors.requesterName}</p>
              )}
            </div>
            <div>
              <label htmlFor="rf-requester-phone" className={labelCls}>
                {c(
                  'request.fieldRequesterPhone',
                  REQUEST_FORM_CONTENT.fieldRequesterPhoneFa,
                  REQUEST_FORM_CONTENT.fieldRequesterPhoneEn
                )}{' '}
                *
              </label>
              <input
                id="rf-requester-phone"
                type="tel"
                dir="ltr"
                value={requesterPhone}
                onChange={(e) => setRequesterPhone(e.target.value)}
                placeholder={t('requestForm.phPhone')}
                className={inputCls}
                autoComplete="tel"
              />
              {errors.requesterPhone && (
                <p className={errorCls}>{errors.requesterPhone}</p>
              )}
            </div>
            <div>
              <label htmlFor="rf-requester-country" className={labelCls}>
                {c(
                  'request.fieldRequesterCountry',
                  REQUEST_FORM_CONTENT.fieldRequesterCountryFa,
                  REQUEST_FORM_CONTENT.fieldRequesterCountryEn
                )}{' '}
                *
              </label>
              <input
                id="rf-requester-country"
                type="text"
                value={requesterCountry}
                onChange={(e) => setRequesterCountry(e.target.value)}
                placeholder={t('requestForm.phCountry')}
                className={inputCls}
                autoComplete="country-name"
              />
              {errors.requesterCountry && (
                <p className={errorCls}>{errors.requesterCountry}</p>
              )}
            </div>
            <div>
              <label htmlFor="rf-requester-relation" className={labelCls}>
                {c(
                  'request.fieldRequesterRelation',
                  REQUEST_FORM_CONTENT.fieldRequesterRelationFa,
                  REQUEST_FORM_CONTENT.fieldRequesterRelationEn
                )}{' '}
                *
              </label>
              <select
                id="rf-requester-relation"
                value={requesterRelation}
                onChange={(e) => setRequesterRelation(e.target.value)}
                className={`${inputCls} appearance-none`}
              >
                <option value="">
                  {t('requestForm.chooseRelation')}
                </option>
                {relationOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {errors.requesterRelation && (
                <p className={errorCls}>{errors.requesterRelation}</p>
              )}
            </div>
          </div>
        </section>

        {/* 2 — Loved one */}
        <section className="space-y-4">
          {groupHeading(
            isFa ? '۲' : '2',
            c(
              'request.groupLovedOne',
              REQUEST_FORM_CONTENT.groupLovedOneFa,
              REQUEST_FORM_CONTENT.groupLovedOneEn
            ),
            HeartHandshake
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rf-loved-name" className={labelCls}>
                {c(
                  'request.fieldLovedOneName',
                  REQUEST_FORM_CONTENT.fieldLovedOneNameFa,
                  REQUEST_FORM_CONTENT.fieldLovedOneNameEn
                )}{' '}
                *
              </label>
              <input
                id="rf-loved-name"
                type="text"
                value={lovedOneName}
                onChange={(e) => setLovedOneName(e.target.value)}
                placeholder={t('requestForm.phName')}
                className={inputCls}
                autoComplete="off"
              />
              {errors.lovedOneName && (
                <p className={errorCls}>{errors.lovedOneName}</p>
              )}
            </div>
            <div>
              <label htmlFor="rf-loved-age" className={labelCls}>
                {c(
                  'request.fieldLovedOneAge',
                  REQUEST_FORM_CONTENT.fieldLovedOneAgeFa,
                  REQUEST_FORM_CONTENT.fieldLovedOneAgeEn
                )}
              </label>
              <input
                id="rf-loved-age"
                type="number"
                inputMode="numeric"
                min={0}
                max={120}
                value={lovedOneAge}
                onChange={(e) => setLovedOneAge(e.target.value)}
                placeholder={t('requestForm.phAge')}
                className={inputCls}
              />
              {errors.lovedOneAge && (
                <p className={errorCls}>{errors.lovedOneAge}</p>
              )}
            </div>
            <div>
              <label htmlFor="rf-loved-city" className={labelCls}>
                {c(
                  'request.fieldLovedOneCity',
                  REQUEST_FORM_CONTENT.fieldLovedOneCityFa,
                  REQUEST_FORM_CONTENT.fieldLovedOneCityEn
                )}{' '}
                *
              </label>
              <input
                id="rf-loved-city"
                type="text"
                value={lovedOneCity}
                onChange={(e) => setLovedOneCity(e.target.value)}
                placeholder={t('requestForm.phCity')}
                className={inputCls}
                autoComplete="address-level2"
              />
              {errors.lovedOneCity && (
                <p className={errorCls}>{errors.lovedOneCity}</p>
              )}
            </div>
            <div>
              <label htmlFor="rf-loved-district" className={labelCls}>
                {c(
                  'request.fieldLovedOneDistrict',
                  REQUEST_FORM_CONTENT.fieldLovedOneDistrictFa,
                  REQUEST_FORM_CONTENT.fieldLovedOneDistrictEn
                )}
              </label>
              <select
                id="rf-loved-district"
                value={lovedOneDistrict}
                onChange={(e) => setLovedOneDistrict(e.target.value)}
                className={`${inputCls} appearance-none`}
              >
                <option value="">{t('requestForm.noDistrict')}</option>
                {[1, 2, 3, 4, 5, 6].map((d) => (
                  <option key={d} value={String(d)}>
                    {isFa
                      ? `منطقه ${d.toLocaleString('fa-IR')}`
                      : `District ${d}`}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="rf-loved-phone" className={labelCls}>
                {c(
                  'request.fieldLovedOnePhone',
                  REQUEST_FORM_CONTENT.fieldLovedOnePhoneFa,
                  REQUEST_FORM_CONTENT.fieldLovedOnePhoneEn
                )}
              </label>
              <input
                id="rf-loved-phone"
                type="tel"
                dir="ltr"
                value={lovedOnePhone}
                onChange={(e) => setLovedOnePhone(e.target.value)}
                placeholder={t('requestForm.phPhone')}
                className={inputCls}
                autoComplete="tel"
              />
            </div>
          </div>
        </section>

        {/* 3 — Services (multi-select) */}
        <section className="space-y-4" id="rf-services">
          {groupHeading(
            isFa ? '۳' : '3',
            c(
              'request.groupServices',
              REQUEST_FORM_CONTENT.groupServicesFa,
              REQUEST_FORM_CONTENT.groupServicesEn
            ),
            Users
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {SIX_SERVICE_SLUGS.map((slug) => {
              const active = selectedSlugs.includes(slug);
              return (
                <button
                  key={slug}
                  type="button"
                  onClick={() => toggleSlug(slug)}
                  aria-pressed={active}
                  className={`text-start p-3.5 sm:p-4 border rounded-md transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--asa-gold)]/12 border-[var(--asa-gold)] shadow-[0_0_20px_rgba(193,154,61,0.18)]'
                      : 'bg-[var(--asa-surface)] border-white/10 hover:border-[var(--asa-gold)]/50'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[var(--asa-ink)]">
                      {serviceName(slug)}
                    </span>
                    <span
                      className={`w-5 h-5 shrink-0 rounded-full border flex items-center justify-center ${
                        active
                          ? 'bg-[var(--asa-gold)] border-[var(--asa-gold)] text-[var(--asa-on-gold)]'
                          : 'border-white/25 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  </span>
                  <span className="block mt-1 text-xs leading-relaxed text-[var(--asa-muted)]">
                    {serviceTagline(slug)}
                  </span>
                </button>
              );
            })}
          </div>
          {errors.services && <p className={errorCls}>{errors.services}</p>}
        </section>

        {/* 4 — Notes */}
        <section className="space-y-4">
          {groupHeading(
            isFa ? '۴' : '4',
            c(
              'request.groupNotes',
              REQUEST_FORM_CONTENT.groupNotesFa,
              REQUEST_FORM_CONTENT.groupNotesEn
            ),
            ShieldCheck
          )}
          <div className="space-y-4">
            <div>
              <label htmlFor="rf-notes-help" className={labelCls}>
                {c(
                  'request.fieldNotesHelp',
                  REQUEST_FORM_CONTENT.fieldNotesHelpFa,
                  REQUEST_FORM_CONTENT.fieldNotesHelpEn
                )}
              </label>
              <textarea
                id="rf-notes-help"
                rows={3}
                value={notesHelp}
                onChange={(e) => setNotesHelp(e.target.value)}
                placeholder={t('requestForm.phNotes')}
                className={`${inputCls} resize-y`}
              />
            </div>
            <div>
              <label htmlFor="rf-notes-time" className={labelCls}>
                {c(
                  'request.fieldNotesTime',
                  REQUEST_FORM_CONTENT.fieldNotesTimeFa,
                  REQUEST_FORM_CONTENT.fieldNotesTimeEn
                )}
              </label>
              <input
                id="rf-notes-time"
                type="text"
                value={notesTime}
                onChange={(e) => setNotesTime(e.target.value)}
                placeholder={t('requestForm.phPreferredTime')}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="rf-notes-special" className={labelCls}>
                {c(
                  'request.fieldNotesSpecial',
                  REQUEST_FORM_CONTENT.fieldNotesSpecialFa,
                  REQUEST_FORM_CONTENT.fieldNotesSpecialEn
                )}
              </label>
              <textarea
                id="rf-notes-special"
                rows={3}
                value={notesSpecial}
                onChange={(e) => setNotesSpecial(e.target.value)}
                placeholder={t('requestForm.phNotes')}
                className={`${inputCls} resize-y`}
              />
            </div>
          </div>
        </section>

        {/* 5 — Submit */}
        <div className="pt-2">
          {submitError && (
            <p className="mb-3 text-sm text-red-500 text-center">
              {submitError}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-8 py-4 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] disabled:opacity-60 text-[var(--asa-on-gold)] text-sm uppercase tracking-[0.12em] font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-[0_10px_30px_-8px_rgba(193,154,61,0.55)] cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {submitting
              ? t('requestForm.submitting')
              : c(
                  'request.submit',
                  REQUEST_FORM_CONTENT.submitFa,
                  REQUEST_FORM_CONTENT.submitEn
                )}
          </button>
          <p className="mt-3 text-xs text-[var(--asa-muted)] leading-relaxed">
            {t('requestForm.noPaymentNote')}
          </p>
        </div>
      </form>
    </main>
  );
};
