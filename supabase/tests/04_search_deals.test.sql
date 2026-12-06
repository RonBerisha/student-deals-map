-- search_deals(): accent-insensitive terms, typo tolerance (M5), relevance order, category filter,
-- public-only, wildcard escaping, limits.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
-- Isolate from the demo seed (supabase/seed.sql); the final rollback restores it.
truncate public.categories, public.businesses, public.deals, public.submissions, public.reports, public.audit_log cascade;

select plan(21);

insert into auth.users (id, email) values ('a0000000-0000-0000-0000-000000000001', 'admin@example.test');
insert into public.admins (id, email, full_name) values ('a0000000-0000-0000-0000-000000000001', 'admin@example.test', 'Admin');

insert into public.categories (id, slug, name, icon, is_active) values
  ('c0000000-0000-0000-0000-000000000001', 'kafene', 'Kafene', 'coffee', true),
  ('c0000000-0000-0000-0000-000000000002', 'ushqim', 'Ushqim', 'utensils', true),
  ('c0000000-0000-0000-0000-000000000003', 'arkiv', 'Arkiv', 'book', false);

insert into public.businesses (id, category_id, slug, name, address, neighborhood, latitude, longitude, status, published_at) values
  ('b0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'cajtore-lekura', 'Çajtore Lëkura', 'Rruga 1', 'Qendër', 42.66, 21.16, 'published', now()),
  ('b0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000002', 'furra', 'Furra e Lagjes', 'Rruga 2', 'Ulpiana', 42.65, 21.17, 'published', now()),
  ('b0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000001', 'draft-kafe', 'Kafe Draft', 'Rruga 3', 'Qendër', 42.66, 21.16, 'draft', null),
  ('b0000000-0000-0000-0000-000000000004', 'c0000000-0000-0000-0000-000000000003', 'arkiv-biz', 'Kafe e Arkivuar', 'Rruga 4', 'Qendër', 42.66, 21.16, 'published', now());

insert into public.deals (business_id, title, discount_type, discount_value, status, last_verified_at, expires_at) values
  ('b0000000-0000-0000-0000-000000000001', 'Çaj dhe ëmbëlsirë për 2,50 €', 'special_price', 2.5, 'published', now() - interval '1 day', null),
  ('b0000000-0000-0000-0000-000000000001', '100% kënaqësi', 'free_item', null, 'published', now() - interval '2 day', null),
  ('b0000000-0000-0000-0000-000000000002', 'Kos falas me byrek', 'free_item', null, 'published', now(), null),
  ('b0000000-0000-0000-0000-000000000002', 'Ofertë e skaduar', 'free_item', null, 'published', now(), public.today_local() - 1),
  ('b0000000-0000-0000-0000-000000000003', 'Kafe draft', 'free_item', null, 'published', now(), null),
  ('b0000000-0000-0000-0000-000000000004', 'Kafe arkiv', 'free_item', null, 'published', now(), null);

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select is((select count(*)::int from public.search_deals()), 3, 'no filters: all public deals (expired, draft business, inactive category excluded)');
select is((select deal_title from public.search_deals() limit 1), 'Kos falas me byrek', 'most recently verified first');
select set_eq($$select business_slug from public.search_deals('cajtore')$$, array['cajtore-lekura', 'cajtore-lekura'], '"cajtore" finds "Çajtore" (S-03)');
select is((select count(*)::int from public.search_deals('ËMBËLSIRË')), 1, 'case and diacritics are ignored in the query too');
select is((select count(*)::int from public.search_deals('kafene qender')), 2, 'every term must match (category + neighbourhood)');
select is((select count(*)::int from public.search_deals('kafene ulpiana')), 0, 'terms from different businesses do not combine');
select is((select count(*)::int from public.search_deals(null, 'ushqim')), 1, 'category filter');
select is((select count(*)::int from public.search_deals('byrek', 'kafene')), 0, 'category and search combine');
select is((select count(*)::int from public.search_deals('%')), 1, '% is a literal character, not a wildcard');
select is((select count(*)::int from public.search_deals('_')), 0, '_ is a literal character, not a wildcard');
select is((select count(*)::int from public.search_deals(null, null, 1)), 1, 'max_results limits rows');
select is((select count(*)::int from public.search_deals(null, null, 5000)), 3, 'max_results is capped (100) without failing');

-- Typo tolerance (FR-3): pg_trgm word similarity >= 0.5 for terms of 4+ characters.
select is((select deal_title from public.search_deals('byrk')), 'Kos falas me byrek', '"byrk" finds "byrek" (typo)');
select is((select count(*)::int from public.search_deals('kafne')), 2, '"kafne" finds the "Kafene" category (typo)');
select is((select count(*)::int from public.search_deals('kso')), 0, 'terms under 4 characters are not fuzzy-matched');
select is((select count(*)::int from public.search_deals('byrk ulpiana')), 1, 'fuzzy and exact terms combine; every term must match');
select is((select count(*)::int from public.search_deals('zzzzzz')), 0, 'unrelated terms match nothing');
reset role;

-- Relevance: an exact match ranks above a fresher fuzzy match ("byreek" ~ "byrek").
insert into public.deals (business_id, title, discount_type, discount_value, status, last_verified_at, expires_at) values
  ('b0000000-0000-0000-0000-000000000001', 'Byreek me spinaq', 'free_item', null, 'published', now() + interval '1 hour', null);
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is(
  (select array_agg(deal_title) from public.search_deals('byrek')),
  array['Kos falas me byrek', 'Byreek me spinaq'],
  'with a query, exact matches come before fuzzy ones'
);
select is((select deal_title from public.search_deals() limit 1), 'Byreek me spinaq', 'without a query, most recently verified first');
reset role;

-- Admins get the same public-only results from this public function.
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated","aal":"aal2"}';
select is((select count(*)::int from public.search_deals()), 4, 'admin: search is still public-only');
reset role;

select is((select prosecdef from pg_proc where proname = 'search_deals'), false, 'search_deals is SECURITY INVOKER');

select * from finish();
rollback;
