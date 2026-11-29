-- Milestone 4 · 8/…: move is_admin() out of the API schema (Security Advisor, staging 2026-11-29).
--
-- The advisor flagged public.is_admin(): a SECURITY DEFINER function in an exposed schema is
-- callable directly as /rest/v1/rpc/is_admin by anon and signed-in users. It only reveals whether
-- the caller is an admin, but nothing needs to call it except RLS policies. Supabase's guidance:
-- keep such helpers in a schema the Data API does not expose.

create schema if not exists private;
revoke all on schema private from public;
-- Policies run with the caller's privileges, so the API roles need USAGE + EXECUTE — but the
-- schema is not exposed through PostgREST, so the function cannot be called over HTTP.
grant usage on schema private to anon, authenticated;

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal') = 'aal2', false)
    and exists (
      select 1
      from public.admins a
      where a.id = (select auth.uid())
        and a.is_active
    );
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;

comment on function private.is_admin() is
  'True only for an active admin whose session is aal2 (TOTP). Used by RLS policies; not exposed via the API.';

-- Re-point every policy, then drop the old function (DROP fails if anything still depends on it).
alter policy categories_admin_all on public.categories
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy businesses_admin_all on public.businesses
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy deals_admin_all on public.deals
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy submissions_admin_read on public.submissions
  using ((select private.is_admin()));
alter policy submissions_admin_update on public.submissions
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy reports_admin_read on public.reports
  using ((select private.is_admin()));
alter policy reports_admin_update on public.reports
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy admins_admin_read on public.admins
  using ((select private.is_admin()));
alter policy audit_admin_read on public.audit_log
  using ((select private.is_admin()));

alter policy business_images_admin_insert on storage.objects
  with check (bucket_id = 'business-images' and (select private.is_admin()));
alter policy business_images_admin_update on storage.objects
  using (bucket_id = 'business-images' and (select private.is_admin()))
  with check (bucket_id = 'business-images' and (select private.is_admin()));
alter policy business_images_admin_delete on storage.objects
  using (bucket_id = 'business-images' and (select private.is_admin()));
alter policy submission_uploads_admin_read on storage.objects
  using (bucket_id = 'submission-uploads' and (select private.is_admin()));

drop function public.is_admin();
