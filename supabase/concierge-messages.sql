-- ASA concierge chat (Ashkan review 2026-12-14, item 8)
-- Additive only. Visitor messages become real rows; admins read/reply
-- through RLS. Guests can access only their own unguessable thread UUID
-- through the two capability RPCs below, never the whole table.

create table if not exists public.concierge_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null,
  account_id uuid references public.profiles(id) on delete set null,
  sender_role text not null check (sender_role in ('visitor', 'admin')),
  sender_name text check (sender_name is null or char_length(sender_name) <= 120),
  sender_contact text check (sender_contact is null or char_length(sender_contact) <= 160),
  topic text check (topic is null or char_length(topic) <= 160),
  message text not null check (char_length(message) between 1 and 2000),
  status text not null default 'unread'
    check (status in ('unread', 'read', 'replied')),
  created_at timestamptz not null default now(),
  replied_at timestamptz
);

create index if not exists concierge_messages_thread_created_idx
  on public.concierge_messages (thread_id, created_at);
create index if not exists concierge_messages_status_created_idx
  on public.concierge_messages (status, created_at desc);
create index if not exists concierge_messages_contact_created_idx
  on public.concierge_messages (sender_contact, created_at desc)
  where sender_contact is not null;

alter table public.concierge_messages enable row level security;

drop policy if exists "admins read concierge messages" on public.concierge_messages;
create policy "admins read concierge messages"
  on public.concierge_messages for select
  to authenticated
  using (public.is_admin());

drop policy if exists "admins reply to concierge messages" on public.concierge_messages;
create policy "admins reply to concierge messages"
  on public.concierge_messages for insert
  to authenticated
  with check (public.is_admin() and sender_role = 'admin');

drop policy if exists "admins update concierge messages" on public.concierge_messages;
create policy "admins update concierge messages"
  on public.concierge_messages for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admins delete concierge messages" on public.concierge_messages;
create policy "admins delete concierge messages"
  on public.concierge_messages for delete
  to authenticated
  using (public.is_admin());

revoke all on public.concierge_messages from anon, authenticated;
grant select, insert, update, delete on public.concierge_messages to authenticated;
grant all on public.concierge_messages to service_role;

create or replace function public.submit_concierge_message(
  p_thread_id uuid,
  p_sender_name text,
  p_sender_contact text,
  p_topic text,
  p_message text
)
returns public.concierge_messages
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := nullif(btrim(coalesce(p_sender_name, '')), '');
  v_contact text := nullif(btrim(coalesce(p_sender_contact, '')), '');
  v_topic text := nullif(btrim(coalesce(p_topic, '')), '');
  v_message text := btrim(coalesce(p_message, ''));
  v_account_id uuid := auth.uid();
  v_existing_account_id uuid;
  v_row public.concierge_messages;
begin
  if p_thread_id is null then
    raise exception 'thread_id is required';
  end if;
  if v_name is null or char_length(v_name) > 120 then
    raise exception 'sender name is required (max 120 characters)';
  end if;
  if v_contact is null or char_length(v_contact) < 3 or char_length(v_contact) > 160 then
    raise exception 'sender contact is required (3-160 characters)';
  end if;
  if v_topic is not null and char_length(v_topic) > 160 then
    raise exception 'topic is too long';
  end if;
  if char_length(v_message) < 1 or char_length(v_message) > 2000 then
    raise exception 'message must be 1-2000 characters';
  end if;

  select account_id into v_existing_account_id
  from public.concierge_messages
  where thread_id = p_thread_id and account_id is not null
  order by created_at asc
  limit 1;

  if v_existing_account_id is not null
     and v_existing_account_id is distinct from v_account_id then
    raise exception 'this conversation belongs to another account';
  end if;

  if (select count(*) from public.concierge_messages
      where thread_id = p_thread_id
        and sender_role = 'visitor'
        and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'too many messages in this conversation; please try again later';
  end if;

  if (select count(*) from public.concierge_messages
      where sender_contact = v_contact
        and sender_role = 'visitor'
        and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'too many messages for this contact; please try again later';
  end if;

  insert into public.concierge_messages (
    thread_id, account_id, sender_role, sender_name, sender_contact,
    topic, message, status
  ) values (
    p_thread_id, v_account_id, 'visitor', v_name, v_contact,
    v_topic, v_message, 'unread'
  )
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.get_concierge_thread(p_thread_id uuid)
returns setof public.concierge_messages
language sql
security definer
set search_path = public
stable
as $$
  select *
  from public.concierge_messages
  where thread_id = p_thread_id
  order by created_at asc;
$$;

revoke all on function public.submit_concierge_message(uuid, text, text, text, text) from public;
revoke all on function public.get_concierge_thread(uuid) from public;
grant execute on function public.submit_concierge_message(uuid, text, text, text, text) to anon, authenticated;
grant execute on function public.get_concierge_thread(uuid) to anon, authenticated;
