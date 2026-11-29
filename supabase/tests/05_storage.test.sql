-- Storage buckets and storage.objects policies (docs/database.md §6, storage rows).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

select plan(14);

insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@example.test'),
  ('a0000000-0000-0000-0000-000000000003', 'student@example.test');
insert into public.admins (id, email, full_name) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@example.test', 'Admin');

-- Buckets ------------------------------------------------------------------------
select is((select public from storage.buckets where id = 'business-images'), true, 'business-images is public');
select is((select public from storage.buckets where id = 'submission-uploads'), false, 'submission-uploads is private');
select is((select file_size_limit from storage.buckets where id = 'submission-uploads'), 2097152::bigint, 'uploads are limited to 2 MB');
select set_eq($$select unnest(allowed_mime_types) from storage.buckets where id = 'submission-uploads'$$,
  array['image/jpeg', 'image/png', 'image/webp'], 'only JPEG/PNG/WebP (no SVG)');

-- A pending upload and a published image, created by the server path (owner role here).
insert into storage.objects (bucket_id, name) values
  ('submission-uploads', 'submissions/e0000000-0000-0000-0000-000000000001/f1.webp'),
  ('business-images', 'businesses/b0000000-0000-0000-0000-000000000001/f2.webp');

-- anon ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is((select count(*)::int from storage.objects where bucket_id = 'submission-uploads'), 0, 'anon cannot read private uploads');
select is((select count(*)::int from storage.objects where bucket_id = 'business-images'), 0, 'anon cannot list business-images (public URLs only)');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('submission-uploads', 'submissions/x/evil.webp')$$, '42501', null, 'anon cannot upload submissions directly');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('business-images', 'businesses/x/evil.webp')$$, '42501', null, 'anon cannot upload business images');
reset role;

-- authenticated non-admin ----------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-000000000003","role":"authenticated","aal":"aal2"}';
select is((select count(*)::int from storage.objects where bucket_id = 'submission-uploads'), 0, 'non-admin cannot read private uploads');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('business-images', 'businesses/x/evil.webp')$$, '42501', null, 'non-admin cannot write business-images');
reset role;

-- admin aal1 -----------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated","aal":"aal1"}';
select is((select count(*)::int from storage.objects where bucket_id = 'submission-uploads'), 0, 'admin without MFA cannot read private uploads');
reset role;

-- admin aal2 -----------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated","aal":"aal2"}';
select is((select count(*)::int from storage.objects where bucket_id = 'submission-uploads'), 1, 'admin (aal2) reads private uploads');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('business-images', 'businesses/b0000000-0000-0000-0000-000000000001/new.webp')$$, 'admin (aal2) uploads business images');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('submission-uploads', 'submissions/x/admin.webp')$$, '42501', null, 'even admins do not upload into submission-uploads (server path only)');
reset role;

select * from finish();
rollback;
