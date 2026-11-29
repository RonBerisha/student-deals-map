-- Milestone 4 · 9/…: Performance Advisor findings on staging (2026-11-29).
--
-- 1. "Multiple permissive policies": for `authenticated` SELECT, both *_public_read and
--    *_admin_all applied, so Postgres evaluated two policies per row. Now there is exactly one
--    SELECT policy per table (public rows OR admin) and the admin policies cover writes only.
--    Access is unchanged (verified by the pgTAP RLS matrix).
-- 2. "Unindexed foreign keys": indexes for the FKs that had none (ON DELETE SET NULL / CASCADE
--    and admin lookups no longer scan whole tables).

-- categories -------------------------------------------------------------------
drop policy categories_public_read on public.categories;
drop policy categories_admin_all on public.categories;

create policy categories_read on public.categories
  for select to anon, authenticated
  using (is_active or (select private.is_admin()));
create policy categories_admin_insert on public.categories
  for insert to authenticated
  with check ((select private.is_admin()));
create policy categories_admin_update on public.categories
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy categories_admin_delete on public.categories
  for delete to authenticated
  using ((select private.is_admin()));

-- businesses -------------------------------------------------------------------
drop policy businesses_public_read on public.businesses;
drop policy businesses_admin_all on public.businesses;

create policy businesses_read on public.businesses
  for select to anon, authenticated
  using (status = 'published' or (select private.is_admin()));
create policy businesses_admin_insert on public.businesses
  for insert to authenticated
  with check ((select private.is_admin()));
create policy businesses_admin_update on public.businesses
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy businesses_admin_delete on public.businesses
  for delete to authenticated
  using ((select private.is_admin()));

-- deals --------------------------------------------------------------------------
drop policy deals_public_read on public.deals;
drop policy deals_admin_all on public.deals;

create policy deals_read on public.deals
  for select to anon, authenticated
  using (
    public.deal_is_public(status, business_id, starts_at, expires_at)
    or (select private.is_admin())
  );
create policy deals_admin_insert on public.deals
  for insert to authenticated
  with check ((select private.is_admin()));
create policy deals_admin_update on public.deals
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
create policy deals_admin_delete on public.deals
  for delete to authenticated
  using ((select private.is_admin()));

-- Foreign-key indexes ------------------------------------------------------------
create index audit_log_admin_idx on public.audit_log (admin_id);
create index businesses_created_by_idx on public.businesses (created_by);
create index deals_last_verified_by_idx on public.deals (last_verified_by);
create index reports_resolved_by_idx on public.reports (resolved_by);
create index submissions_category_idx on public.submissions (category_id);
create index submissions_reviewed_by_idx on public.submissions (reviewed_by);
