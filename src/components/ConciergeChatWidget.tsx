import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, X, Send, Clock, CheckCircle2, UserCheck } from 'lucide-react';
import { Language } from '../data/catalogData';
import {
  fetchConciergeThread,
  getOrCreateConciergeThreadId,
  submitConciergeMessage,
  type ConciergeMessage,
} from '../lib/conciergeChat';

const TEMPLATES = [
  { fa: 'همراهی برای کارهای اداری و مراجعات رسمی در تهران', en: 'Accompaniment for administrative errands and official visits in Tehran' },
  { fa: 'همراهی برای ویزیت پزشک متخصص در تهران', en: 'Book Asa Salamat accompaniment for a clinic appointment in Tehran' },
  { fa: 'خرید مستقیم از بازار توسط تیم آسا و چیدمان در خانه', en: 'Direct market shopping by the ASA team, put away neatly at home' },
];
const LAST_SEEN_KEY = 'asa_concierge_last_seen_v1';

function formatTime(value: string, isFa: boolean): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(isFa ? 'fa-IR' : 'en-US', {
    timeZone: 'Asia/Tehran', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(date);
}

export const ConciergeChatWidget: React.FC<{ lang: Language }> = ({ lang }) => {
  const isFa = lang === 'fa';
  const [isOpen, setIsOpen] = useState(false);
  const [threadId] = useState(getOrCreateConciergeThreadId);
  const [messages, setMessages] = useState<ConciergeMessage[]>([]);
  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [messageText, setMessageText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [unreadReplies, setUnreadReplies] = useState(0);
  const [tehranTime, setTehranTime] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const update = () => {
      try {
        setTehranTime(new Intl.DateTimeFormat(isFa ? 'fa-IR' : 'en-US', {
          timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', hour12: false,
        }).format(new Date()));
      } catch { setTehranTime(''); }
    };
    update();
    const timer = window.setInterval(update, 30000);
    return () => window.clearInterval(timer);
  }, [isFa]);

  const loadThread = useCallback(async () => {
    try {
      const rows = await fetchConciergeThread(threadId);
      setMessages(rows);
      setError(null);
      const lastSeen = localStorage.getItem(LAST_SEEN_KEY) ?? '';
      setUnreadReplies(rows.filter((r) => r.sender_role === 'admin' && r.created_at > lastSeen).length);
      const latestVisitor = [...rows].reverse().find((r) => r.sender_role === 'visitor');
      if (latestVisitor) {
        setSenderName((p) => p || latestVisitor.sender_name || '');
        setSenderContact((p) => p || latestVisitor.sender_contact || '');
      }
    } catch {
      setError(isFa
        ? 'بارگذاری پیام‌ها ممکن نشد. اتصال را بررسی و دوباره تلاش کنید.'
        : 'Messages could not be loaded. Please check your connection and try again.');
    }
  }, [isFa, threadId]);

  useEffect(() => { void loadThread(); }, [loadThread]);

  useEffect(() => {
    if (!isOpen) return;
    setIsLoading(true);
    void loadThread().finally(() => setIsLoading(false));
    const timer = window.setInterval(() => void loadThread(), 15000);
    return () => window.clearInterval(timer);
  }, [isOpen, loadThread]);

  useEffect(() => {
    if (!isOpen) return;
    const latestAdmin = [...messages].reverse().find((r) => r.sender_role === 'admin');
    if (latestAdmin) {
      try { localStorage.setItem(LAST_SEEN_KEY, latestAdmin.created_at); } catch { /* badge only */ }
      setUnreadReplies(0);
    }
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [isOpen, messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = senderName.trim();
    const contact = senderContact.trim();
    const message = messageText.trim();
    if (!message || isSending) return;
    if (!name || !contact) {
      setError(isFa
        ? 'برای پاسخ‌گویی، نام و شماره واتساپ یا ایمیل را وارد کنید.'
        : 'Please add your name and WhatsApp number or email so we can reply.');
      return;
    }
    setIsSending(true);
    setError(null);
    try {
      const row = await submitConciergeMessage({
        threadId, senderName: name, senderContact: contact,
        topic: isFa ? 'میز هماهنگی آسا' : 'ASA coordination desk', message,
      });
      setMessages((prev) => [...prev, row]);
      setMessageText('');
      setSent(true);
      window.setTimeout(() => setSent(false), 3500);
    } catch {
      setError(isFa
        ? 'ارسال پیام ممکن نشد. پیام شما ثبت نشده است؛ دوباره تلاش کنید.'
        : 'Your message was not sent. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <div className={`fixed bottom-16 sm:bottom-6 ${isFa ? 'left-4 sm:left-6' : 'right-4 sm:right-6'} z-40`}>
        <motion.button
          type="button"
          whileHover={{ y: -3, scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setIsOpen((p) => !p)}
          className="bg-[var(--asa-surface-2)] border-2 border-[var(--asa-gold)] text-[var(--asa-ink)] px-4 py-3 shadow-[0_15px_40px_rgba(0,0,0,0.35)] flex items-center gap-3 cursor-pointer"
        >
          <MessageSquare className="w-5 h-5 text-[var(--asa-gold)]" />
          <span className="text-start">
            <span className="text-[10px] uppercase tracking-[0.14em] text-[var(--asa-gold)] block font-semibold">
              {isFa ? `ساعت تهران · ${tehranTime}` : `Tehran time · ${tehranTime}`}
            </span>
            <span className="text-xs font-serif font-semibold">
              {isFa ? 'میز هماهنگی و گفتگوی مستقیم آسا' : 'ASA Coordination Desk'}
            </span>
          </span>
          {unreadReplies > 0 && (
            <span className="bg-[var(--asa-gold)] text-[var(--asa-on-gold)] text-[10px] font-bold px-1.5 py-0.5">
              {isFa ? unreadReplies.toLocaleString('fa-IR') : unreadReplies}
            </span>
          )}
        </motion.button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            className={`fixed bottom-32 sm:bottom-24 ${isFa ? 'left-3 sm:left-6' : 'right-3 sm:right-6'} z-50 w-[calc(100vw-24px)] sm:w-[410px] max-h-[80vh] bg-[var(--asa-surface-2)] border-2 border-[var(--asa-gold)]/75 shadow-[0_25px_80px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden`}
          >
            <div className="p-4 bg-[var(--asa-surface)] border-b border-white/10 flex items-start justify-between gap-3">
              <div>
                <div className="text-[10px] uppercase tracking-[0.15em] text-[var(--asa-gold)] font-semibold">
                  {isFa ? 'پیام مستقیم به تیم هماهنگی آسا' : 'Direct message to the ASA coordination team'}
                </div>
                <h4 className="font-serif text-lg text-[var(--asa-ink)] mt-0.5">
                  {isFa ? 'میز هماهنگی و گفتگوی ویژه خانواده' : 'ASA Family Concierge Chat'}
                </h4>
                <div className="flex items-center gap-2 text-[11px] text-[var(--asa-muted)] mt-1">
                  <Clock className="w-3 h-3 text-[var(--asa-gold)]" />
                  <span>{isFa
                    ? `ساعت فعلی تهران: ${tehranTime} · پاسخ در همین گفتگو نمایش داده می‌شود`
                    : `Tehran time: ${tehranTime} · Replies appear in this conversation`}</span>
                </div>
              </div>
              <button type="button" onClick={() => setIsOpen(false)}
                aria-label={isFa ? 'بستن گفتگو' : 'Close chat'}
                className="w-8 h-8 bg-[var(--asa-bg)] border border-white/15 flex items-center justify-center text-[var(--asa-muted)] hover:text-[var(--asa-ink)] cursor-pointer shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 max-h-72 bg-[var(--asa-bg)]/60">
              <div className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/35 p-3 text-xs space-y-1">
                <div className="flex items-center gap-1.5 text-[var(--asa-gold)] font-semibold">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{isFa ? 'میز هماهنگی آسا — تهران' : 'ASA Coordination Desk — Tehran'}</span>
                </div>
                <p className="text-[var(--asa-ink)]/90 leading-relaxed">
                  {isFa
                    ? 'سلام؛ پرسش خود را همین‌جا بنویسید. پیام شما برای تیم هماهنگی آسا ثبت می‌شود و پاسخ در همین گفتگو نمایش داده خواهد شد.'
                    : 'Hello. Write your question here. Your message is saved for the ASA coordination team, and their reply will appear in this conversation.'}
                </p>
              </div>

              {isLoading && messages.length === 0 && (
                <p className="text-xs text-[var(--asa-muted)]">{isFa ? 'در حال بارگذاری پیام‌ها…' : 'Loading messages…'}</p>
              )}

              {messages.map((row) => row.sender_role === 'visitor' ? (
                <div key={row.id} className="bg-[var(--asa-surface-2)] border border-white/10 p-3 text-xs ms-4">
                  <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--asa-gold)] mb-1">
                    <span>{row.sender_name || (isFa ? 'شما' : 'You')}</span>
                    <span>{formatTime(row.created_at, isFa)}</span>
                  </div>
                  <p className="text-[var(--asa-ink)] whitespace-pre-wrap">{row.message}</p>
                  <span className="block mt-1 text-[10px] text-[var(--asa-muted)]">
                    {row.status === 'replied'
                      ? (isFa ? 'پاسخ داده شده' : 'Replied')
                      : (isFa ? 'ثبت شده — در انتظار پاسخ' : 'Saved — awaiting reply')}
                  </span>
                </div>
              ) : (
                <div key={row.id} className="bg-[var(--asa-green-deep)]/25 border border-[var(--asa-green-mid)] p-3 text-xs me-4">
                  <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--asa-green-bright)] font-semibold mb-1">
                    <span>{isFa ? 'پاسخ تیم آسا' : 'ASA team reply'}</span>
                    <span>{formatTime(row.created_at, isFa)}</span>
                  </div>
                  <p className="text-[var(--asa-ink)] whitespace-pre-wrap">{row.message}</p>
                </div>
              ))}

              {sent && (
                <div className="bg-[var(--asa-green-deep)]/30 border border-[var(--asa-green-mid)] p-3 text-xs flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[var(--asa-gold)] shrink-0" />
                  <span>{isFa
                    ? 'پیام شما ثبت شد و در صندوق تیم هماهنگی قرار گرفت.'
                    : 'Your message has been saved in the coordination team inbox.'}</span>
                </div>
              )}
              {error && (
                <div className="border border-red-400/60 bg-red-500/10 p-3 text-xs text-[var(--asa-ink)]">{error}</div>
              )}
            </div>

            <div className="px-4 py-2 bg-[var(--asa-surface-2)] border-t border-white/10">
              <span className="text-[10px] text-[var(--asa-muted)] block mb-1.5">
                {isFa ? 'قالب‌های آماده پیام سریع:' : 'Quick message templates:'}
              </span>
              <div className="flex flex-wrap gap-1">
                {TEMPLATES.map((tpl) => {
                  const text = isFa ? tpl.fa : tpl.en;
                  return (
                    <button key={text} type="button" onClick={() => setMessageText(text)}
                      className="text-[10px] bg-[var(--asa-bg)] hover:bg-[var(--asa-gold)]/15 text-[var(--asa-muted)] hover:text-[var(--asa-gold)] border border-white/10 px-2 py-1 transition-colors cursor-pointer text-start truncate max-w-full">
                      + {text}
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSend} className="p-3.5 bg-[var(--asa-surface)] border-t border-white/10 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input type="text" value={senderName} onChange={(e) => setSenderName(e.target.value)}
                  placeholder={isFa ? 'نام شما...' : 'Your name...'} maxLength={120}
                  className="bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-2.5 py-1.5 text-xs text-[var(--asa-ink)] outline-none" />
                <input type="text" value={senderContact} onChange={(e) => setSenderContact(e.target.value)}
                  placeholder={isFa ? 'واتساپ / ایمیل...' : 'WhatsApp / email...'} maxLength={160}
                  className="bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-2.5 py-1.5 text-xs text-[var(--asa-ink)] outline-none" />
              </div>
              <div className="flex items-center gap-2">
                <input type="text" value={messageText} onChange={(e) => setMessageText(e.target.value)}
                  placeholder={isFa ? 'پیام خود را برای تیم هماهنگی بنویسید...' : 'Type your message to the coordination team...'}
                  maxLength={2000}
                  className="flex-1 bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none" />
                <button type="submit" disabled={isSending || !messageText.trim()}
                  className="px-4 py-2 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed">
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSending ? (isFa ? 'در حال ارسال…' : 'Sending…') : (isFa ? 'ارسال' : 'Send')}</span>
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
