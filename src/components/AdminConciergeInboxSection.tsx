import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquare, RefreshCw, Send } from 'lucide-react';
import type { Language } from '../data/catalogData';
import {
  fetchAllConciergeMessages,
  replyToConciergeThread,
  type ConciergeMessage,
} from '../lib/conciergeChat';

interface Thread {
  threadId: string;
  messages: ConciergeMessage[];
  senderName: string;
  senderContact: string;
  topic: string;
  unread: number;
  latestAt: string;
}

function formatTime(value: string, isFa: boolean): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(isFa ? 'fa-IR' : 'en-US', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export const AdminConciergeInboxSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const isFa = lang === 'fa';
  const [messages, setMessages] = useState<ConciergeMessage[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [sendingThread, setSendingThread] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      setMessages(await fetchAllConciergeMessages());
      setError(null);
    } catch {
      setMessages([]);
      setError(
        isFa
          ? 'صندوق پیام‌ها بارگذاری نشد. این بخش فقط برای مدیر واردشده در دسترس است.'
          : 'The inbox could not be loaded. This section is available only to a signed-in admin.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isFa]);

  useEffect(() => {
    void load();
  }, [load]);

  const threads = useMemo<Thread[]>(() => {
    const grouped = new Map<string, ConciergeMessage[]>();
    for (const message of messages) {
      const existing = grouped.get(message.thread_id) ?? [];
      existing.push(message);
      grouped.set(message.thread_id, existing);
    }
    return [...grouped.entries()]
      .map(([threadId, rows]) => {
        const sorted = [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at));
        const latestVisitor = [...sorted].reverse().find((r) => r.sender_role === 'visitor');
        return {
          threadId,
          messages: sorted,
          senderName: latestVisitor?.sender_name || (isFa ? 'بازدیدکننده' : 'Visitor'),
          senderContact: latestVisitor?.sender_contact || '',
          topic: latestVisitor?.topic || '',
          unread: sorted.filter((r) => r.sender_role === 'visitor' && r.status === 'unread').length,
          latestAt: sorted[sorted.length - 1]?.created_at ?? '',
        };
      })
      .sort((a, b) => b.latestAt.localeCompare(a.latestAt));
  }, [isFa, messages]);

  const unreadCount = threads.reduce((sum, thread) => sum + thread.unread, 0);

  const handleReply = async (threadId: string) => {
    const text = (replyDrafts[threadId] ?? '').trim();
    if (!text || sendingThread) return;
    setSendingThread(threadId);
    setError(null);
    setNotice(null);
    try {
      await replyToConciergeThread(threadId, text);
      setReplyDrafts((prev) => ({ ...prev, [threadId]: '' }));
      setNotice(isFa ? 'پاسخ ثبت شد و در گفتگوی بازدیدکننده نمایش داده می‌شود.' : 'Reply saved and shown in the visitor conversation.');
      await load();
    } catch {
      setError(isFa ? 'ثبت پاسخ ممکن نشد.' : 'The reply could not be saved.');
    } finally {
      setSendingThread(null);
    }
  };

  return (
    <div className="bg-[var(--asa-surface)] border border-white/10 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-serif text-xl text-[var(--asa-gold)] flex items-center gap-2">
          <MessageSquare className="w-4 h-4" />
          <span>
            {isFa
              ? `صندوق پیام‌های میز هماهنگی (${threads.length} گفتگو · ${unreadCount} خوانده‌نشده)`
              : `Concierge inbox (${threads.length} conversations · ${unreadCount} unread)`}
          </span>
        </h3>
        <button
          type="button"
          onClick={() => void load()}
          className="px-3 py-1.5 border border-[var(--asa-gold)]/50 text-[var(--asa-gold)] text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {isFa ? 'تازه‌سازی' : 'Refresh'}
        </button>
      </div>

      {notice && <p className="text-xs text-[var(--asa-green-bright)]">{notice}</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
      {isLoading && <p className="text-xs text-[var(--asa-muted)]">{isFa ? 'در حال بارگذاری…' : 'Loading…'}</p>}
      {!isLoading && !error && threads.length === 0 && (
        <p className="text-xs text-[var(--asa-muted)]">
          {isFa ? 'هنوز پیامی از میز هماهنگی ثبت نشده است.' : 'No concierge messages have been received yet.'}
        </p>
      )}

      <div className="space-y-3">
        {threads.map((thread) => (
          <div key={thread.threadId} className="bg-[var(--asa-bg)] border border-white/10 p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--asa-ink)]">
                {thread.senderName}{thread.senderContact ? ` (${thread.senderContact})` : ''}
              </span>
              <span className={`px-2 py-0.5 text-[10px] ${thread.unread > 0 ? 'bg-[var(--asa-gold)] text-[var(--asa-on-gold)] font-bold' : 'bg-[var(--asa-green-deep)]/35 text-[var(--asa-green-bright)]'}`}>
                {thread.unread > 0
                  ? isFa ? `${thread.unread.toLocaleString('fa-IR')} پیام جدید` : `${thread.unread} unread`
                  : isFa ? 'پاسخ داده شده' : 'Replied'}
              </span>
            </div>
            {thread.topic && <p className="text-[var(--asa-muted)]">{thread.topic}</p>}

            <div className="space-y-2">
              {thread.messages.map((message) => (
                <div
                  key={message.id}
                  className={message.sender_role === 'admin'
                    ? 'p-2.5 bg-[var(--asa-surface)] border border-[var(--asa-green-mid)] text-[var(--asa-ink)] me-4'
                    : 'p-2.5 bg-[var(--asa-surface)] border border-white/10 text-[var(--asa-ink)] ms-4'}
                >
                  <div className="flex flex-wrap justify-between gap-2 text-[10px] text-[var(--asa-muted)] mb-1">
                    <span>{message.sender_role === 'admin' ? (isFa ? 'پاسخ آسا' : 'ASA reply') : thread.senderName}</span>
                    <span>{formatTime(message.created_at, isFa)}</span>
                  </div>
                  <p className="whitespace-pre-wrap">{message.message}</p>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={replyDrafts[thread.threadId] ?? ''}
                onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [thread.threadId]: e.target.value }))}
                placeholder={isFa ? 'پاسخ مستقیم به بازدیدکننده...' : 'Reply to the visitor...'}
                maxLength={2000}
                className="flex-1 bg-[var(--asa-surface)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-1.5 text-xs text-[var(--asa-ink)] outline-none"
              />
              <button
                type="button"
                disabled={sendingThread === thread.threadId || !(replyDrafts[thread.threadId] ?? '').trim()}
                onClick={() => void handleReply(thread.threadId)}
                className="px-3.5 py-1.5 bg-[var(--asa-gold)] text-[var(--asa-on-gold)] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-3 h-3" />
                <span>{sendingThread === thread.threadId ? (isFa ? 'در حال ارسال…' : 'Sending…') : isFa ? 'ارسال پاسخ' : 'Reply'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
