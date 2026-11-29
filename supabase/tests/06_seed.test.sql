-- The demo seed (supabase/seed.sql, generated from lib/mock/data.ts) loads completely and shows
-- the expected public state. Runs against the seeded database (no truncation).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;

select plan(8);

select is((select count(*)::int from public.categories where is_active), 9, 'seed: 9 active categories');
select is((select count(*)::int from public.businesses where status = 'published'), 12, 'seed: 12 published businesses');
select is((select count(*)::int from public.deals), 15, 'seed: 15 deals');
select ok(
  (select bool_and(latitude between 42.55 and 42.75 and longitude between 21.0 and 21.35) from public.businesses),
  'seed: every business is inside the Prishtinë area');
select ok(
  (select bool_and(website_url is null or website_url like 'https://example.com/%') from public.businesses),
  'seed: only placeholder websites');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is((select count(*)::int from public.deals), 13, 'seed as anon: 13 public deals (one expired, one not started)');
select is((select count(*)::int from public.search_deals('cajtore')), 1, 'seed as anon: "cajtore" finds Çajtore Lëkura');
select is((select count(*)::int from public.search_deals(null, 'ushqim')), 3, 'seed as anon: 3 public food deals');
reset role;

select * from finish();
rollback;
