-- Milestone 4 · 2/…: categories, businesses, deals (docs/database.md §3.1–3.3).
-- RLS is enabled in this same migration (CLAUDE.md: every new table, same migration);
-- policies and grants follow in the access-control migration. Until then no role but the
-- table owner can read or write these tables.

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    constraint categories_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null constraint categories_name_length check (char_length(name) between 2 and 60),
  description text constraint categories_description_length check (char_length(description) <= 500),
  -- Key from the app's icon set (components/ui/category-icon.tsx), never a URL.
  icon text not null constraint categories_icon_format check (icon ~ '^[a-z][a-z0-9-]{1,30}$'),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index categories_active_sort_idx on public.categories (is_active, sort_order);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

alter table public.categories enable row level security;

-- ---------------------------------------------------------------------------
-- businesses
-- ---------------------------------------------------------------------------
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  slug text not null unique
    constraint businesses_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null constraint businesses_name_length check (char_length(name) between 2 and 120),
  name_search text generated always as (public.normalize_search(name)) stored,
  description text
    constraint businesses_description_length check (char_length(description) <= 2000),
  address text not null
    constraint businesses_address_length check (char_length(address) between 3 and 200),
  neighborhood text
    constraint businesses_neighborhood_length check (char_length(neighborhood) <= 80),
  city text not null default 'Prishtinë'
    constraint businesses_city_length check (char_length(city) between 2 and 80),
  -- Prishtinë bounds are validated in the app (Zod), so other cities can be added later.
  latitude double precision not null
    constraint businesses_latitude_range check (latitude between -90 and 90),
  longitude double precision not null
    constraint businesses_longitude_range check (longitude between -180 and 180),
  phone text constraint businesses_phone_length check (char_length(phone) <= 30),
  -- Public business email, not the submitter's private contact.
  email text constraint businesses_email_format
    check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  website_url text constraint businesses_website_format
    check (char_length(website_url) <= 300 and website_url ~ '^https?://'),
  instagram_handle text
    constraint businesses_instagram_format check (instagram_handle ~ '^[A-Za-z0-9._]{1,30}$'),
  -- { "mon": [["08:00","22:00"]], … }; the exact shape is validated with Zod.
  opening_hours jsonb
    constraint businesses_opening_hours_object
    check (opening_hours is null or jsonb_typeof(opening_hours) = 'object'),
  logo_path text,
  cover_image_path text,
  gallery_paths text[] not null default '{}'
    constraint businesses_gallery_max check (cardinality(gallery_paths) <= 8),
  status public.business_status not null default 'draft',
  published_at timestamptz,
  -- FK to admins is added with the admins table (admins_and_moderation migration).
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint businesses_published_at_required
    check (status <> 'published' or published_at is not null)
);

create index businesses_category_idx on public.businesses (category_id);
create index businesses_status_idx on public.businesses (status);
create index businesses_published_location_idx
  on public.businesses (latitude, longitude) where status = 'published';
create index businesses_name_search_trgm_idx
  on public.businesses using gin (name_search extensions.gin_trgm_ops);

create trigger businesses_set_updated_at
  before update on public.businesses
  for each row execute function public.set_updated_at();

alter table public.businesses enable row level security;

-- ---------------------------------------------------------------------------
-- deals
-- ---------------------------------------------------------------------------
create table public.deals (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  title text not null constraint deals_title_length check (char_length(title) between 3 and 120),
  title_search text generated always as (public.normalize_search(title)) stored,
  description text constraint deals_description_length check (char_length(description) <= 1000),
  discount_type public.discount_type not null,
  discount_value numeric(8, 2),
  conditions text constraint deals_conditions_length check (char_length(conditions) <= 1000),
  requires_student_id boolean not null default true,
  schedule_note text constraint deals_schedule_note_length check (char_length(schedule_note) <= 200),
  starts_at date,   -- null = already active
  expires_at date,  -- null = no expiry; inclusive
  last_verified_at timestamptz,
  -- FK to admins is added with the admins table.
  last_verified_by uuid,
  status public.deal_status not null default 'draft',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- `is not null` is explicit: a NULL check result would count as passing.
  constraint deals_discount_value_valid check (
    case discount_type
      when 'percentage' then discount_value is not null and discount_value between 1 and 100
      when 'fixed_amount' then discount_value is not null and discount_value > 0
      when 'special_price' then discount_value is not null and discount_value > 0
      else discount_value is null or discount_value >= 0
    end
  ),
  constraint deals_date_order
    check (expires_at is null or starts_at is null or expires_at >= starts_at),
  -- A published offer always shows when it was last verified (FR-8).
  constraint deals_published_requires_verification
    check (status <> 'published' or last_verified_at is not null)
);

create index deals_business_idx on public.deals (business_id);
create index deals_status_expires_idx on public.deals (status, expires_at);
create index deals_last_verified_idx on public.deals (last_verified_at);
create index deals_title_search_trgm_idx
  on public.deals using gin (title_search extensions.gin_trgm_ops);

create trigger deals_set_updated_at
  before update on public.deals
  for each row execute function public.set_updated_at();

alter table public.deals enable row level security;
