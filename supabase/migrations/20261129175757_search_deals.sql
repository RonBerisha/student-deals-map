-- Milestone 4 · 6/…: public deal search (FR-3, FR-4; docs/database.md §4).
-- Typo tolerance via pg_trgm similarity is a Milestone 5 refinement; this version matches every
-- search term as an accent-insensitive substring, like the Milestone 3 demo search.

create function public.search_deals(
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
    -- Normalised, de-duplicated search terms; LIKE wildcards in user input are escaped.
    select distinct replace(replace(replace(term, '\', '\\'), '%', '\%'), '_', '\_') as pattern
    from unnest(string_to_array(public.normalize_search(left(coalesce(q, ''), 100)), ' ')) as term
    where term <> ''
  )
  select
    d.id, d.title, d.description, d.discount_type, d.discount_value, d.conditions,
    d.requires_student_id, d.schedule_note, d.starts_at, d.expires_at, d.last_verified_at,
    d.sort_order,
    b.id, b.slug, b.name, b.description, b.address, b.neighborhood, b.city, b.latitude,
    b.longitude, b.phone, b.email, b.website_url, b.instagram_handle, b.opening_hours,
    c.id, c.slug, c.name, c.description, c.icon, c.sort_order
  from public.deals d
  join public.businesses b on b.id = d.business_id
  join public.categories c on c.id = b.category_id
  where public.deal_is_public(d.status, d.business_id, d.starts_at, d.expires_at)
    and b.status = 'published'
    and c.is_active
    and (category is null or c.slug = category)
    and not exists (
      select 1 from terms t
      where (d.title_search || ' ' || b.name_search || ' ' || public.normalize_search(c.name)
             || ' ' || public.normalize_search(b.neighborhood))
            not like '%' || t.pattern || '%' escape '\'
    )
  order by d.last_verified_at desc, d.sort_order, d.id
  limit least(greatest(coalesce(max_results, 50), 1), 100)
  offset greatest(coalesce(skip, 0), 0);
$$;

revoke all on function public.search_deals(text, text, integer, integer) from public;
grant execute on function public.search_deals(text, text, integer, integer) to anon, authenticated;

comment on function public.search_deals(text, text, integer, integer) is
  'Public deals matching every search term (accent-insensitive) and an optional category; '
  'most recently verified first. At most 100 rows per call.';
