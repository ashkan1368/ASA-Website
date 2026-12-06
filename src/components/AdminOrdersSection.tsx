import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshCw,
  Check,
  AlertTriangle,
  CreditCard,
  ClipboardList,
  CalendarClock,
  X,
} from 'lucide-react';
import { supabase, type AppRole } from '../lib/supabase';
import { useLocalization } from '../i18n/LocalizationContext';
import { Language } from '../data/catalogData';

/**
 * Admin → Orders board (Phase A)
 *
 * Live orders from public.orders in Supabase, grouped into kanban columns
 * by the order_status enum. Changing a stage writes the status back
 * (coordinator/admin per RLS). The order detail shows items, visits and
 * payments; finance/admin can confirm a manual payment, and once every
 * payment on the order is confirmed the order advances to
 * 'paid_confirmed'. ASA has NO payment gateways — payments are manual
 * transfers confirmed by staff, and nothing here renders a gateway.
 *
 * Fallback discipline: loading / error / empty states only — never demo
 * data (the Phase 0 backdoor sample orders stay removed).
 */

type OrderStatus =
  | 'request'
  | 'consultation'
  | 'quoted'
  | 'paid_confirmed'
  | 'assigned'
  | 'scheduled'
  | 'in_progress'
  | 'report_submitted'
  | 'qa_approved'
  | 'delivered'
  | 'closed'
  | 'cancelled'
  | 'rescheduled'
  | 'refunded'
  | 'issue_flagged';

type PaymentStatus =
  | 'awaiting_confirmation'
  | 'confirmed'
  | 'refunded'
  | 'failed';

const ALL_STATUSES: OrderStatus[] = [
  'request',
  'consultation',
  'quoted',
  'paid_confirmed',
  'assigned',
  'scheduled',
  'in_progress',
  'report_submitted',
  'qa_approved',
  'delivered',
  'closed',
  'cancelled',
  'rescheduled',
  'refunded',
  'issue_flagged',
];

const COLUMNS: { id: string; statuses: OrderStatus[] }[] = [
  { id: 'intake', statuses: ['request', 'consultation'] },
  { id: 'quoted', statuses: ['quoted'] },
  { id: 'paid', statuses: ['paid_confirmed'] },
  { id: 'assignedScheduled', statuses: ['assigned', 'scheduled'] },
  { id: 'inProgress', statuses: ['in_progress'] },
  { id: 'reportQa', statuses: ['report_submitted', 'qa_approved'] },
  { id: 'deliveredClosed', statuses: ['delivered', 'closed'] },
];

const FLAGGED_STATUSES: OrderStatus[] = [
  'cancelled',
  'rescheduled',
  'refunded',
  'issue_flagged',
];

const PRE_PAID_STATUSES: OrderStatus[] = ['request', 'consultation', 'quoted'];

interface DbOrder {
  id: string;
  reference_code: string;
  account_id: string;
  recipient_id: string | null;
  service_id: string | null;
  status: OrderStatus;
  delivery_window: string | null;
  special_instructions: string | null;
  personal_message_card: string | null;
  store_receipt_total: number | null;
  asa_service_fee: number | null;
  delivery_fee: number | null;
  grand_total: number | null;
  currency: string;
  assigned_companion_id: string | null;
  created_at: string;
  profiles: { full_name: string; email: string | null } | null;
  recipients: { full_name: string } | null;
  services: { name_fa: string; name_en: string } | null;
  companions: { full_name: string } | null;
}

interface DbOrderItem {
  id: string;
  item_name: string;
  quantity: number;
  substitution_rule: string;
  item_note: string | null;
  store_price: number | null;
}

interface DbPayment {
  id: string;
  method: string;
  reference: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  created_at: string;
}

interface DbVisit {
  id: string;
  scheduled_at: string | null;
  status: string;
  companions: { full_name: string } | null;
}

const selectCls =
  'w-full bg-[var(--asa-surface)] border border-white/15 focus:border-[var(--asa-gold)] px-2 py-1.5 text-[11px] text-[var(--asa-ink)] outline-none cursor-pointer';
const labelCls = 'text-[var(--asa-muted)] block mb-1 text-[11px]';

export const AdminOrdersSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const { t } = useLocalization();
  const isFa = lang === 'fa';

  const [orders, setOrders] = useState<DbOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [notice, setNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  const [myRole, setMyRole] = useState<AppRole | null>(null);
  const [myId, setMyId] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [items, setItems] = useState<DbOrderItem[]>([]);
  const [payments, setPayments] = useState<DbPayment[]>([]);
  const [visits, setVisits] = useState<DbVisit[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [statusSavingId, setStatusSavingId] = useState<string | null>(null);

  const canManageOrders = myRole === 'coordinator' || myRole === 'admin';
  const canConfirmPayments = myRole === 'finance' || myRole === 'admin';

  const flash = (kind: 'success' | 'error', text: string) => {
    setNotice({ kind, text });
    setTimeout(() => setNotice(null), 3200);
  };

  const fmtMoney = useCallback(
    (n: number | null | undefined, currency: string) => {
      if (n === null || n === undefined) return '—';
      const num = isFa
        ? Number(n).toLocaleString('fa-IR')
        : Number(n).toLocaleString('en-US');
      return `${num} ${currency}`;
    },
    [isFa]
  );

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

  // -------------------------------------------------------------- orders
  const loadOrders = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(
          'id, reference_code, account_id, recipient_id, service_id, status, ' +
            'delivery_window, special_instructions, personal_message_card, ' +
            'store_receipt_total, asa_service_fee, delivery_fee, grand_total, ' +
            'currency, assigned_companion_id, created_at, ' +
            'profiles ( full_name, email ), recipients ( full_name ), ' +
            'services ( name_fa, name_en ), companions ( full_name )'
        )
        .order('created_at', { ascending: false });
      if (error) throw error;
      setOrders((data as unknown as DbOrder[]) ?? []);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const changeStatus = async (order: DbOrder, next: OrderStatus) => {
    if (next === order.status) return;
    setStatusSavingId(order.id);
    const { error } = await supabase
      .from('orders')
      .update({ status: next })
      .eq('id', order.id);
    setStatusSavingId(null);
    if (error) {
      flash('error', t('admin.orders.statusUpdateError'));
      return;
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: next } : o))
    );
    flash('success', t('admin.orders.statusUpdated'));
  };

  // -------------------------------------------------------------- detail
  const loadDetail = useCallback(async (orderId: string) => {
    setDetailLoading(true);
    try {
      const [itemsRes, paymentsRes, visitsRes] = await Promise.all([
        supabase
          .from('order_items')
          .select(
            'id, item_name, quantity, substitution_rule, item_note, store_price'
          )
          .eq('order_id', orderId),
        supabase
          .from('payments')
          .select('id, method, reference, amount, currency, status, created_at')
          .eq('order_id', orderId)
          .order('created_at', { ascending: true }),
        supabase
          .from('visits')
          .select('id, scheduled_at, status, companions ( full_name )')
          .eq('order_id', orderId)
          .order('scheduled_at', { ascending: true }),
      ]);
      setItems(
        itemsRes.error ? [] : ((itemsRes.data as DbOrderItem[]) ?? [])
      );
      setPayments(
        paymentsRes.error ? [] : ((paymentsRes.data as DbPayment[]) ?? [])
      );
      setVisits(
        visitsRes.error
          ? []
          : ((visitsRes.data as unknown as DbVisit[]) ?? [])
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const selectOrder = (order: DbOrder) => {
    if (selectedId === order.id) {
      setSelectedId(null);
      return;
    }
    setSelectedId(order.id);
    loadDetail(order.id);
  };

  const selectedOrder = orders.find((o) => o.id === selectedId) ?? null;

  // ------------------------------------------------- manual payment flow
  const confirmPayment = async (payment: DbPayment) => {
    if (!selectedOrder) return;
    setConfirmingId(payment.id);
    const { error } = await supabase
      .from('payments')
      .update({ status: 'confirmed', confirmed_by: myId })
      .eq('id', payment.id);
    if (error) {
      setConfirmingId(null);
      flash('error', t('admin.orders.paymentConfirmError'));
      return;
    }

    // Re-read this order's payments: if every payment is now confirmed
    // and the order is still pre-payment, advance it to paid_confirmed.
    const { data: fresh } = await supabase
      .from('payments')
      .select('id, method, reference, amount, currency, status, created_at')
      .eq('order_id', selectedOrder.id)
      .order('created_at', { ascending: true });
    const freshPayments = (fresh as DbPayment[]) ?? [];
    setPayments(freshPayments);
    setConfirmingId(null);

    const allConfirmed =
      freshPayments.length > 0 &&
      freshPayments.every((p) => p.status === 'confirmed');

    if (allConfirmed && PRE_PAID_STATUSES.includes(selectedOrder.status)) {
      const { error: advError } = await supabase
        .from('orders')
        .update({ status: 'paid_confirmed' })
        .eq('id', selectedOrder.id);
      if (!advError) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === selectedOrder.id
              ? { ...o, status: 'paid_confirmed' as OrderStatus }
              : o
          )
        );
        flash('success', t('admin.orders.paymentConfirmedAdvanced'));
        return;
      }
    }
    flash('success', t('admin.orders.paymentConfirmed'));
  };

  // ------------------------------------------------------------- render
  const renderCard = (order: DbOrder) => (
    <div
      key={order.id}
      onClick={() => selectOrder(order)}
      className={`bg-[var(--asa-bg)] border p-3 space-y-2 text-xs cursor-pointer transition-colors ${
        selectedId === order.id
          ? 'border-[var(--asa-gold)]'
          : 'border-white/10 hover:border-[var(--asa-gold)]/50'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[13px] text-[var(--asa-gold)] font-bold">
          {order.reference_code}
        </span>
        <span className="text-[10px] text-[var(--asa-muted)]">
          {fmtDate(order.created_at)}
        </span>
      </div>
      <div className="text-[var(--asa-ink)] font-medium leading-snug">
        {order.profiles?.full_name ?? '—'}
      </div>
      <div className="text-[var(--asa-muted)] leading-snug">
        {t('admin.orders.recipient')}: {order.recipients?.full_name ?? '—'}
      </div>
      <div className="text-[var(--asa-muted)] leading-snug">
        {order.services
          ? isFa
            ? order.services.name_fa
            : order.services.name_en
          : '—'}
        {' · '}
        <span className="text-[var(--asa-green-mid)] font-semibold">
          {fmtMoney(order.grand_total, order.currency)}
        </span>
      </div>
      {FLAGGED_STATUSES.includes(order.status) && (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[var(--asa-gold)]/15 border border-[var(--asa-gold)]/50 text-[var(--asa-gold)] text-[10px] font-semibold">
          <AlertTriangle className="w-3 h-3" />
          {t(`admin.orders.status.${order.status}`)}
        </span>
      )}
      <div onClick={(e) => e.stopPropagation()}>
        <label className={labelCls}>{t('admin.orders.statusLabel')}</label>
        <select
          value={order.status}
          disabled={!canManageOrders || statusSavingId === order.id}
          onChange={(e) =>
            changeStatus(order, e.target.value as OrderStatus)
          }
          className={selectCls}
        >
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`admin.orders.status.${s}`)}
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
            <ClipboardList className="w-5 h-5 text-[var(--asa-gold)]" />
            <span>{t('admin.orders.title')}</span>
          </h3>
          <p className="text-xs text-[var(--asa-muted)] mt-1 max-w-2xl">
            {t('admin.orders.subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="px-3 py-2 text-xs bg-[var(--asa-bg)] border border-white/15 hover:border-[var(--asa-gold)] text-[var(--asa-muted)] hover:text-[var(--asa-ink)] flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
          <span>{t('admin.orders.refresh')}</span>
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
          {t('admin.orders.loading')}
        </div>
      ) : loadFailed ? (
        <div className="bg-[var(--asa-surface)] border border-white/10 p-8 text-center space-y-3">
          <p className="text-xs text-[var(--asa-muted)]">{t('admin.orders.loadError')}</p>
          <button
            type="button"
            onClick={loadOrders}
            className="px-3.5 py-1.5 bg-[var(--asa-gold)] text-[var(--asa-on-gold)] text-xs font-semibold cursor-pointer"
          >
            {t('admin.orders.retry')}
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-[var(--asa-surface)] border border-white/10 p-8 text-center text-xs text-[var(--asa-muted)]">
          {t('admin.orders.empty')}
        </div>
      ) : (
        <>
          {/* Kanban board */}
          <div className="flex gap-3 overflow-x-auto pb-2">
            {COLUMNS.map((col) => {
              const colOrders = orders.filter((o) =>
                col.statuses.includes(o.status)
              );
              return (
                <div
                  key={col.id}
                  className="min-w-[236px] w-[236px] shrink-0 bg-[var(--asa-surface)] border border-white/10 p-2.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between px-1 pt-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--asa-gold)]">
                      {t(`admin.orders.column.${col.id}`)}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--asa-muted)]">
                      {isFa
                        ? colOrders.length.toLocaleString('fa-IR')
                        : colOrders.length}
                    </span>
                  </div>
                  {colOrders.length === 0 ? (
                    <p className="text-[11px] text-[var(--asa-muted)] px-1 py-3 text-center">
                      {t('admin.orders.emptyColumn')}
                    </p>
                  ) : (
                    colOrders.map(renderCard)
                  )}
                </div>
              );
            })}
          </div>

          {/* Flagged / side states */}
          {orders.some((o) => FLAGGED_STATUSES.includes(o.status)) && (
            <div className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/40 p-4 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--asa-gold)] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{t('admin.orders.flaggedTitle')}</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {orders
                  .filter((o) => FLAGGED_STATUSES.includes(o.status))
                  .map(renderCard)}
              </div>
            </div>
          )}

          {/* Order detail */}
          {selectedOrder && (
            <div className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 p-5 space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <span className="font-mono text-base text-[var(--asa-gold)] font-bold">
                    {selectedOrder.reference_code}
                  </span>
                  <span className="text-[var(--asa-muted)] ms-2">
                    {selectedOrder.profiles?.full_name ?? '—'}
                    {selectedOrder.profiles?.email
                      ? ` (${selectedOrder.profiles.email})`
                      : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label={t('admin.orders.closeDetail')}
                  className="w-8 h-8 bg-[var(--asa-bg)] border border-white/15 flex items-center justify-center text-[var(--asa-muted)] hover:text-[var(--asa-ink)] hover:border-[var(--asa-gold)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {detailLoading ? (
                <p className="text-[var(--asa-muted)]">{t('admin.orders.loading')}</p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {/* Summary + totals */}
                  <div className="space-y-3">
                    <h5 className="text-[var(--asa-gold)] font-semibold uppercase tracking-wider text-[11px]">
                      {t('admin.orders.summaryTitle')}
                    </h5>
                    <div className="space-y-1.5 text-[var(--asa-ink)]/90">
                      <p>
                        <span className="text-[var(--asa-muted)]">
                          {t('admin.orders.recipient')}:{' '}
                        </span>
                        {selectedOrder.recipients?.full_name ?? '—'}
                      </p>
                      <p>
                        <span className="text-[var(--asa-muted)]">
                          {t('admin.orders.service')}:{' '}
                        </span>
                        {selectedOrder.services
                          ? isFa
                            ? selectedOrder.services.name_fa
                            : selectedOrder.services.name_en
                          : '—'}
                      </p>
                      <p>
                        <span className="text-[var(--asa-muted)]">
                          {t('admin.orders.statusLabel')}:{' '}
                        </span>
                        {t(`admin.orders.status.${selectedOrder.status}`)}
                      </p>
                      <p>
                        <span className="text-[var(--asa-muted)]">
                          {t('admin.orders.companion')}:{' '}
                        </span>
                        {selectedOrder.companions?.full_name ?? '—'}
                      </p>
                      <p>
                        <span className="text-[var(--asa-muted)]">
                          {t('admin.orders.deliveryWindow')}:{' '}
                        </span>
                        {selectedOrder.delivery_window ?? '—'}
                      </p>
                      {selectedOrder.special_instructions && (
                        <p>
                          <span className="text-[var(--asa-muted)]">
                            {t('admin.orders.instructions')}:{' '}
                          </span>
                          {selectedOrder.special_instructions}
                        </p>
                      )}
                      {selectedOrder.personal_message_card && (
                        <p>
                          <span className="text-[var(--asa-muted)]">
                            {t('admin.orders.personalMessage')}:{' '}
                          </span>
                          {selectedOrder.personal_message_card}
                        </p>
                      )}
                    </div>
                    <div className="border-t border-white/10 pt-2.5 space-y-1.5">
                      <p className="flex justify-between">
                        <span className="text-[var(--asa-muted)]">
                          {t('admin.orders.storeReceipt')}
                        </span>
                        <span className="font-mono">
                          {fmtMoney(
                            selectedOrder.store_receipt_total,
                            selectedOrder.currency
                          )}
                        </span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-[var(--asa-muted)]">
                          {t('admin.orders.serviceFee')}
                        </span>
                        <span className="font-mono">
                          {fmtMoney(
                            selectedOrder.asa_service_fee,
                            selectedOrder.currency
                          )}
                        </span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-[var(--asa-muted)]">
                          {t('admin.orders.deliveryFee')}
                        </span>
                        <span className="font-mono">
                          {fmtMoney(
                            selectedOrder.delivery_fee,
                            selectedOrder.currency
                          )}
                        </span>
                      </p>
                      <p className="flex justify-between text-[13px] font-semibold">
                        <span className="text-[var(--asa-gold)]">
                          {t('admin.orders.grandTotal')}
                        </span>
                        <span className="font-mono text-[var(--asa-green-mid)]">
                          {fmtMoney(
                            selectedOrder.grand_total,
                            selectedOrder.currency
                          )}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Items + visits */}
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <h5 className="text-[var(--asa-gold)] font-semibold uppercase tracking-wider text-[11px]">
                        {t('admin.orders.itemsTitle')}
                      </h5>
                      {items.length === 0 ? (
                        <p className="text-[var(--asa-muted)]">
                          {t('admin.orders.noItems')}
                        </p>
                      ) : (
                        <ul className="space-y-1.5">
                          {items.map((item) => (
                            <li
                              key={item.id}
                              className="bg-[var(--asa-bg)] border border-white/10 px-2.5 py-2"
                            >
                              <span className="text-[var(--asa-ink)] font-medium">
                                {item.item_name}
                              </span>
                              <span className="text-[var(--asa-muted)]">
                                {' '}
                                ×{' '}
                                {isFa
                                  ? item.quantity.toLocaleString('fa-IR')
                                  : item.quantity}
                              </span>
                              <span className="block text-[11px] text-[var(--asa-muted)] mt-0.5">
                                {t('admin.orders.substitution')}:{' '}
                                {t(
                                  `admin.orders.substitutionRule.${item.substitution_rule}`
                                )}
                                {item.item_note ? ` · ${item.item_note}` : ''}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h5 className="text-[var(--asa-gold)] font-semibold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5" />
                        <span>{t('admin.orders.visitsTitle')}</span>
                      </h5>
                      {visits.length === 0 ? (
                        <p className="text-[var(--asa-muted)]">
                          {t('admin.orders.noVisits')}
                        </p>
                      ) : (
                        <ul className="space-y-1.5">
                          {visits.map((visit) => (
                            <li
                              key={visit.id}
                              className="bg-[var(--asa-bg)] border border-white/10 px-2.5 py-2"
                            >
                              <span className="text-[var(--asa-ink)] font-medium">
                                {fmtDateTime(visit.scheduled_at)}
                              </span>
                              <span className="block text-[11px] text-[var(--asa-muted)] mt-0.5">
                                {t('admin.orders.companion')}:{' '}
                                {visit.companions?.full_name ?? '—'} ·{' '}
                                {t(`admin.orders.visitStatus.${visit.status}`)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* Payments — manual confirmation workflow */}
                  <div className="space-y-2">
                    <h5 className="text-[var(--asa-gold)] font-semibold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>{t('admin.orders.paymentsTitle')}</span>
                    </h5>
                    <p className="text-[11px] text-[var(--asa-muted)]">
                      {t('admin.orders.paymentsNote')}
                    </p>
                    {payments.length === 0 ? (
                      <p className="text-[var(--asa-muted)]">
                        {t('admin.orders.noPayments')}
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {payments.map((payment) => (
                          <li
                            key={payment.id}
                            className="bg-[var(--asa-bg)] border border-white/10 px-2.5 py-2 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[13px] text-[var(--asa-ink)] font-semibold">
                                {fmtMoney(payment.amount, payment.currency)}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 text-[10px] font-semibold border ${
                                  payment.status === 'confirmed'
                                    ? 'bg-[var(--asa-green-deep)]/40 border-[var(--asa-green-mid)] text-[var(--asa-green-bright)]'
                                    : payment.status ===
                                      'awaiting_confirmation'
                                    ? 'bg-[var(--asa-gold)]/15 border-[var(--asa-gold)]/50 text-[var(--asa-gold)]'
                                    : 'bg-[var(--asa-danger-bg)]/40 border-[#8a4444] text-[var(--asa-ink)]'
                                }`}
                              >
                                {t(
                                  `admin.orders.paymentStatus.${payment.status}`
                                )}
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--asa-muted)]">
                              {t('admin.orders.paymentMethod')}: {payment.method}
                              {payment.reference
                                ? ` · ${t('admin.orders.paymentReference')}: ${payment.reference}`
                                : ''}
                              {' · '}
                              {fmtDate(payment.created_at)}
                            </p>
                            {canConfirmPayments &&
                              payment.status === 'awaiting_confirmation' && (
                                <button
                                  type="button"
                                  disabled={confirmingId === payment.id}
                                  onClick={() => confirmPayment(payment)}
                                  className="px-3 py-1.5 bg-[var(--asa-gold)] text-[var(--asa-on-gold)] text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>
                                    {confirmingId === payment.id
                                      ? t('admin.orders.confirming')
                                      : t('admin.orders.confirmPayment')}
                                  </span>
                                </button>
                              )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
