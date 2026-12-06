import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  RefreshCw,
  Play,
  CheckCircle2,
  ClipboardList,
  ReceiptText,
  FileText,
  Camera,
  MapPin,
  Clock,
  AlertTriangle,
  NotebookText,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  fetchMyCompanion,
  fetchTodaysVisits,
  updateVisitStatus,
  uploadReceiptPhoto,
  submitVisitReport,
  type CompanionRow,
  type FieldVisit,
} from '../lib/fieldView';
import { useLocalization } from '../i18n/LocalizationContext';

/**
 * ASA — Phase D: companion field view (mobile web, no app install).
 *
 * Shown to signed-in companions (profiles.role = 'companion'): today's
 * assigned visits, start/finish, the Hamrah task list / Khoraak pick
 * list from order_items, read-only care notes, market-receipt photo
 * upload, and a short bilingual visit report that lands in the admin
 * QA queue at status 'submitted'. All data moves under the Phase 1
 * RLS policies (+ the additive Phase D recipient/storage policies);
 * companions never see payments, CRM notes or other families' data.
 *
 * ASA rules kept here: no payment gateway is shown or implied
 * (payments are manual and staff-side), and Pezeshk stays
 * accompaniment only — the care notes are coordination notes, never
 * medical records.
 */

interface CompanionFieldViewProps {
  isOpen: boolean;
  onClose: () => void;
}

const STATUS_KEY: Record<FieldVisit['status'], string> = {
  scheduled: 'field.statusScheduled',
  in_progress: 'field.statusInProgress',
  done: 'field.statusDone',
  missed: 'field.statusMissed',
  rescheduled: 'field.statusRescheduled',
};

const SERVICE_KEY: Record<string, string> = {
  hamrah: 'field.serviceHamrah',
  khoraak: 'field.serviceKhoraak',
  pezeshk: 'field.servicePezeshk',
};

const SUB_KEY: Record<FieldVisit['items'][number]['substitution_rule'], string> =
  {
    replace_similar: 'field.subReplaceSimilar',
    ask_me: 'field.subAskMe',
    skip: 'field.subSkip',
  };

export const CompanionFieldView: React.FC<CompanionFieldViewProps> = ({
  isOpen,
  onClose,
}) => {
  const { t, isFa, lang } = useLocalization();
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [signedIn, setSignedIn] = useState(true);
  const [companion, setCompanion] = useState<CompanionRow | null>(null);
  const [visits, setVisits] = useState<FieldVisit[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setSignedIn(false);
        setCompanion(null);
        setVisits([]);
        return;
      }
      setSignedIn(true);
      const mine = await fetchMyCompanion(user.id);
      setCompanion(mine);
      if (!mine) {
        setVisits([]);
        return;
      }
      setVisits(await fetchTodaysVisits(mine.id));
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      void load();
    }
  }, [isOpen, load]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[92] bg-[#0D0F0E] text-[#F5F2EB] overflow-y-auto">
      <div className="mx-auto w-full max-w-xl px-3 pb-10 sm:px-4">
        {/* Header */}
        <div className="sticky top-0 z-10 -mx-3 px-3 sm:-mx-4 sm:px-4 bg-[#0D0F0E]/95 backdrop-blur border-b border-[#C8A96A]/25 py-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#F5F2EB]">
              {t('field.title')}
            </h2>
            <p className="text-[11px] text-[#9E988E]">
              {t('field.subtitle')}
              {companion ? ` · ${companion.full_name}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void load()}
              className="p-2 border border-white/15 hover:border-[#C8A96A] text-[#9E988E] hover:text-[#F5F2EB] transition-colors cursor-pointer"
              aria-label={t('field.retry')}
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 border border-white/15 hover:border-[#C8A96A] text-[#9E988E] hover:text-[#F5F2EB] transition-colors cursor-pointer"
              aria-label={t('field.close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body states */}
        {loading && visits.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#9E988E]">
            {t('field.loading')}
          </p>
        ) : loadError ? (
          <div className="mt-6 border border-red-400/40 bg-red-950/30 p-4 text-center">
            <AlertTriangle className="w-5 h-5 mx-auto text-red-300" />
            <p className="mt-2 text-sm">{t('field.loadError')}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-3 px-4 py-2 bg-[#C8A96A] text-[#0D0F0E] text-sm font-semibold cursor-pointer"
            >
              {t('field.retry')}
            </button>
          </div>
        ) : !signedIn ? (
          <p className="py-10 text-center text-sm text-[#9E988E]">
            {t('field.signInRequired')}
          </p>
        ) : !companion ? (
          <p className="py-10 text-center text-sm text-[#9E988E]">
            {t('field.noCompanionRow')}
          </p>
        ) : visits.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#9E988E]">
            {t('field.noVisitsToday')}
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {visits.map((visit) => (
              <VisitCard
                key={visit.id}
                visit={visit}
                lang={lang}
                isFa={isFa}
                onChanged={() => void load()}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const VisitCard: React.FC<{
  visit: FieldVisit;
  lang: 'fa' | 'en';
  isFa: boolean;
  onChanged: () => void;
}> = ({ visit, lang, isFa, onChanged }) => {
  const { t } = useLocalization();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const isKhoraak = visit.order?.service_id === 'khoraak';
  const timeLabel = visit.scheduled_at
    ? new Date(visit.scheduled_at).toLocaleTimeString(
        lang === 'fa' ? 'fa-IR' : 'en-GB',
        { hour: '2-digit', minute: '2-digit' }
      )
    : t('field.unscheduled');

  const changeStatus = async (status: 'in_progress' | 'done') => {
    setBusy(true);
    setActionError(null);
    try {
      await updateVisitStatus(visit.id, status);
      onChanged();
    } catch {
      setActionError(t('field.updateError'));
    } finally {
      setBusy(false);
    }
  };

  const care = visit.careProfile;
  const careRows: { label: string; value: string | null }[] = care
    ? [
        { label: t('field.careDietary'), value: care.dietary_notes },
        { label: t('field.careAllergies'), value: care.allergies },
        { label: t('field.careFavourites'), value: care.favourite_foods },
        { label: t('field.careDoctor'), value: care.doctor_clinic },
        { label: t('field.carePharmacy'), value: care.pharmacy },
        { label: t('field.careGate'), value: care.gate_code_notes },
        { label: t('field.careEmergency'), value: care.emergency_contacts },
        { label: t('field.careDo'), value: care.companion_do_notes },
        { label: t('field.careDont'), value: care.companion_dont_notes },
      ].filter((r) => r.value && r.value.trim().length > 0)
    : [];

  return (
    <article className="border border-[#C8A96A]/30 bg-[#151816] p-4 space-y-3">
      {/* Visit head */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-bold text-[#F5F2EB]">
            {visit.recipient?.full_name ?? '—'}
          </p>
          <p className="text-[11px] text-[#9E988E]">
            {visit.order?.service_id
              ? t(SERVICE_KEY[visit.order.service_id] ?? 'field.title')
              : ''}
            {' · '}
            {t('field.referenceLabel')}: {visit.order?.reference_code ?? '—'}
          </p>
        </div>
        <span className="shrink-0 px-2 py-0.5 text-[11px] font-semibold border border-[#3E7B5E]/70 text-[#8FE3B8]">
          {t(STATUS_KEY[visit.status])}
        </span>
      </div>

      <div className="space-y-1 text-xs text-[#CFC9BC]">
        <p className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-[#C8A96A]" />
          <span>{timeLabel}</span>
          {visit.order?.delivery_window ? (
            <span>· {visit.order.delivery_window}</span>
          ) : null}
        </p>
        {visit.recipient?.residence_address ? (
          <p className="flex items-start gap-1.5">
            <MapPin className="w-3.5 h-3.5 mt-0.5 text-[#C8A96A]" />
            <span>
              {visit.recipient.residence_address}
              {visit.recipient.tehran_district
                ? ` · ${t('field.districtLabel', {
                    district: visit.recipient.tehran_district,
                  })}`
                : ''}
            </span>
          </p>
        ) : null}
        {visit.order?.special_instructions ? (
          <p className="border-s-2 border-[#C8A96A]/60 ps-2 text-[#9E988E]">
            {visit.order.special_instructions}
          </p>
        ) : null}
      </div>

      {/* Start / finish */}
      {visit.status === 'scheduled' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void changeStatus('in_progress')}
          className="w-full py-2.5 bg-[#0E5E46] hover:bg-[#35B489] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          <Play className="w-4 h-4" />
          {t('field.startVisit')}
        </button>
      )}
      {visit.status === 'in_progress' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void changeStatus('done')}
          className="w-full py-2.5 bg-[#C8A96A] hover:bg-[#C19A3D] text-[#0D0F0E] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          <CheckCircle2 className="w-4 h-4" />
          {t('field.finishVisit')}
        </button>
      )}
      {actionError && (
        <p className="text-xs text-red-300">{actionError}</p>
      )}

      {/* Task / pick list */}
      <div>
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#F5F2EB]">
          <ClipboardList className="w-4 h-4 text-[#C8A96A]" />
          {t('field.tasksTitle')}
        </h3>
        {visit.items.length === 0 ? (
          <p className="mt-1 text-xs text-[#9E988E]">{t('field.noItems')}</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {visit.items.map((item) => (
              <li
                key={item.id}
                className="border border-white/10 bg-[#0D0F0E] px-2.5 py-2 text-xs"
              >
                <span className="text-[#F5F2EB]">{item.item_name}</span>
                <span className="text-[#9E988E]">
                  {' · '}
                  {t('field.qtyLabel', { qty: item.quantity })}
                  {' · '}
                  {t(SUB_KEY[item.substitution_rule])}
                </span>
                {item.item_note ? (
                  <span className="block text-[#9E988E]">{item.item_note}</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Care notes (read-only) */}
      {careRows.length > 0 && (
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#F5F2EB]">
            <NotebookText className="w-4 h-4 text-[#C8A96A]" />
            {t('field.careNotesTitle')}
          </h3>
          <dl className="mt-2 space-y-1 text-xs">
            {careRows.map((row) => (
              <div key={row.label} className="flex gap-2">
                <dt className="shrink-0 text-[#9E988E]">{row.label}:</dt>
                <dd className="text-[#F5F2EB]">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* Receipt upload — Khoraak market purchases */}
      {isKhoraak && visit.order && (
        <ReceiptUploader
          orderId={visit.order.id}
          existingCount={visit.receiptCount}
          onUploaded={onChanged}
        />
      )}

      {/* Report */}
      {visit.hasReport ? (
        <p className="flex items-center gap-1.5 text-xs text-[#8FE3B8]">
          <FileText className="w-4 h-4" />
          {t('field.reportExisting')}
        </p>
      ) : (
        visit.order && (
          <ReportForm
            visitId={visit.id}
            orderId={visit.order.id}
            isKhoraak={isKhoraak}
            onSubmitted={onChanged}
          />
        )
      )}
    </article>
  );
};

/* ------------------------------------------------------------------ */

const ReceiptUploader: React.FC<{
  orderId: string;
  existingCount: number;
  onUploaded: () => void;
}> = ({ orderId, existingCount, onUploaded }) => {
  const { t } = useLocalization();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [total, setTotal] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const upload = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const parsed = total.trim() ? Number(total.replace(/[,\s]/g, '')) : null;
      await uploadReceiptPhoto(
        orderId,
        file,
        parsed != null && Number.isFinite(parsed) ? parsed : null
      );
      setMessage(t('field.receiptUploaded'));
      setFile(null);
      setTotal('');
      if (fileRef.current) fileRef.current.value = '';
      onUploaded();
    } catch {
      setError(t('field.receiptUploadError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border border-white/10 bg-[#0D0F0E] p-3 space-y-2">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#F5F2EB]">
        <ReceiptText className="w-4 h-4 text-[#C8A96A]" />
        {t('field.receiptTitle')}
      </h3>
      <p className="text-[11px] text-[#9E988E]">{t('field.receiptHint')}</p>
      {existingCount > 0 && (
        <p className="text-[11px] text-[#8FE3B8]">
          {t('field.receiptExisting', { count: existingCount })}
        </p>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="w-full py-2 border border-[#C8A96A]/50 text-[#C8A96A] text-sm flex items-center justify-center gap-2 cursor-pointer"
      >
        <Camera className="w-4 h-4" />
        {file ? t('field.photoSelected', { name: file.name }) : t('field.choosePhoto')}
      </button>
      <label className="block text-[11px] text-[#9E988E]">
        {t('field.receiptTotalLabel')}
        <input
          type="text"
          inputMode="numeric"
          value={total}
          onChange={(e) => setTotal(e.target.value)}
          className="mt-1 w-full bg-[#151816] border border-white/15 px-2 py-2 text-sm text-[#F5F2EB]"
        />
      </label>
      <button
        type="button"
        disabled={!file || busy}
        onClick={() => void upload()}
        className="w-full py-2.5 bg-[#0E5E46] hover:bg-[#35B489] text-white text-sm font-semibold cursor-pointer disabled:opacity-40"
      >
        {t('field.receiptUpload')}
      </button>
      {message && <p className="text-xs text-[#8FE3B8]">{message}</p>}
      {error && <p className="text-xs text-red-300">{error}</p>}
    </div>
  );
};

/* ------------------------------------------------------------------ */

const ReportForm: React.FC<{
  visitId: string;
  orderId: string;
  isKhoraak: boolean;
  onSubmitted: () => void;
}> = ({ visitId, orderId, isKhoraak, onSubmitted }) => {
  const { t } = useLocalization();
  const fileRef = useRef<HTMLInputElement>(null);
  const [bodyFa, setBodyFa] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [delivered, setDelivered] = useState(false);
  const [putAway, setPutAway] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!bodyFa.trim() && !bodyEn.trim() && !delivered && !putAway) {
      setError(t('field.reportRequired'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await submitVisitReport({
        visitId,
        orderId,
        bodyFa,
        bodyEn,
        delivered: isKhoraak && delivered,
        putAway: isKhoraak && putAway,
        photo,
      });
      setMessage(t('field.reportSubmitted'));
      onSubmitted();
    } catch {
      setError(t('field.reportError'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border border-white/10 bg-[#0D0F0E] p-3 space-y-2">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#F5F2EB]">
        <FileText className="w-4 h-4 text-[#C8A96A]" />
        {t('field.reportTitle')}
      </h3>
      <p className="text-[11px] text-[#9E988E]">{t('field.reportHint')}</p>

      {isKhoraak && (
        <div className="space-y-1.5 text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={delivered}
              onChange={(e) => setDelivered(e.target.checked)}
              className="w-4 h-4 accent-[#0E5E46]"
            />
            <span>{t('field.deliveredToggle')}</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={putAway}
              onChange={(e) => setPutAway(e.target.checked)}
              className="w-4 h-4 accent-[#0E5E46]"
            />
            <span>{t('field.putAwayToggle')}</span>
          </label>
        </div>
      )}

      <label className="block text-[11px] text-[#9E988E]">
        {t('field.reportBodyFaLabel')}
        <textarea
          dir="rtl"
          rows={3}
          value={bodyFa}
          onChange={(e) => setBodyFa(e.target.value)}
          className="mt-1 w-full bg-[#151816] border border-white/15 px-2 py-2 text-sm text-[#F5F2EB]"
        />
      </label>
      <label className="block text-[11px] text-[#9E988E]">
        {t('field.reportBodyEnLabel')}
        <textarea
          dir="ltr"
          rows={2}
          value={bodyEn}
          onChange={(e) => setBodyEn(e.target.value)}
          className="mt-1 w-full bg-[#151816] border border-white/15 px-2 py-2 text-sm text-[#F5F2EB]"
        />
      </label>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="w-full py-2 border border-[#C8A96A]/50 text-[#C8A96A] text-sm flex items-center justify-center gap-2 cursor-pointer"
      >
        <Camera className="w-4 h-4" />
        {photo
          ? t('field.photoSelected', { name: photo.name })
          : `${t('field.choosePhoto')} · ${t('field.reportPhotoLabel')}`}
      </button>

      <button
        type="button"
        disabled={busy}
        onClick={() => void submit()}
        className="w-full py-2.5 bg-[#0E5E46] hover:bg-[#35B489] text-white text-sm font-semibold cursor-pointer disabled:opacity-40"
      >
        {t('field.reportSubmit')}
      </button>
      {message && <p className="text-xs text-[#8FE3B8]">{message}</p>}
      {error && <p className="text-xs text-red-300">{error}</p>}
    </div>
  );
};
