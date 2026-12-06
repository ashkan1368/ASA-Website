import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshCw,
  Check,
  AlertTriangle,
  TrendingUp,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import { supabase, type AppRole } from '../lib/supabase';
import { useLocalization } from '../i18n/LocalizationContext';
import { Language } from '../data/catalogData';

/**
 * Admin → CRM pipeline (Phase A)
 *
 * Live leads from public.leads in Supabase, grouped into board columns by
 * the lead_stage enum. Moving a lead writes its stage back
 * (coordinator/admin per RLS). The lead detail shows the lead_notes
 * timeline and lets staff add a note (insert into lead_notes).
 *
 * Fallback discipline: loading / error / empty states only — never demo
 * data.
 */

type LeadStage =
  | 'new'
  | 'contacted'
  | 'needs_understood'
  | 'quote_sent'
  | 'won_active'
  | 'renewal_due'
  | 'at_risk'
  | 'dormant'
  | 'reactivated';

const ALL_STAGES: LeadStage[] = [
  'new',
  'contacted',
  'needs_understood',
  'quote_sent',
  'won_active',
  'renewal_due',
  'at_risk',
  'dormant',
  'reactivated',
];

const NOTE_CHANNELS = ['call', 'whatsapp', 'note', 'promise'] as const;

interface DbLead {
  id: string;
  account_id: string | null;
  contact_name: string;
  whatsapp: string | null;
  country: string | null;
  service_interest: string | null;
  source: string | null;
  stage: LeadStage;
  owner_id: string | null;
  follow_up_due: string | null;
  created_at: string;
}

interface DbServiceLite {
  id: string;
  name_fa: string;
  name_en: string;
}

interface DbLeadNote {
  id: string;
  channel: string | null;
  body: string;
  created_at: string;
  profiles: { full_name: string } | null;
}

const selectCls =
  'w-full bg-[var(--asa-surface)] border border-white/15 focus:border-[var(--asa-gold)] px-2 py-1.5 text-[11px] text-[var(--asa-ink)] outline-none cursor-pointer';
const labelCls = 'text-[var(--asa-muted)] block mb-1 text-[11px]';

export const AdminCrmSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const { t } = useLocalization();
  const isFa = lang === 'fa';

  const [leads, setLeads] = useState<DbLead[]>([]);
  const [services, setServices] = useState<DbServiceLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [notice, setNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const [myRole, setMyRole] = useState<AppRole | null>(null);
  const [myId, setMyId] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notes, setNotes] = useState<DbLeadNote[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [noteBody, setNoteBody] = useState('');
  const [noteChannel, setNoteChannel] = useState<string>('note');
  const [addingNote, setAddingNote] = useState(false);
  const [stageSavingId, setStageSavingId] = useState<string | null>(null);

  const canManageLeads = myRole === 'coordinator' || myRole === 'admin';

  const flash = (kind: 'success' | 'error', text: string) => {
    setNotice({ kind, text });
    setTimeout(() => setNotice(null), 3200);
  };

  const fmtDate = useCallback(
    (iso: string | null) => {
      if (!iso) return '—';
      return new Date(iso).toLocaleDateString(isFa ? 'fa-IR' : 'en-US');
    },
    [isFa]
  );

  const fmtDateTime = useCallback(
    (iso: string | null) => {
      if (!iso) return '—';
      return new Date(iso).toLocaleString(isFa ? 'fa-IR' : 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    },
    [isFa]
  );

  const serviceName = useCallback(
    (serviceId: string | null) => {
      if (!serviceId) return '—';
      const svc = services.find((s) => s.id === serviceId);
      if (!svc) return serviceId;
      return isFa ? svc.name_fa : svc.name_en;
    },
    [services, isFa]
  );

  // ------------------------------------------------------------ identity
  useEffect(() => {
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id ?? null;
      setMyId(uid);
      if (!uid) return;
      const { data } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', uid)
        .single();
      if (data) setMyRole((data as { role: AppRole }).role);
    })();
  }, []);

  // --------------------------------------------------------------- leads
  const loadLeads = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const [leadsRes, svcRes] = await Promise.all([
        supabase
          .from('leads')
          .select(
            'id, account_id, contact_name, whatsapp, country, ' +
              'service_interest, source, stage, owner_id, follow_up_due, created_at'
          )
          .order('created_at', { ascending: false }),
        supabase.from('services').select('id, name_fa, name_en').order('id'),
      ]);
      if (leadsRes.error) throw leadsRes.error;
      setLeads((leadsRes.data as unknown as DbLead[]) ?? []);
      if (!svcRes.error) {
        setServices((svcRes.data as DbServiceLite[]) ?? []);
      }
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const changeStage = async (lead: DbLead, next: LeadStage) => {
    if (next === lead.stage) return;
    setStageSavingId(lead.id);
    const { error } = await supabase
      .from('leads')
      .update({ stage: next })
      .eq('id', lead.id);
    setStageSavingId(null);
    if (error) {
      flash('error', t('admin.crm.stageUpdateError'));
      return;
    }
    setLeads((prev) =>
      prev.map((l) => (l.id === lead.id ? { ...l, stage: next } : l))
    );
    flash('success', t('admin.crm.stageUpdated'));
  };

  // --------------------------------------------------------------- notes
  const loadNotes = useCallback(async (leadId: string) => {
    setNotesLoading(true);
    try {
      const { data, error } = await supabase
        .from('lead_notes')
        .select('id, channel, body, created_at, profiles ( full_name )')
        .eq('lead_id', leadId)
        .order('created_at', { ascending: true });
      setNotes(error ? [] : ((data as unknown as DbLeadNote[]) ?? []));
    } finally {
      setNotesLoading(false);
    }
  }, []);

  const selectLead = (lead: DbLead) => {
    if (selectedId === lead.id) {
      setSelectedId(null);
      return;
    }
    setSelectedId(lead.id);
    setNoteBody('');
    setNoteChannel('note');
    loadNotes(lead.id);
  };

  const selectedLead = leads.find((l) => l.id === selectedId) ?? null;

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !noteBody.trim()) return;
    setAddingNote(true);
    const { error } = await supabase.from('lead_notes').insert({
      lead_id: selectedLead.id,
      author_id: myId,
      channel: noteChannel,
      body: noteBody.trim(),
    });
    setAddingNote(false);
    if (error) {
      flash('error', t('admin.crm.noteAddError'));
      return;
    }
    setNoteBody('');
    flash('success', t('admin.crm.noteAdded'));
    loadNotes(selectedLead.id);
  };

  // ------------------------------------------------------------- render
  const renderCard = (lead: DbLead) => (
    <div
      key={lead.id}
      onClick={() => selectLead(lead)}
      className={`bg-[var(--asa-bg)] border p-3 space-y-2 text-xs cursor-pointer transition-colors ${
        selectedId === lead.id
          ? 'border-[var(--asa-gold)]'
          : 'border-white/10 hover:border-[var(--asa-gold)]/50'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[var(--asa-ink)] font-semibold leading-snug">
          {lead.contact_name}
        </span>
        <span className="text-[10px] text-[var(--asa-muted)]">
          {fmtDate(lead.created_at)}
        </span>
      </div>
      <div className="text-[var(--asa-muted)] leading-snug">
        {serviceName(lead.service_interest)}
        {lead.country ? ` · ${lead.country}` : ''}
      </div>
      {lead.whatsapp && (
        <div className="text-[var(--asa-muted)] leading-snug" dir="ltr">
          {lead.whatsapp}
        </div>
      )}
      {lead.follow_up_due && (
        <div className="text-[var(--asa-gold)] text-[11px]">
          {t('admin.crm.followUp')}: {fmtDate(lead.follow_up_due)}
        </div>
      )}
      <div onClick={(e) => e.stopPropagation()}>
        <label className={labelCls}>{t('admin.crm.stageLabel')}</label>
        <select
          value={lead.stage}
          disabled={!canManageLeads || stageSavingId === lead.id}
          onChange={(e) => changeStage(lead, e.target.value as LeadStage)}
          className={selectCls}
        >
          {ALL_STAGES.map((s) => (
            <option key={s} value={s}>
              {t(`admin.crm.stage.${s}`)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl text-[var(--asa-ink)] flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[var(--asa-gold)]" />
            <span>{t('admin.crm.title')}</span>
          </h3>
          <p className="text-xs text-[var(--asa-muted)] mt-1 max-w-2xl">
            {t('admin.crm.subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={loadLeads}
          className="px-3 py-2 text-xs bg-[var(--asa-bg)] border border-white/15 hover:border-[var(--asa-gold)] text-[var(--asa-muted)] hover:text-[var(--asa-ink)] flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
          <span>{t('admin.crm.refresh')}</span>
        </button>
      </div>

      {notice && (
        <div
          className={`px-3 py-2 text-xs flex items-center gap-2 border ${
            notice.kind === 'success'
              ? 'bg-[var(--asa-green-deep)]/40 border-[var(--asa-green-mid)] text-[var(--asa-ink)]'
              : 'bg-[var(--asa-danger-bg)]/40 border-[#8a4444] text-[var(--asa-ink)]'
          }`}
        >
          {notice.kind === 'success' ? (
            <Check className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-[var(--asa-surface)] border border-white/10 p-8 text-center text-xs text-[var(--asa-muted)]">
          {t('admin.crm.loading')}
        </div>
      ) : loadFailed ? (
        <div className="bg-[var(--asa-surface)] border border-white/10 p-8 text-center space-y-3">
          <p className="text-xs text-[var(--asa-muted)]">{t('admin.crm.loadError')}</p>
          <button
            type="button"
            onClick={loadLeads}
            className="px-3.5 py-1.5 bg-[var(--asa-gold)] text-[var(--asa-on-gold)] text-xs font-semibold cursor-pointer"
          >
            {t('admin.crm.retry')}
          </button>
        </div>
      ) : leads.length === 0 ? (
        <div className="bg-[var(--asa-surface)] border border-white/10 p-8 text-center text-xs text-[var(--asa-muted)]">
          {t('admin.crm.empty')}
        </div>
      ) : (
        <>
          {/* Pipeline board */}
          <div className="flex gap-3 overflow-x-auto pb-2">
            {ALL_STAGES.map((stage) => {
              const stageLeads = leads.filter((l) => l.stage === stage);
              return (
                <div
                  key={stage}
                  className="min-w-[224px] w-[224px] shrink-0 bg-[var(--asa-surface)] border border-white/10 p-2.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between px-1 pt-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--asa-gold)]">
                      {t(`admin.crm.stage.${stage}`)}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--asa-muted)]">
                      {isFa
                        ? stageLeads.length.toLocaleString('fa-IR')
                        : stageLeads.length}
                    </span>
                  </div>
                  {stageLeads.length === 0 ? (
                    <p className="text-[11px] text-[var(--asa-muted)] px-1 py-3 text-center">
                      {t('admin.crm.emptyColumn')}
                    </p>
                  ) : (
                    stageLeads.map(renderCard)
                  )}
                </div>
              );
            })}
          </div>

          {/* Lead detail + notes timeline */}
          {selectedLead && (
            <div className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 p-5 space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <span className="font-serif text-base text-[var(--asa-ink)] font-semibold">
                    {selectedLead.contact_name}
                  </span>
                  <span className="text-[var(--asa-muted)] ms-2">
                    {serviceName(selectedLead.service_interest)}
                    {selectedLead.country ? ` · ${selectedLead.country}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label={t('admin.crm.closeDetail')}
                  className="w-8 h-8 bg-[var(--asa-bg)] border border-white/15 flex items-center justify-center text-[var(--asa-muted)] hover:text-[var(--asa-ink)] hover:border-[var(--asa-gold)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[var(--asa-ink)]/90">
                <p>
                  <span className="text-[var(--asa-muted)] block mb-0.5">
                    {t('admin.crm.whatsapp')}
                  </span>
                  <span dir="ltr" className="inline-block">
                    {selectedLead.whatsapp ?? '—'}
                  </span>
                </p>
                <p>
                  <span className="text-[var(--asa-muted)] block mb-0.5">
                    {t('admin.crm.source')}
                  </span>
                  {selectedLead.source ?? '—'}
                </p>
                <p>
                  <span className="text-[var(--asa-muted)] block mb-0.5">
                    {t('admin.crm.stageLabel')}
                  </span>
                  {t(`admin.crm.stage.${selectedLead.stage}`)}
                </p>
                <p>
                  <span className="text-[var(--asa-muted)] block mb-0.5">
                    {t('admin.crm.followUp')}
                  </span>
                  {fmtDate(selectedLead.follow_up_due)}
                </p>
              </div>

              <div className="space-y-3">
                <h5 className="text-[var(--asa-gold)] font-semibold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{t('admin.crm.notesTitle')}</span>
                </h5>

                {notesLoading ? (
                  <p className="text-[var(--asa-muted)]">{t('admin.crm.loading')}</p>
                ) : notes.length === 0 ? (
                  <p className="text-[var(--asa-muted)]">{t('admin.crm.noNotes')}</p>
                ) : (
                  <ul className="space-y-2">
                    {notes.map((note) => (
                      <li
                        key={note.id}
                        className="bg-[var(--asa-bg)] border border-white/10 px-3 py-2.5 space-y-1"
                      >
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--asa-muted)]">
                          <span className="text-[var(--asa-gold)] font-semibold">
                            {note.profiles?.full_name ?? '—'}
                          </span>
                          {note.channel && (
                            <span className="px-1.5 py-0.5 bg-[var(--asa-surface)] border border-white/10">
                              {t(`admin.crm.channel.${note.channel}`, undefined, note.channel)}
                            </span>
                          )}
                          <span>{fmtDateTime(note.created_at)}</span>
                        </div>
                        <p className="text-[var(--asa-ink)]/90 leading-relaxed">
                          {note.body}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}

                {canManageLeads && (
                  <form onSubmit={addNote} className="space-y-2 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-2">
                      <div>
                        <label className={labelCls}>
                          {t('admin.crm.channelLabel')}
                        </label>
                        <select
                          value={noteChannel}
                          onChange={(e) => setNoteChannel(e.target.value)}
                          className={selectCls}
                        >
                          {NOTE_CHANNELS.map((ch) => (
                            <option key={ch} value={ch}>
                              {t(`admin.crm.channel.${ch}`)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>
                          {t('admin.crm.addNoteTitle')}
                        </label>
                        <textarea
                          value={noteBody}
                          onChange={(e) => setNoteBody(e.target.value)}
                          placeholder={t('admin.crm.addNotePlaceholder')}
                          rows={2}
                          className="w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none resize-y"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={addingNote || !noteBody.trim()}
                      className="px-3.5 py-1.5 bg-[var(--asa-gold)] text-[var(--asa-on-gold)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3 h-3" />
                      <span>
                        {addingNote
                          ? t('admin.crm.addingNote')
                          : t('admin.crm.addNote')}
                      </span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
