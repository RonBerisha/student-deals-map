-- Milestone 4 · 3/…: admins + is_admin(), submissions, reports (docs/database.md §3.4–3.6, §4).

-- ---------------------------------------------------------------------------
-- admins — rows are created only by the owner via SQL (no API write path)
-- ---------------------------------------------------------------------------
create table public.admins (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique
    constraint admins_email_format check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  full_name text not null
    constraint admins_full_name_length check (char_length(full_name) between 2 and 120),
  role public.admin_role not null default 'editor',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger admins_set_updated_at
  before update on public.admins
  for each row execute function public.set_updated_at();

alter table public.admins enable row level security;

alter table public.businesses
  add constraint businesses_created_by_fkey
  foreign key (created_by) references public.admins (id) on delete set null;
alter table public.deals
  add constraint deals_last_verified_by_fkey
  foreign key (last_verified_by) references public.admins (id) on delete set null;

-- Admin check used by every admin RLS policy (D-06): the caller is an active admin AND the
-- session passed TOTP MFA (aal2). SECURITY DEFINER because `admins` itself is not readable by
-- non-admins; it only returns a boolean about the caller and touches nothing else.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal') = 'aal2', false)
    and exists (
      select 1
      from public.admins a
      where a.id = (select auth.uid())
        and a.is_active
    );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

comment on function public.is_admin() is
  'True only for an active admin whose session is aal2 (TOTP). Used by RLS policies.';

-- ---------------------------------------------------------------------------
-- submissions — inserted only by the server (secret key) after validation (ADR-004)
-- ---------------------------------------------------------------------------
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  type public.submission_type not null default 'new_business',
  status public.submission_status not null default 'pending',
  payload_version smallint not null default 1,
  -- Validated submission (business + 1–5 deals), Zod-checked before insert.
  payload jsonb not null
    constraint submissions_payload_object check (jsonb_typeof(payload) = 'object')
    constraint submissions_payload_size check (pg_column_size(payload) < 32768),
  business_name text not null
    constraint submissions_business_name_length check (char_length(business_name) between 2 and 120),
  category_id uuid references public.categories (id) on delete set null,
  -- Private contact details (admin-only, purged after 12 months — D-12).
  contact_name text not null
    constraint submissions_contact_name_length check (char_length(contact_name) between 2 and 120),
  contact_email text
    constraint submissions_contact_email_format
    check (char_length(contact_email) <= 254 and contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contact_phone text constraint submissions_contact_phone_length check (char_length(contact_phone) <= 30),
  image_paths text[] not null default '{}'
    constraint submissions_images_max check (cardinality(image_paths) <= 4),
  target_business_id uuid references public.businesses (id) on delete set null,
  resulting_business_id uuid references public.businesses (id) on delete set null,
  reviewed_by uuid references public.admins (id) on delete set null,
  reviewed_at timestamptz,
  review_notes text constraint submissions_review_notes_length check (char_length(review_notes) <= 2000),
  rejection_reason text
    constraint submissions_rejection_reason_length check (char_length(rejection_reason) <= 1000),
  -- HMAC-SHA256(ip, secret) as hex; raw IPs are never stored.
  submitter_ip_hash text not null
    constraint submissions_ip_hash_format check (submitter_ip_hash ~ '^[0-9a-f]{64}$'),
  consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint submissions_contact_required check (contact_email is not null or contact_phone is not null),
  constraint submissions_reviewed_fields
    check (status = 'pending' or (reviewed_by is not null and reviewed_at is not null)),
  constraint submissions_update_has_target
    check (type <> 'update_business' or target_business_id is not null)
);

create index submissions_status_created_idx on public.submissions (status, created_at desc);
create index submissions_ip_rate_idx on public.submissions (submitter_ip_hash, created_at);
create index submissions_resulting_business_idx on public.submissions (resulting_business_id);
create index submissions_target_business_idx on public.submissions (target_business_id);

create trigger submissions_set_updated_at
  before update on public.submissions
  for each row execute function public.set_updated_at();

alter table public.submissions enable row level security;

-- ---------------------------------------------------------------------------
-- reports — inserted only by the server after validation
-- ---------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid references public.deals (id) on delete cascade,
  business_id uuid not null references public.businesses (id) on delete cascade,
  reason public.report_reason not null,
  message text constraint reports_message_length check (char_length(message) <= 1000),
  reporter_email text
    constraint reports_reporter_email_format
    check (char_length(reporter_email) <= 254 and reporter_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  status public.report_status not null default 'open',
  resolved_by uuid references public.admins (id) on delete set null,
  resolved_at timestamptz,
  resolution_note text constraint reports_resolution_note_length check (char_length(resolution_note) <= 1000),
  reporter_ip_hash text not null
    constraint reports_ip_hash_format check (reporter_ip_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reports_resolved_fields
    check (status in ('open', 'in_review') or (resolved_by is not null and resolved_at is not null))
);

create index reports_status_created_idx on public.reports (status, created_at desc);
create index reports_deal_idx on public.reports (deal_id);
create index reports_business_idx on public.reports (business_id);
create index reports_ip_rate_idx on public.reports (reporter_ip_hash, created_at);

create trigger reports_set_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

alter table public.reports enable row level security;
