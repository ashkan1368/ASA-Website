-- ASA — Phase D (companion field view): minimal ADDITIVE policies.
-- Prepared 2026-12-06 by Muse. Run into project ASA-Website-EU
-- (ref bnwpeadxazebnucfgzgt) on 2026-12-06 and verified by the Phase D
-- live smoke test. Nothing here weakens or replaces an existing policy.
--
-- Why this file exists:
--  1. public.recipients had NO companion read policy, so a companion
--     could read a visited recipient's care_profiles (already allowed)
--     but not the recipient's name / address / district — the field view
--     cannot work without them. The policy below mirrors the existing
--     "companions read visited care profiles" policy exactly.
--  2. storage.objects had NO policies at all (verified live 2026-12-06:
--     pg_policies for storage.objects is empty), so nobody — companion,
--     family or staff — could upload or read a single file in the
--     'reports' / 'receipts' buckets. The policies below open exactly
--     the paths Phase D uses, scoped by the same chains as the table
--     policies. The 'ids' bucket stays fully locked (untouched).
--
-- Path convention (enforced by the policies):
--   receipts bucket:  <order_id>/<file name>
--   reports  bucket:  <report_id>/<file name>

-- Safe first-folder -> uuid helper (never throws on a malformed path).
create or replace function public.first_folder_uuid(p_name text)
returns uuid
language plpgsql
immutable
as $$
begin
  return ((storage.foldername(p_name))[1])::uuid;
exception when others then
  return null;
end;
$$;

-- ===== recipients: companions read the recipients they actually visit
-- (same chain as "companions read visited care profiles").
drop policy if exists "companions read visited recipients" on public.recipients;
create policy "companions read visited recipients" on public.recipients
  for select
  using (
    exists (
      select 1
      from public.visits v
      join public.orders o on o.id = v.order_id
      where v.companion_id = public.my_companion_id()
        and o.recipient_id = recipients.id
    )
  );

-- ===== storage: receipts bucket ======================================
-- Companions upload receipt photos for orders they serve (assigned
-- directly or via one of their visits) — mirrors "companions insert
-- own order receipts" on public.receipts.
drop policy if exists "companions upload own order receipt files" on storage.objects;
create policy "companions upload own order receipt files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and exists (
      select 1 from public.orders o
      where o.id = public.first_folder_uuid(name)
        and (
          o.assigned_companion_id = public.my_companion_id()
          or exists (
            select 1 from public.visits v
            where v.order_id = o.id
              and v.companion_id = public.my_companion_id()
          )
        )
    )
  );

drop policy if exists "companions read own order receipt files" on storage.objects;
create policy "companions read own order receipt files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'receipts'
    and exists (
      select 1 from public.orders o
      where o.id = public.first_folder_uuid(name)
        and (
          o.assigned_companion_id = public.my_companion_id()
          or exists (
            select 1 from public.visits v
            where v.order_id = o.id
              and v.companion_id = public.my_companion_id()
          )
        )
    )
  );

-- Companions may delete a receipt file they uploaded (e.g. wrong photo)
-- for an order they serve.
drop policy if exists "companions delete own order receipt files" on storage.objects;
create policy "companions delete own order receipt files" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'receipts'
    and exists (
      select 1 from public.orders o
      where o.id = public.first_folder_uuid(name)
        and (
          o.assigned_companion_id = public.my_companion_id()
          or exists (
            select 1 from public.visits v
            where v.order_id = o.id
              and v.companion_id = public.my_companion_id()
          )
        )
    )
  );

-- Families read the receipt files of their own orders (0% markup proof:
-- the family sees the actual market receipt photo).
drop policy if exists "families read own receipt files" on storage.objects;
create policy "families read own receipt files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'receipts'
    and public.owns_order(public.first_folder_uuid(name))
  );

-- ===== storage: reports bucket =======================================
-- Companions upload / read / delete media files of their own reports
-- (chain: report -> visit -> companion), mirroring "companions manage
-- own report media" on public.report_media.
drop policy if exists "companions upload own report files" on storage.objects;
create policy "companions upload own report files" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'reports'
    and exists (
      select 1
      from public.reports r
      join public.visits v on v.id = r.visit_id
      where r.id = public.first_folder_uuid(name)
        and v.companion_id = public.my_companion_id()
    )
  );

drop policy if exists "companions read own report files" on storage.objects;
create policy "companions read own report files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'reports'
    and exists (
      select 1
      from public.reports r
      join public.visits v on v.id = r.visit_id
      where r.id = public.first_folder_uuid(name)
        and v.companion_id = public.my_companion_id()
    )
  );

drop policy if exists "companions delete own report files" on storage.objects;
create policy "companions delete own report files" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'reports'
    and exists (
      select 1
      from public.reports r
      join public.visits v on v.id = r.visit_id
      where r.id = public.first_folder_uuid(name)
        and v.companion_id = public.my_companion_id()
    )
  );

-- Families read report files only for reports QA has approved /
-- delivered on their own orders — same gate as public.reports itself.
drop policy if exists "families read visible report files" on storage.objects;
create policy "families read visible report files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'reports'
    and exists (
      select 1 from public.reports r
      where r.id = public.first_folder_uuid(name)
        and public.owns_order(r.order_id)
        and r.status in ('qa_approved', 'delivered')
    )
  );

-- ===== storage: staff =================================================
-- Coordinators/admins manage both buckets (QA review, support).
drop policy if exists "staff manage report and receipt files" on storage.objects;
create policy "staff manage report and receipt files" on storage.objects
  for all to authenticated
  using (
    bucket_id in ('reports', 'receipts')
    and public.is_coordinator_or_admin()
  )
  with check (
    bucket_id in ('reports', 'receipts')
    and public.is_coordinator_or_admin()
  );

-- Finance reads receipt files (payout / reconciliation context),
-- mirroring "finance reads receipts" on public.receipts.
drop policy if exists "finance reads receipt files" on storage.objects;
create policy "finance reads receipt files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'receipts'
    and public.is_finance_or_admin()
  );
