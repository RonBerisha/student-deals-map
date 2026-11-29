-- RLS and privilege matrix (docs/database.md §6): anon, authenticated non-admin, admin aal1,
-- inactive admin aal2, admin aal2 — reads, writes, TRUNCATE and hidden columns per table.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
-- Isolate from the demo seed (supabase/seed.sql); the final rollback restores it.
truncate public.categories, public.businesses, public.deals, public.submissions, public.reports, public.audit_log cascade;

select plan(54);

-- ---------------------------------------------------------------------------
-- Fixtures (as the migration owner, which bypasses RLS)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@example.test'),
  ('a0000000-0000-0000-0000-000000000002', 'former@example.test'),
  ('a0000000-0000-0000-0000-000000000003', 'student@example.test');
insert into public.admins (id, email, full_name, is_active) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@example.test', 'Admin Aktiv', true),
  ('a0000000-0000-0000-0000-000000000002', 'former@example.test', 'Admin Joaktiv', false);

insert into public.categories (id, slug, name, icon, is_active) values
  ('c0000000-0000-0000-0000-000000000001', 'kafene', 'Kafene', 'coffee', true),
  ('c0000000-0000-0000-0000-000000000002', 'arkiv', 'Arkiv', 'book', false);

insert into public.businesses (id, category_id, slug, name, address, latitude, longitude, status, published_at, created_by) values
  ('b0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'publik', 'Biznes Publik', 'Rruga 1', 42.66, 21.16, 'published', now(), 'a0000000-0000-0000-0000-000000000001'),
  ('b0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', 'draft', 'Biznes Draft', 'Rruga 2', 42.66, 21.16, 'draft', null, null),
  ('b0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000001', 'fshehur', 'Biznes Fshehur', 'Rruga 3', 42.66, 21.16, 'hidden', null, null);

-- Deals: two public (one expiring today, inclusive), five never public.
insert into public.deals (id, business_id, title, discount_type, status, last_verified_at, starts_at, expires_at, last_verified_by) values
  ('d0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'Publike', 'free_item', 'published', now(), null, null, 'a0000000-0000-0000-0000-000000000001'),
  ('d0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 'Skadon sot', 'free_item', 'published', now(), null, public.today_local(), null),
  ('d0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 'Skadoi dje', 'free_item', 'published', now(), null, public.today_local() - 1, null),
  ('d0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000001', 'Fillon neser', 'free_item', 'published', now(), public.today_local() + 1, null, null),
  ('d0000000-0000-0000-0000-000000000005', 'b0000000-0000-0000-0000-000000000001', 'Draft', 'free_item', 'draft', null, null, null, null),
  ('d0000000-0000-0000-0000-000000000006', 'b0000000-0000-0000-0000-000000000001', 'Fshehur', 'free_item', 'hidden', now(), null, null, null),
  ('d0000000-0000-0000-0000-000000000007', 'b0000000-0000-0000-0000-000000000002', 'Biznes draft', 'free_item', 'published', now(), null, null, null);

insert into public.submissions (id, payload, business_name, contact_name, contact_email, submitter_ip_hash, consent_at)
  values ('e0000000-0000-0000-0000-000000000001', '{}', 'Biz e Re', 'Emri Mbiemri', 'privat@example.test', repeat('a', 64), now());
insert into public.reports (id, business_id, deal_id, reason, reporter_ip_hash)
  values ('f0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 'expired', repeat('b', 64));

-- ---------------------------------------------------------------------------
-- anon (public visitor, publishable key)
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select set_eq('select slug from public.categories', array['kafene'], 'anon: only active categories');
select set_eq('select slug from public.businesses', array['publik'], 'anon: only published businesses');
select set_eq('select title from public.deals', array['Publike', 'Skadon sot'],
  'anon: only public deals — expiring today is visible, expired/future/draft/hidden/draft-business are not');
select throws_ok('select created_by from public.businesses', '42501', null, 'anon: businesses.created_by is hidden');
select throws_ok('select last_verified_by from public.deals', '42501', null, 'anon: deals.last_verified_by is hidden');
select lives_ok('select id, name, slug, latitude, longitude from public.businesses', 'anon: public business columns readable');
select throws_ok('select * from public.submissions', '42501', null, 'anon: no access to submissions');
select throws_ok('select * from public.reports', '42501', null, 'anon: no access to reports');
select throws_ok('select * from public.admins', '42501', null, 'anon: no access to admins');
select throws_ok('select * from public.audit_log', '42501', null, 'anon: no access to audit_log');
select throws_ok($$insert into public.categories (slug, name, icon) values ('x', 'Xx', 'book')$$, '42501', null, 'anon: cannot insert categories');
select throws_ok($$insert into public.businesses (category_id, slug, name, address, latitude, longitude) values ('c0000000-0000-0000-0000-000000000001', 'x', 'Xx', 'Rr', 42.66, 21.16)$$, '42501', null, 'anon: cannot insert businesses');
select throws_ok($$update public.deals set title = 'Hack'$$, '42501', null, 'anon: cannot update deals');
select throws_ok('delete from public.businesses', '42501', null, 'anon: cannot delete businesses');
select throws_ok('truncate public.deals', '42501', null, 'anon: cannot truncate (RLS does not cover TRUNCATE)');
select throws_ok($$insert into public.submissions (payload, business_name, contact_name, contact_email, submitter_ip_hash, consent_at) values ('{}', 'Bot', 'Bot Bot', 'b@b.bb', repeat('c', 64), now())$$,
  '42501', null, 'anon: cannot insert submissions directly (only the server path, ADR-004)');
select throws_ok($$insert into public.reports (business_id, reason, reporter_ip_hash) values ('b0000000-0000-0000-0000-000000000001', 'other', repeat('d', 64))$$,
  '42501', null, 'anon: cannot insert reports directly');
reset role;

-- ---------------------------------------------------------------------------
-- authenticated, not an admin (aal2)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-000000000003","role":"authenticated","aal":"aal2"}';

select set_eq('select slug from public.categories', array['kafene'], 'user: only active categories');
select set_eq('select slug from public.businesses', array['publik'], 'user: only published businesses');
select set_eq('select title from public.deals', array['Publike', 'Skadon sot'], 'user: only public deals');
select is((select count(*)::int from public.submissions), 0, 'user: sees no submissions');
select is((select count(*)::int from public.reports), 0, 'user: sees no reports');
select is((select count(*)::int from public.admins), 0, 'user: sees no admins');
select is((select count(*)::int from public.audit_log), 0, 'user: sees no audit entries');
select throws_ok($$insert into public.businesses (category_id, slug, name, address, latitude, longitude) values ('c0000000-0000-0000-0000-000000000001', 'x', 'Xx', 'Rr', 42.66, 21.16)$$, '42501', null, 'user: insert blocked by RLS');
select results_eq($q$with u as (update public.deals set title = 'Hack' returning 1) select count(*)::int from u$q$, $q$values (0)$q$, 'user: updates affect no rows');
select results_eq($q$with d as (delete from public.businesses returning 1) select count(*)::int from d$q$, $q$values (0)$q$, 'user: deletes affect no rows');
select throws_ok($$insert into public.submissions (payload, business_name, contact_name, contact_email, submitter_ip_hash, consent_at) values ('{}', 'Bot', 'Bot Bot', 'b@b.bb', repeat('c', 64), now())$$, '42501', null, 'user: cannot insert submissions');
select throws_ok('truncate public.businesses', '42501', null, 'user: cannot truncate');
reset role;

-- ---------------------------------------------------------------------------
-- active admin WITHOUT MFA (aal1) — treated like a normal user
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated","aal":"aal1"}';

select set_eq('select slug from public.businesses', array['publik'], 'admin aal1: only published businesses');
select is((select count(*)::int from public.submissions), 0, 'admin aal1: sees no submissions');
select throws_ok($$insert into public.categories (slug, name, icon) values ('x', 'Xx', 'book')$$, '42501', null, 'admin aal1: cannot write');
select results_eq($q$with u as (update public.submissions set review_notes = 'x' returning 1) select count(*)::int from u$q$, $q$values (0)$q$, 'admin aal1: cannot update submissions');
reset role;

-- ---------------------------------------------------------------------------
-- INACTIVE admin with MFA (aal2)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-000000000002","role":"authenticated","aal":"aal2"}';

select set_eq('select slug from public.businesses', array['publik'], 'inactive admin: only published businesses');
select results_eq($q$with u as (update public.submissions set review_notes = 'x' returning 1) select count(*)::int from u$q$, $q$values (0)$q$, 'inactive admin: cannot update submissions');
select is((select count(*)::int from public.audit_log), 0, 'inactive admin: sees no audit entries');
reset role;

-- ---------------------------------------------------------------------------
-- active admin WITH MFA (aal2)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated","aal":"aal2"}';

select is((select count(*)::int from public.categories), 2, 'admin: sees inactive categories too');
select is((select count(*)::int from public.businesses), 3, 'admin: sees draft and hidden businesses');
select is((select count(*)::int from public.deals), 7, 'admin: sees every deal');
select is((select created_by from public.businesses where slug = 'publik'), 'a0000000-0000-0000-0000-000000000001'::uuid, 'admin: reads internal columns');
select is((select count(*)::int from public.submissions), 1, 'admin: reads submissions');
select is((select count(*)::int from public.reports), 1, 'admin: reads reports');
select is((select count(*)::int from public.admins), 2, 'admin: reads admins');
select ok((select count(*) > 0 from public.audit_log), 'admin: reads the audit log');
select lives_ok($$insert into public.businesses (category_id, slug, name, address, latitude, longitude) values ('c0000000-0000-0000-0000-000000000001', 'i-ri', 'Biznes i Ri', 'Rruga 9', 42.66, 21.16)$$, 'admin: creates businesses');
select results_eq($q$with u as (update public.deals set title = 'Ndryshuar' where id = 'd0000000-0000-0000-0000-000000000005' returning 1) select count(*)::int from u$q$, $q$values (1)$q$, 'admin: updates deals');
select results_eq($q$with u as (update public.submissions set status = 'rejected', reviewed_by = 'a0000000-0000-0000-0000-000000000001', reviewed_at = now(), rejection_reason = 'Test' returning 1) select count(*)::int from u$q$, $q$values (1)$q$, 'admin: reviews submissions');
select lives_ok($$delete from public.deals where id = 'd0000000-0000-0000-0000-000000000006'$$, 'admin: deletes deals');
select throws_ok($$insert into public.submissions (payload, business_name, contact_name, contact_email, submitter_ip_hash, consent_at) values ('{}', 'X', 'Xx Xx', 'x@x.xx', repeat('e', 64), now())$$, '42501', null, 'admin: cannot insert submissions (server path only)');
select throws_ok('delete from public.submissions', '42501', null, 'admin: cannot delete submissions (status-based)');
select throws_ok($$insert into public.admins (id, email, full_name) values ('a0000000-0000-0000-0000-000000000003', 'student@example.test', 'Student')$$, '42501', null, 'admin: cannot create admins via the API');
select throws_ok($$update public.audit_log set action = 'delete'$$, '42501', null, 'admin: cannot change the audit log');
select throws_ok('delete from public.audit_log', '42501', null, 'admin: cannot delete audit entries');
select throws_ok('truncate public.deals', '42501', null, 'admin: cannot truncate');
reset role;

select * from finish();
rollback;
