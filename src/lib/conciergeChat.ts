import { supabase } from './supabase';

/**
 * Real concierge chat (Ashkan review 2026-12-14, item 8).
 *
 * Visitor messages are rows in public.concierge_messages, not local
 * state. A guest thread is identified by an unguessable UUID kept in
 * localStorage; the database only exposes that thread through the
 * capability RPCs below, so nobody can list other visitors' messages.
 * Admins read and reply to every thread through RLS-protected table
 * access (public.is_admin()).
 */

export interface ConciergeMessage {
  id: string;
  thread_id: string;
  account_id: string | null;
  sender_role: 'visitor' | 'admin';
  sender_name: string | null;
  sender_contact: string | null;
  topic: string | null;
  message: string;
  status: 'unread' | 'read' | 'replied';
  created_at: string;
  replied_at: string | null;
}

const THREAD_STORAGE_KEY = 'asa_concierge_thread_v1';

export function getOrCreateConciergeThreadId(): string {
  try {
    const existing = localStorage.getItem(THREAD_STORAGE_KEY);
    if (existing) return existing;
    const created = crypto.randomUUID();
    localStorage.setItem(THREAD_STORAGE_KEY, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

export async function fetchConciergeThread(
  threadId: string
): Promise<ConciergeMessage[]> {
  const { data, error } = await supabase.rpc('get_concierge_thread', {
    p_thread_id: threadId,
  });
  if (error) throw error;
  return (data ?? []) as ConciergeMessage[];
}

export async function submitConciergeMessage(input: {
  threadId: string;
  senderName: string;
  senderContact: string;
  topic: string;
  message: string;
}): Promise<ConciergeMessage> {
  const { data, error } = await supabase.rpc('submit_concierge_message', {
    p_thread_id: input.threadId,
    p_sender_name: input.senderName,
    p_sender_contact: input.senderContact,
    p_topic: input.topic,
    p_message: input.message,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return row as ConciergeMessage;
}

export async function fetchAllConciergeMessages(): Promise<ConciergeMessage[]> {
  const { data, error } = await supabase
    .from('concierge_messages')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as ConciergeMessage[];
}

export async function replyToConciergeThread(
  threadId: string,
  replyText: string
): Promise<void> {
  const { error: insertError } = await supabase
    .from('concierge_messages')
    .insert({
      thread_id: threadId,
      sender_role: 'admin',
      sender_name: 'ASA',
      message: replyText,
      status: 'read',
    });
  if (insertError) throw insertError;

  const { error: updateError } = await supabase
    .from('concierge_messages')
    .update({ status: 'replied', replied_at: new Date().toISOString() })
    .eq('thread_id', threadId)
    .eq('sender_role', 'visitor')
    .eq('status', 'unread');
  if (updateError) throw updateError;
}
