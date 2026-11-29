-- Milestone 4 · 5/…: privileges, column grants and RLS policies (docs/database.md §5,
-- PROJECT_PLAN §5.3, §7.3, ADR-004).
--
-- Supabase's default privileges give anon/authenticated ALL on new tables in `public` —
-- including TRUNCATE, which row level security does not cover. Everything is revoked first and
-- granted back explicitly. `anon` never gets INSERT/UPDATE/DELETE on any table: public writes
-- (submissions, reports) go through Server Actions with the secret key (service_role).

-- ---------------------------------------------------------------------------
-- 1. Start from zero for the API roles
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

-- Future objects created by the migration role start without API access too, so every new
-- table must grant explicitly (CLAUDE.md database rules).
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on functions from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Functions the API roles may run
-- ---------------------------------------------------------------------------
-- Pure helpers; generated columns evaluate normalize_search() as the inserting role.
grant execute on function public.normalize_search(text) to anon, authenticated;
grant execute on function public.today_local() to anon, authenticated;
-- Used inside RLS policies, which run with the caller's privileges.
grant execute on function public.is_admin() to anon, authenticated;

-- FR-9 visibility rule, shared by the deals policy and later query functions. SECURITY INVOKER:
-- the businesses lookup is itself subject to RLS for the caller.
create function public.deal_is_public(
  deal_status public.deal_status,
  deal_business_id uuid,
  deal_starts_at date,
  deal_expires_at date
)
returns boolean
language sql
stable
set search_path = ''
as $$
  select deal_status = 'published'
    and (deal_starts_at is null or deal_starts_at <= public.today_local())
    and (deal_expires_at is null or deal_expires_at >= public.today_local())
    and exists (
      select 1 from public.businesses b
      where b.id = deal_business_id and b.status = 'published'
    );
$$;

revoke all on function public.deal_is_public(public.deal_status, uuid, date, date) from public;
grant execute on function public.deal_is_public(public.deal_status, uuid, date, date) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Table and column privileges
-- ---------------------------------------------------------------------------
-- categories: public read of active rows (RLS), admin writes (RLS).
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;

-- businesses: anon reads every column except the internal created_by.
grant select (
  id, category_id, slug, name, name_search, description, address, neighborhood, city,
  latitude, longitude, phone, email, website_url, instagram_handle, opening_hours,
  logo_path, cover_image_path, gallery_paths, status, published_at, created_at, updated_at
) on public.businesses to anon;
-- Column privileges cannot depend on the row, and admins need created_by, so authenticated
-- gets all columns; RLS still limits non-admins to published rows (only admins can sign in).
grant select on public.businesses to authenticated;
grant insert, update, delete on public.businesses to authenticated;

-- deals: anon reads every column except the internal last_verified_by.
grant select (
  id, business_id, title, title_search, description, discount_type, discount_value,
  conditions, requires_student_id, schedule_note, starts_at, expires_at, last_verified_at,
  status, sort_order, created_at, updated_at
) on public.deals to anon;
grant select on public.deals to authenticated;
grant insert, update, delete on public.deals to authenticated;

-- submissions / reports: admins read and update (RLS). No INSERT/DELETE for API roles:
-- inserts come from the server (service_role); removal is status-based or the retention job.
grant select, update on public.submissions to authenticated;
grant select, update on public.reports to authenticated;

-- admins: read-only for admins; rows are created by the owner via SQL only.
grant select on public.admins to authenticated;

-- audit_log: read-only for admins; written only by the audit trigger.
grant select on public.audit_log to authenticated;

-- ---------------------------------------------------------------------------
-- 4. RLS policies (no policy = no access). Helpers are wrapped in (select …) so Postgres
--    evaluates them once per statement, not per row.
-- ---------------------------------------------------------------------------
create policy categories_public_read on public.categories
  for select to anon, authenticated
  using (is_active);
create policy categories_admin_all on public.categories
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy businesses_public_read on public.businesses
  for select to anon, authenticated
  using (status = 'published');
create policy businesses_admin_all on public.businesses
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy deals_public_read on public.deals
  for select to anon, authenticated
  using (public.deal_is_public(status, business_id, starts_at, expires_at));
create policy deals_admin_all on public.deals
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy submissions_admin_read on public.submissions
  for select to authenticated
  using ((select public.is_admin()));
create policy submissions_admin_update on public.submissions
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy reports_admin_read on public.reports
  for select to authenticated
  using ((select public.is_admin()));
create policy reports_admin_update on public.reports
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy admins_admin_read on public.admins
  for select to authenticated
  using ((select public.is_admin()));

create policy audit_admin_read on public.audit_log
  for select to authenticated
  using ((select public.is_admin()));
