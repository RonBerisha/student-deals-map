-- Milestone 5 · 1/…: typo-tolerant search (FR-3, S-03; docs/database.md §4).
--
-- Each search term matches a deal when it is
--   (a) an accent-insensitive substring of the haystack (title, business, category,
--       neighbourhood), as before, or
--   (b) for terms of 4+ characters, close enough by pg_trgm word similarity (≥ 0.5), so
--       "kafne" finds "kafene" and "byrk" finds "byrek". Shorter terms stay substring-only:
--       their trigram scores are too noisy.
-- Every term must still match. With a query, closer matches come first (exact substrings
-- score 1, fuzzy matches their similarity); without one, the order is unchanged
-- (most recently verified first). Signature and result columns are unchanged.

create or replace function public.search_deals(
  q text default null,
  category text default null,
  max_results integer default 50,
  skip integer default 0
)
returns table (
  deal_id uuid,
  deal_title text,
  deal_description text,
  discount_type public.discount_type,
  discount_value numeric,
  conditions text,
  requires_student_id boolean,
  schedule_note text,
  starts_at date,
  expires_at date,
  last_verified_at timestamptz,
  deal_sort_order integer,
  business_id uuid,
  business_slug text,
  business_name text,
  business_description text,
  address text,
  neighborhood text,
  city text,
  latitude double precision,
  longitude double precision,
  phone text,
  email text,
  website_url text,
  instagram_handle text,
  opening_hours jsonb,
  category_id uuid,
  category_slug text,
  category_name text,
  category_description text,
  category_icon text,
  category_sort_order integer
)
language sql
stable
-- SECURITY INVOKER (default): RLS of the caller still applies. The WHERE clause below also
-- restricts to public data explicitly, so admins get the same public results.
set search_path = ''
as $$
  with terms as (
    -- Normalised, de-duplicated search terms. `pattern` escapes LIKE wildcards in user input.
    select distinct
      term,
      replace(replace(replace(term, '\', '\\'), '%', '\%'), '_', '\_') as pattern
    from unnest(string_to_array(public.normalize_search(left(coalesce(q, ''), 100)), ' ')) as term
    where term <> ''
  ),
  candidates as (
    select
      d.id as d_id,
      d.title_search || ' ' || b.name_search || ' ' || public.normalize_search(c.name)
        || ' ' || public.normalize_search(b.neighborhood) as haystack
    from public.deals d
    join public.businesses b on b.id = d.business_id
    join public.categories c on c.id = b.category_id
    where public.deal_is_public(d.status, d.business_id, d.starts_at, d.expires_at)
      and b.status = 'published'
      and c.is_active
      and (category is null or c.slug = category)
  ),
  scored as (
    -- One score per (deal, term); a deal qualifies only if every term scores.
    select
      cand.d_id,
      t.term,
      case
        when cand.haystack like '%' || t.pattern || '%' escape '\' then 1.0
        when char_length(t.term) >= 4
          and extensions.word_similarity(t.term, cand.haystack) >= 0.5
          then extensions.word_similarity(t.term, cand.haystack)
      end as score
    from candidates cand
    cross join terms t
  ),
  matches as (
    select cand.d_id, coalesce(sum(s.score), 0) as relevance
    from candidates cand
    left join scored s on s.d_id = cand.d_id
    group by cand.d_id
    having count(s.score) = (select count(*) from terms)
  )
  select
    d.id, d.title, d.description, d.discount_type, d.discount_value, d.conditions,
    d.requires_student_id, d.schedule_note, d.starts_at, d.expires_at, d.last_verified_at,
    d.sort_order,
    b.id, b.slug, b.name, b.description, b.address, b.neighborhood, b.city, b.latitude,
    b.longitude, b.phone, b.email, b.website_url, b.instagram_handle, b.opening_hours,
    c.id, c.slug, c.name, c.description, c.icon, c.sort_order
  from matches m
  join public.deals d on d.id = m.d_id
  join public.businesses b on b.id = d.business_id
  join public.categories c on c.id = b.category_id
  order by m.relevance desc, d.last_verified_at desc, d.sort_order, d.id
  limit least(greatest(coalesce(max_results, 50), 1), 100)
  offset greatest(coalesce(skip, 0), 0);
$$;

comment on function public.search_deals(text, text, integer, integer) is
  'Public deals where every search term matches (accent-insensitive substring, or pg_trgm word '
  'similarity >= 0.5 for terms of 4+ characters) with an optional category; best matches first, '
  'then most recently verified. At most 100 rows per call.';
