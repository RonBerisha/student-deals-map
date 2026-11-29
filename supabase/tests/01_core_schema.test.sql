-- Core schema: extensions, helpers, tables, generated columns, constraints, triggers.
-- Runs in a transaction and rolls back, so it leaves no data behind.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public;
-- Isolate from the demo seed (supabase/seed.sql); the final rollback restores it.
truncate public.categories, public.businesses, public.deals, public.submissions, public.reports, public.audit_log cascade;

select plan(30);

-- Extensions and helpers ------------------------------------------------------
select has_extension('unaccent', 'unaccent is installed');
select has_extension('pg_trgm', 'pg_trgm is installed');
select is(public.normalize_search('Çajtore Lëkura'), 'cajtore lekura', 'normalize_search folds ç/ë and case');
select is(public.normalize_search('PRISHTINË'), 'prishtine', 'normalize_search: prishtine ≈ Prishtinë (S-03)');
select is(public.normalize_search(null), '', 'normalize_search(null) is empty');
select is(public.today_local(), (now() at time zone 'Europe/Belgrade')::date, 'today_local uses Europe/Belgrade');
select is(
  (select provolatile from pg_proc where oid = 'public.normalize_search(text)'::regprocedure),
  'i'::"char",
  'normalize_search is IMMUTABLE (usable in generated columns)'
);

-- Tables and row level security -----------------------------------------------
select has_table('public', 'categories', 'categories exists');
select has_table('public', 'businesses', 'businesses exists');
select has_table('public', 'deals', 'deals exists');
select ok((select relrowsecurity from pg_class where oid = 'public.categories'::regclass), 'RLS on categories');
select ok((select relrowsecurity from pg_class where oid = 'public.businesses'::regclass), 'RLS on businesses');
select ok((select relrowsecurity from pg_class where oid = 'public.deals'::regclass), 'RLS on deals');
select has_index('public', 'businesses', 'businesses_name_search_trgm_idx', 'trigram index on business names');
select has_index('public', 'deals', 'deals_title_search_trgm_idx', 'trigram index on deal titles');

-- Fixtures --------------------------------------------------------------------
insert into public.categories (id, slug, name, icon, created_at, updated_at)
values ('10000000-0000-0000-0000-000000000001', 'kafene', 'Kafene', 'coffee',
        '2020-01-01', '2020-01-01');
insert into public.businesses (id, category_id, slug, name, address, latitude, longitude)
values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
        'cajtore-lekura', 'Çajtore Lëkura', 'Rruga Garibaldi 7', 42.6612, 21.1648);
insert into public.deals (business_id, title, discount_type, discount_value)
values ('20000000-0000-0000-0000-000000000001', 'Çaj për 2,50 €', 'special_price', 2.5);

-- Generated search columns ----------------------------------------------------
select is((select name_search from public.businesses where slug = 'cajtore-lekura'), 'cajtore lekura',
          'businesses.name_search is generated');
select is((select title_search from public.deals limit 1), 'caj per 2,50 €', 'deals.title_search is generated');

-- updated_at trigger (now() is the transaction start, so compare with an old value)
update public.categories set name = 'Kafe' where slug = 'kafene';
select ok((select updated_at > '2020-01-02' from public.categories where slug = 'kafene'),
          'set_updated_at refreshes updated_at');

-- Constraints (23514 = check_violation, 23503 = foreign_key_violation) ---------
select throws_ok(
  $$insert into public.categories (slug, name, icon) values ('Bad Slug', 'Ok', 'coffee')$$,
  '23514', null, 'category slug must be lower-case ASCII with hyphens');
select throws_ok(
  $$insert into public.categories (slug, name, icon) values ('x', 'Ok', 'https://evil')$$,
  '23514', null, 'category icon must be a key, never a URL');
select throws_ok(
  $$insert into public.businesses (category_id, slug, name, address, latitude, longitude, status)
    values ('10000000-0000-0000-0000-000000000001', 'b', 'Biz', 'Addr', 42.66, 21.16, 'published')$$,
  '23514', null, 'published business needs published_at');
select throws_ok(
  $$insert into public.businesses (category_id, slug, name, address, latitude, longitude, website_url)
    values ('10000000-0000-0000-0000-000000000001', 'b', 'Biz', 'Addr', 42.66, 21.16, 'javascript:alert(1)')$$,
  '23514', null, 'website_url must be http(s)');
select throws_ok(
  $$insert into public.businesses (category_id, slug, name, address, latitude, longitude)
    values ('10000000-0000-0000-0000-00000000ffff', 'b', 'Biz', 'Addr', 42.66, 21.16)$$,
  '23503', null, 'business needs an existing category');
select throws_ok(
  $$insert into public.deals (business_id, title, discount_type, discount_value)
    values ('20000000-0000-0000-0000-000000000001', 'Pa vlere', 'percentage', null)$$,
  '23514', null, 'percentage deal needs a value (NULL must not pass the check)');
select throws_ok(
  $$insert into public.deals (business_id, title, discount_type, discount_value)
    values ('20000000-0000-0000-0000-000000000001', 'Teper', 'percentage', 150)$$,
  '23514', null, 'percentage must be 1–100');
select throws_ok(
  $$insert into public.deals (business_id, title, discount_type, discount_value)
    values ('20000000-0000-0000-0000-000000000001', 'Negativ', 'fixed_amount', -1)$$,
  '23514', null, 'fixed amount must be positive');
select lives_ok(
  $$insert into public.deals (business_id, title, discount_type)
    values ('20000000-0000-0000-0000-000000000001', 'Kos falas', 'free_item')$$,
  'free item needs no value');
select throws_ok(
  $$insert into public.deals (business_id, title, discount_type, starts_at, expires_at)
    values ('20000000-0000-0000-0000-000000000001', 'Data', 'free_item', '2026-12-10', '2026-12-01')$$,
  '23514', null, 'expiry cannot be before start');
select throws_ok(
  $$insert into public.deals (business_id, title, discount_type, status)
    values ('20000000-0000-0000-0000-000000000001', 'Pa verifikim', 'free_item', 'published')$$,
  '23514', null, 'published deal needs last_verified_at (FR-8)');
select throws_ok(
  $$delete from public.categories where slug = 'kafene'$$,
  '23503', null, 'a category with businesses cannot be deleted');

select * from finish();
rollback;
