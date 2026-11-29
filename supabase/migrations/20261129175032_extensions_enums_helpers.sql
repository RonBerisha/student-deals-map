-- Milestone 4 · 1/…: extensions, enum types and shared helper functions.
-- Spec: docs/database.md §1, §2, §4. All functions use an empty search_path and
-- schema-qualified names (CLAUDE.md database rules).

-- Extensions live in Supabase's dedicated `extensions` schema, not in `public`.
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- Enum types ("expired" is deliberately not a status: it is derived from dates)
-- ---------------------------------------------------------------------------
create type public.business_status as enum ('draft', 'published', 'hidden');
create type public.deal_status as enum ('draft', 'published', 'hidden');
create type public.discount_type as enum (
  'percentage', 'fixed_amount', 'special_price', 'free_item', 'other'
);
create type public.submission_type as enum ('new_business', 'update_business');
create type public.submission_status as enum ('pending', 'approved', 'rejected', 'spam');
create type public.report_reason as enum (
  'expired', 'incorrect_info', 'business_closed', 'not_honored', 'other'
);
create type public.report_status as enum ('open', 'in_review', 'resolved', 'dismissed');
create type public.admin_role as enum ('owner', 'editor');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Keeps updated_at current on every UPDATE (attached per table).
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Accent- and case-insensitive search key: "Çajtore Lëkura" → "cajtore lekura" (S-03).
-- unaccent() itself is only STABLE (its dictionary could change); pinning the dictionary makes
-- this wrapper safe to declare IMMUTABLE for generated columns and indexes.
create function public.normalize_search(value text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(value, '')));
$$;

-- "Today" in Kosovo (Europe/Belgrade): the single source of truth for expiry (FR-9, ADR-008).
create function public.today_local()
returns date
language sql
stable
parallel safe
set search_path = ''
as $$
  select (now() at time zone 'Europe/Belgrade')::date;
$$;

comment on function public.normalize_search(text) is
  'lower(unaccent(value)) with a pinned dictionary; used by generated *_search columns.';
comment on function public.today_local() is
  'Current calendar date in Europe/Belgrade; expiry and start dates are compared against it.';
