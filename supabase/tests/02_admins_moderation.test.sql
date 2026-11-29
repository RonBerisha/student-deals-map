-- Admins, is_admin(), submissions, reports, audit log.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
-- Isolate from the demo seed (supabase/seed.sql); the final rollback restores it.
truncate public.categories, public.businesses, public.deals, public.submissions, public.reports, public.audit_log cascade;

select plan(29);

-- Users: active admin, inactive admin, ordinary authenticated user -----------
insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@example.test'),
  ('a0000000-0000-0000-0000-000000000002', 'former@example.test'),
  ('a0000000-0000-0000-0000-000000000003', 'student@example.test');
insert into public.admins (id, email, full_name, role, is_active) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@example.test', 'Admin Aktiv', 'owner', true),
  ('a0000000-0000-0000-0000-000000000002', 'former@example.test', 'Admin Joaktiv', 'editor', false);

select has_table('public', 'admins', 'admins exists');
select ok((select relrowsecurity from pg_class where oid = 'public.admins'::regclass), 'RLS on admins');
select ok((select relrowsecurity from pg_class where oid = 'public.submissions'::regclass), 'RLS on submissions');
select ok((select relrowsecurity from pg_class where oid = 'public.reports'::regclass), 'RLS on reports');
select ok((select relrowsecurity from pg_class where oid = 'public.audit_log'::regclass), 'RLS on audit_log');

-- is_admin() (D-06: active admin AND aal2) ------------------------------------
select is(private.is_admin(), false, 'no session → not admin');

set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2","role":"authenticated"}';
select is(private.is_admin(), true, 'active admin with aal2 → admin');

set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal1","role":"authenticated"}';
select is(private.is_admin(), false, 'active admin without MFA (aal1) → not admin');

set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-000000000002","aal":"aal2","role":"authenticated"}';
select is(private.is_admin(), false, 'inactive admin with aal2 → not admin');

set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-000000000003","aal":"aal2","role":"authenticated"}';
select is(private.is_admin(), false, 'ordinary user with aal2 → not admin');

select is(
  (select prosecdef from pg_proc where oid = 'private.is_admin()'::regprocedure), true,
  'is_admin is SECURITY DEFINER (admins is not readable by non-admins)');
select is(
  (select proconfig from pg_proc where oid = 'private.is_admin()'::regprocedure), array['search_path=""'],
  'is_admin pins an empty search_path');
select hasnt_function('public', 'is_admin', 'is_admin is not in the API schema (not callable via /rest/v1/rpc)');

-- Fixtures for moderation ------------------------------------------------------
reset request.jwt.claims;
insert into public.categories (id, slug, name, icon)
  values ('10000000-0000-0000-0000-000000000001', 'kafene', 'Kafene', 'coffee');
insert into public.businesses (id, category_id, slug, name, address, latitude, longitude)
  values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
          'kafe-test', 'Kafe Test', 'Rruga 1', 42.66, 21.16);
insert into public.deals (id, business_id, title, discount_type, discount_value)
  values ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
          'Zbritje 10%', 'percentage', 10);

-- Constraints -------------------------------------------------------------------
select throws_ok(
  $$insert into public.submissions (payload, business_name, contact_name, submitter_ip_hash, consent_at)
    values ('{}', 'Biz', 'Emri Mbiemri', repeat('a', 64), now())$$,
  '23514', null, 'a submission needs an email or a phone');
select throws_ok(
  $$insert into public.submissions (payload, business_name, contact_name, contact_email, submitter_ip_hash, consent_at)
    values ('{}', 'Biz', 'Emri Mbiemri', 'a@b.co', '127.0.0.1', now())$$,
  '23514', null, 'raw IPs are rejected; only 64-hex HMAC hashes are stored');
select throws_ok(
  $$insert into public.submissions (payload, business_name, contact_name, contact_email, submitter_ip_hash, consent_at, status)
    values ('{}', 'Biz', 'Emri Mbiemri', 'a@b.co', repeat('a', 64), now(), 'approved')$$,
  '23514', null, 'a reviewed submission needs reviewer and time');
select throws_ok(
  $$insert into public.submissions (payload, business_name, contact_name, contact_email, submitter_ip_hash, consent_at, image_paths)
    values ('{}', 'Biz', 'Emri Mbiemri', 'a@b.co', repeat('a', 64), now(), array['1','2','3','4','5'])$$,
  '23514', null, 'at most 4 images per submission');
select throws_ok(
  $$insert into public.reports (business_id, reason, reporter_ip_hash, status)
    values ('20000000-0000-0000-0000-000000000001', 'expired', repeat('b', 64), 'resolved')$$,
  '23514', null, 'a resolved report needs resolver and time');
select throws_ok(
  $$insert into public.admins (id, email, full_name) values ('a0000000-0000-0000-0000-0000000000ff', 'x@y.zz', 'Pa User')$$,
  '23503', null, 'an admin must be an existing auth user');

-- Audit log ---------------------------------------------------------------------
select is(
  (select count(*)::int from public.audit_log
    where entity_table = 'businesses' and entity_id = '20000000-0000-0000-0000-000000000001' and action = 'insert'),
  1, 'insert is audited');

-- A server-side submission (no admin session) with private contact data.
insert into public.submissions (id, payload, business_name, contact_name, contact_email, submitter_ip_hash, consent_at)
  values ('40000000-0000-0000-0000-000000000001', '{"business":{}}', 'Biz e Re', 'Emri Mbiemri',
          'privat@example.test', repeat('c', 64), now());
select ok(
  (select changes ? 'business_name' and not (changes ?| array['contact_name', 'contact_email', 'submitter_ip_hash', 'payload'])
     from public.audit_log where entity_id = '40000000-0000-0000-0000-000000000001' and action = 'insert'),
  'audit log never stores contact data, IP hashes or the payload');
select is(
  (select admin_id from public.audit_log where entity_id = '40000000-0000-0000-0000-000000000001' and action = 'insert'),
  null, 'server-side writes have no admin actor');

-- Admin actions are attributed and classified.
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2","role":"authenticated"}';
update public.deals set last_verified_at = now(), last_verified_by = 'a0000000-0000-0000-0000-000000000001'
  where id = '30000000-0000-0000-0000-000000000001';
select is(
  (select action from public.audit_log where entity_id = '30000000-0000-0000-0000-000000000001' order by id desc limit 1),
  'verify', 'verifying a deal is logged as verify');
select is(
  (select admin_id from public.audit_log where entity_id = '30000000-0000-0000-0000-000000000001' order by id desc limit 1),
  'a0000000-0000-0000-0000-000000000001'::uuid, 'the admin is recorded as actor');

update public.submissions
  set status = 'approved', reviewed_by = 'a0000000-0000-0000-0000-000000000001', reviewed_at = now()
  where id = '40000000-0000-0000-0000-000000000001';
select is(
  (select action from public.audit_log where entity_id = '40000000-0000-0000-0000-000000000001' order by id desc limit 1),
  'approve', 'approving a submission is logged as approve');

update public.businesses set description = 'Përshkrim i ri' where id = '20000000-0000-0000-0000-000000000001';
select is(
  (select changes from public.audit_log where entity_table = 'businesses' and action = 'update' order by id desc limit 1),
  '{"description": "Përshkrim i ri"}'::jsonb, 'updates store only the changed columns');

update public.submissions set contact_email = 'tjeter@example.test' where id = '40000000-0000-0000-0000-000000000001';
select is(
  (select count(*)::int from public.audit_log where entity_id = '40000000-0000-0000-0000-000000000001' and action = 'update'),
  0, 'changing only private columns writes no audit entry');

delete from public.deals where id = '30000000-0000-0000-0000-000000000001';
select is(
  (select action from public.audit_log where entity_id = '30000000-0000-0000-0000-000000000001' order by id desc limit 1),
  'delete', 'deletes are audited');

-- Nobody can write the log directly (append-only, trigger-only).
reset request.jwt.claims;
set local role authenticated;
select throws_ok(
  $$insert into public.audit_log (action, entity_table, entity_id) values ('insert', 'x', gen_random_uuid())$$,
  '42501', null, 'authenticated users cannot write audit_log');
reset role;

select * from finish();
rollback;
