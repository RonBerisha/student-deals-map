# Database Design — Student Deals Map

> Status: **Implemented (Milestone 4)** in `supabase/migrations/*.sql`, which are the source of truth;
> this document must be kept in sync. Tests: `supabase/tests/*.test.sql` (pgTAP, `npm run db:test`).
> Deferred by owner decision (2026-11-29): `nearby_deals` → Milestone 5 (2026-12-05: dropped, sorting
> happens in the browser, ADR-025); `approve_submission` and
> `admin_dashboard_stats` → Milestone 7; `purge_expired_personal_data` → Milestone 8.

Conventions:

- Postgres (Supabase). All application tables in schema `public`.
- PKs: `uuid default gen_random_uuid()` (except `audit_log`).
- Timestamps: `created_at timestamptz not null default now()`,
  `updated_at timestamptz not null default now()` maintained by trigger `set_updated_at()`.
- Names: `snake_case`, plural tables, singular enum types.
- Every table: `alter table … enable row level security;` — no exceptions.
- Default privileges: revoke everything from `anon`/`authenticated`, then grant explicitly.
- All functions: `set search_path = ''` and fully-qualified names.

---

## 1. Extensions

| Extension            | Purpose                                        |
| -------------------- | ---------------------------------------------- |
| `unaccent`           | Accent-insensitive search (ë→e, ç→c)           |
| `pg_trgm`            | Fuzzy / partial-match search with GIN index    |
| `pg_cron` (optional) | Nightly retention purge, orphan upload cleanup |

## 2. Enum types

| Type                | Values                                                                 |
| ------------------- | ---------------------------------------------------------------------- |
| `business_status`   | `draft`, `published`, `hidden`                                         |
| `deal_status`       | `draft`, `published`, `hidden`                                         |
| `discount_type`     | `percentage`, `fixed_amount`, `special_price`, `free_item`, `other`    |
| `submission_type`   | `new_business`, `update_business`                                      |
| `submission_status` | `pending`, `approved`, `rejected`, `spam`                              |
| `report_reason`     | `expired`, `incorrect_info`, `business_closed`, `not_honored`, `other` |
| `report_status`     | `open`, `in_review`, `resolved`, `dismissed`                           |
| `admin_role`        | `owner`, `editor`                                                      |

"Expired" is intentionally **not** a status — it is derived from `deals.expires_at`.

---

## 3. Tables

### 3.1 `categories`

| Column                     | Type        | Constraints / notes                                                               |
| -------------------------- | ----------- | --------------------------------------------------------------------------------- |
| `id`                       | uuid        | PK                                                                                |
| `slug`                     | text        | NOT NULL, UNIQUE, CHECK `slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`                       |
| `name`                     | text        | NOT NULL — Albanian display name (e.g. "Ushqim", "Kafene", "Librari", "Palestër") |
| `description`              | text        | NULL                                                                              |
| `icon`                     | text        | NOT NULL — icon key from the app's icon set (not a URL)                           |
| `sort_order`               | integer     | NOT NULL DEFAULT 0                                                                |
| `is_active`                | boolean     | NOT NULL DEFAULT true                                                             |
| `created_at`, `updated_at` | timestamptz |                                                                                   |

Indexes: unique(`slug`); (`is_active`, `sort_order`).

### 3.2 `businesses`

| Column                     | Type             | Constraints / notes                                                                            |
| -------------------------- | ---------------- | ---------------------------------------------------------------------------------------------- |
| `id`                       | uuid             | PK                                                                                             |
| `category_id`              | uuid             | NOT NULL, FK → `categories.id` ON DELETE RESTRICT                                              |
| `slug`                     | text             | NOT NULL, UNIQUE, same slug CHECK as categories                                                |
| `name`                     | text             | NOT NULL, CHECK length 2–120                                                                   |
| `name_search`              | text             | GENERATED from `public.normalize_search(name)` (immutable wrapper around `unaccent` + `lower`) |
| `description`              | text             | NULL, CHECK length ≤ 2000                                                                      |
| `address`                  | text             | NOT NULL, CHECK length ≤ 200                                                                   |
| `neighborhood`             | text             | NULL (e.g. "Dardania", "Qendër", "Arbëri")                                                     |
| `city`                     | text             | NOT NULL DEFAULT 'Prishtinë'                                                                   |
| `latitude`                 | double precision | NOT NULL, CHECK between -90 and 90                                                             |
| `longitude`                | double precision | NOT NULL, CHECK between -180 and 180                                                           |
| `phone`                    | text             | NULL, CHECK length ≤ 30                                                                        |
| `email`                    | text             | NULL — public business email (not the submitter's private contact)                             |
| `website_url`              | text             | NULL, CHECK `^https?://`                                                                       |
| `instagram_handle`         | text             | NULL, CHECK `^[A-Za-z0-9._]{1,30}$`                                                            |
| `opening_hours`            | jsonb            | NULL — `{ "mon": [["08:00","22:00"]], … }`, shape validated by Zod                             |
| `logo_path`                | text             | NULL — object path in `business-images`                                                        |
| `cover_image_path`         | text             | NULL                                                                                           |
| `gallery_paths`            | text[]           | NOT NULL DEFAULT '{}', CHECK cardinality ≤ 8                                                   |
| `status`                   | business_status  | NOT NULL DEFAULT 'draft'                                                                       |
| `published_at`             | timestamptz      | NULL; CHECK `status <> 'published' or published_at is not null`                                |
| `created_by`               | uuid             | NULL, FK → `admins.id` ON DELETE SET NULL                                                      |
| `created_at`, `updated_at` | timestamptz      |                                                                                                |

Prishtinë bounding area (validated in Zod, not in SQL, so other cities can be added later):
lat 42.55–42.75, lng 21.00–21.35.

Indexes: unique(`slug`); (`category_id`); (`status`);
partial (`latitude`, `longitude`) WHERE `status = 'published'`;
GIN (`name_search gin_trgm_ops`).

### 3.3 `deals`

| Column                     | Type          | Constraints / notes                                                                                 |
| -------------------------- | ------------- | --------------------------------------------------------------------------------------------------- |
| `id`                       | uuid          | PK                                                                                                  |
| `business_id`              | uuid          | NOT NULL, FK → `businesses.id` ON DELETE CASCADE                                                    |
| `title`                    | text          | NOT NULL, CHECK length 3–120 (e.g. "20% zbritje për studentë")                                      |
| `title_search`             | text          | GENERATED via `normalize_search(title)`                                                             |
| `description`              | text          | NULL, CHECK length ≤ 1000                                                                           |
| `discount_type`            | discount_type | NOT NULL                                                                                            |
| `discount_value`           | numeric(8,2)  | NULL; CHECK: if `percentage` then 1–100; if `fixed_amount`/`special_price` then > 0                 |
| `conditions`               | text          | NULL, CHECK length ≤ 1000 (e.g. "Vetëm me ID studentore, e hënë–e premte")                          |
| `requires_student_id`      | boolean       | NOT NULL DEFAULT true                                                                               |
| `schedule_note`            | text          | NULL, CHECK length ≤ 200 (e.g. "Çdo ditë 10:00–16:00")                                              |
| `starts_at`                | date          | NULL (null = already active)                                                                        |
| `expires_at`               | date          | NULL (null = no expiry); CHECK `expires_at is null or starts_at is null or expires_at >= starts_at` |
| `last_verified_at`         | timestamptz   | NULL; CHECK `status <> 'published' or last_verified_at is not null`                                 |
| `last_verified_by`         | uuid          | NULL, FK → `admins.id` ON DELETE SET NULL                                                           |
| `status`                   | deal_status   | NOT NULL DEFAULT 'draft'                                                                            |
| `sort_order`               | integer       | NOT NULL DEFAULT 0                                                                                  |
| `created_at`, `updated_at` | timestamptz   |                                                                                                     |

Public visibility rule (single SQL function `public.deal_is_public(deal)` used by policies & views):

```
status = 'published'
AND parent business status = 'published'
AND (starts_at  IS NULL OR starts_at  <= public.today_local())
AND (expires_at IS NULL OR expires_at >= public.today_local())
```

where `public.today_local()` = `(now() at time zone 'Europe/Belgrade')::date` (STABLE).

Indexes: (`business_id`); (`status`, `expires_at`); (`last_verified_at`);
GIN (`title_search gin_trgm_ops`).

### 3.4 `submissions`

| Column                     | Type              | Constraints / notes                                                                             |
| -------------------------- | ----------------- | ----------------------------------------------------------------------------------------------- |
| `id`                       | uuid              | PK                                                                                              |
| `type`                     | submission_type   | NOT NULL DEFAULT 'new_business'                                                                 |
| `status`                   | submission_status | NOT NULL DEFAULT 'pending'                                                                      |
| `payload_version`          | smallint          | NOT NULL DEFAULT 1                                                                              |
| `payload`                  | jsonb             | NOT NULL — validated submission (business + 1–5 deals); CHECK `pg_column_size(payload) < 32768` |
| `business_name`            | text              | NOT NULL — denormalised for queue listing/search                                                |
| `category_id`              | uuid              | NULL, FK → `categories.id` ON DELETE SET NULL                                                   |
| `contact_name`             | text              | NOT NULL — **private**                                                                          |
| `contact_email`            | text              | NULL — **private**                                                                              |
| `contact_phone`            | text              | NULL — **private**; CHECK `contact_email is not null or contact_phone is not null`              |
| `image_paths`              | text[]            | NOT NULL DEFAULT '{}', CHECK cardinality ≤ 4 — paths in `submission-uploads`                    |
| `target_business_id`       | uuid              | NULL, FK → `businesses.id` ON DELETE SET NULL (for `update_business`)                           |
| `resulting_business_id`    | uuid              | NULL, FK → `businesses.id` ON DELETE SET NULL (set on approval)                                 |
| `reviewed_by`              | uuid              | NULL, FK → `admins.id` ON DELETE SET NULL                                                       |
| `reviewed_at`              | timestamptz       | NULL                                                                                            |
| `review_notes`             | text              | NULL — internal                                                                                 |
| `rejection_reason`         | text              | NULL                                                                                            |
| `submitter_ip_hash`        | text              | NOT NULL — HMAC-SHA256(ip, secret), hex                                                         |
| `consent_at`               | timestamptz       | NOT NULL                                                                                        |
| `created_at`, `updated_at` | timestamptz       |                                                                                                 |

Constraint: CHECK `status = 'pending' or (reviewed_by is not null and reviewed_at is not null)`.

Indexes: (`status`, `created_at desc`); (`submitter_ip_hash`, `created_at`) — rate limiting;
(`resulting_business_id`); (`target_business_id`).

### 3.5 `reports`

| Column                     | Type          | Constraints / notes                              |
| -------------------------- | ------------- | ------------------------------------------------ |
| `id`                       | uuid          | PK                                               |
| `deal_id`                  | uuid          | NULL, FK → `deals.id` ON DELETE CASCADE          |
| `business_id`              | uuid          | NOT NULL, FK → `businesses.id` ON DELETE CASCADE |
| `reason`                   | report_reason | NOT NULL                                         |
| `message`                  | text          | NULL, CHECK length ≤ 1000                        |
| `reporter_email`           | text          | NULL — **private**, optional                     |
| `status`                   | report_status | NOT NULL DEFAULT 'open'                          |
| `resolved_by`              | uuid          | NULL, FK → `admins.id` ON DELETE SET NULL        |
| `resolved_at`              | timestamptz   | NULL                                             |
| `resolution_note`          | text          | NULL                                             |
| `reporter_ip_hash`         | text          | NOT NULL                                         |
| `created_at`, `updated_at` | timestamptz   |                                                  |

Server ensures `deal_id` (when given) belongs to `business_id` and is currently public.

Indexes: (`status`, `created_at desc`); (`deal_id`); (`business_id`);
(`reporter_ip_hash`, `created_at`).

### 3.6 `admins`

| Column                     | Type        | Constraints / notes                        |
| -------------------------- | ----------- | ------------------------------------------ |
| `id`                       | uuid        | PK, FK → `auth.users.id` ON DELETE CASCADE |
| `email`                    | text        | NOT NULL, UNIQUE                           |
| `full_name`                | text        | NOT NULL                                   |
| `role`                     | admin_role  | NOT NULL DEFAULT 'editor'                  |
| `is_active`                | boolean     | NOT NULL DEFAULT true                      |
| `created_at`, `updated_at` | timestamptz |                                            |

Rows are created **only** via SQL by the owner (migration/seed or SQL editor). No API write path.
Owner vs editor: v1 treats both identically for content; `owner` reserved for future admin management.

### 3.7 `audit_log` (proposed — Decision D-07)

| Column         | Type        | Constraints / notes                                                         |
| -------------- | ----------- | --------------------------------------------------------------------------- |
| `id`           | bigint      | PK, `generated always as identity`                                          |
| `admin_id`     | uuid        | NULL, FK → `admins.id` ON DELETE SET NULL                                   |
| `action`       | text        | NOT NULL — `insert` / `update` / `delete` / `approve` / `reject` / `verify` |
| `entity_table` | text        | NOT NULL                                                                    |
| `entity_id`    | uuid        | NOT NULL                                                                    |
| `changes`      | jsonb       | NULL — changed columns only, PII columns excluded                           |
| `created_at`   | timestamptz | NOT NULL DEFAULT now()                                                      |

Written by `AFTER` triggers on `businesses`, `deals`, `submissions`, `reports`, `categories`.
Append-only: no UPDATE/DELETE grants to anyone except the owner via SQL.
Index: (`entity_table`, `entity_id`, `created_at desc`); (`created_at desc`).

---

## 4. Functions

| Function                                                         | Security                 | Called by                 | Purpose                                                                                                                                                                       |
| ---------------------------------------------------------------- | ------------------------ | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `set_updated_at()`                                               | trigger                  | triggers                  | Maintain `updated_at`                                                                                                                                                         |
| `normalize_search(text)`                                         | IMMUTABLE                | generated columns, search | `lower(unaccent(...))` via immutable wrapper                                                                                                                                  |
| `today_local()`                                                  | STABLE                   | policies, queries         | Current date in Europe/Belgrade                                                                                                                                               |
| `private.is_admin()` (schema not exposed by the Data API)        | SECURITY DEFINER, STABLE | RLS policies              | `auth.uid()` in active `admins` AND `auth.jwt()->>'aal' = 'aal2'`                                                                                                             |
| `search_deals(q, category, max_results, skip)`                   | INVOKER                  | public                    | Every term matches title/business/category/neighbourhood (unaccent substring, or trigram word similarity ≥ 0.5 for 4+ chars, M5); best matches first; public-only; ≤ 100 rows |
| ~~`nearby_deals(lat, lng, radius_m, category_slug, limit)`~~     | —                        | —                         | Not built: replaced by browser-side distance sorting (ADR-025); no position reaches the server                                                                                |
| `approve_submission(submission_id, business jsonb, deals jsonb)` | INVOKER (RLS: admin)     | admin action              | Transaction: create/update business + deals (published, verified now), set submission approved + `resulting_business_id`                                                      |
| `admin_dashboard_stats()`                                        | INVOKER (RLS: admin)     | admin dashboard           | Aggregated counts                                                                                                                                                             |
| `purge_expired_personal_data()`                                  | SECURITY DEFINER         | pg_cron                   | Null out contact data / IP hashes after retention period (D-12)                                                                                                               |

Public functions run as the caller (`SECURITY INVOKER`), so RLS still applies.
`EXECUTE` on admin functions is revoked from `anon`.

Implemented helpers (M4): `deal_is_public(status, business_id, starts_at, expires_at)` (INVOKER, backs the
deals policy) and the trigger `audit_change()` (SECURITY DEFINER, writes `audit_log`; excludes contact
columns, IP hashes, `payload`, generated search columns and `updated_at`; classifies approve / reject /
verify). `EXECUTE` on every function is revoked from `public`/`anon`/`authenticated` and granted back
only for `normalize_search`, `today_local`, `deal_is_public`, `search_deals` and `private.is_admin`
(the `private` schema is not exposed through the Data API, so `is_admin` cannot be called over HTTP —
Security Advisor finding on staging, 2026-11-29).

---

## 5. RLS policies

Default: RLS enabled, **no policy = no access**. One permissive SELECT policy per table and role
(Performance Advisor: multiple permissive policies are evaluated for every row). Write grants for `anon` are revoked on every table.

Supabase's default privileges grant `anon`/`authenticated` ALL on new tables in `public` — including
TRUNCATE, which RLS does not cover. The access-control migration revokes all table, sequence and
function privileges (and the default privileges for future objects of role `postgres`) and grants back
explicitly: every new table must grant what it needs.

| Table       | Policy                     | Role                | Command                  | Rule                                                        |
| ----------- | -------------------------- | ------------------- | ------------------------ | ----------------------------------------------------------- |
| categories  | `categories_read`          | anon, authenticated | SELECT                   | `is_active or (select private.is_admin())`                  |
| categories  | `categories_admin_*`       | authenticated       | INSERT / UPDATE / DELETE | `(select private.is_admin())`                               |
| businesses  | `businesses_read`          | anon, authenticated | SELECT                   | `status = 'published' or (select private.is_admin())`       |
| businesses  | `businesses_admin_*`       | authenticated       | INSERT / UPDATE / DELETE | `(select private.is_admin())`                               |
| deals       | `deals_read`               | anon, authenticated | SELECT                   | `public.deal_is_public(...) or (select private.is_admin())` |
| deals       | `deals_admin_*`            | authenticated       | INSERT / UPDATE / DELETE | `(select private.is_admin())`                               |
| submissions | `submissions_admin_read`   | authenticated       | SELECT                   | `(select private.is_admin())`                               |
| submissions | `submissions_admin_update` | authenticated       | UPDATE                   | `(select private.is_admin())`                               |
| reports     | `reports_admin_read`       | authenticated       | SELECT                   | `(select private.is_admin())`                               |
| reports     | `reports_admin_update`     | authenticated       | UPDATE                   | `(select private.is_admin())`                               |
| admins      | `admins_admin_read`        | authenticated       | SELECT                   | `(select private.is_admin())`                               |
| audit_log   | `audit_admin_read`         | authenticated       | SELECT                   | `(select private.is_admin())`                               |

Public inserts into `submissions` / `reports` are performed by the server with the secret key
(bypasses RLS by design) **only** after Zod validation, Turnstile verification and rate limiting.
No DELETE policy on `submissions`/`reports` (status changes instead; purge via scheduled function).

### Column-level grants for `anon`

Even where a row is public, internal columns are not exposed:

- `businesses`: grant SELECT on all columns **except** `created_by`.
- `deals`: grant SELECT on all columns **except** `last_verified_by`.

Consequence: `select *` is refused for `anon`; the app always lists columns (`lib/db`).
`authenticated` gets all columns (admins need them; column privileges cannot depend on the row);
RLS still limits non-admins to published rows, and only invited admins can sign in.

### Storage policies (`storage.objects`)

| Bucket                         | Policy               | Rule                                                                       |
| ------------------------------ | -------------------- | -------------------------------------------------------------------------- |
| `business-images` (public)     | read                 | public bucket                                                              |
| `business-images`              | insert/update/delete | `authenticated` AND `(select private.is_admin())`                          |
| `submission-uploads` (private) | select               | `authenticated` AND `(select private.is_admin())` (admins get signed URLs) |
| `submission-uploads`           | insert               | none (server secret key only)                                              |

Bucket settings: `file_size_limit = 2MB`, `allowed_mime_types = {image/jpeg,image/png,image/webp}`.
Object paths: `submissions/{submission_id}/{uuid}.webp`, `businesses/{business_id}/{uuid}.webp`
(random names; never user-supplied filenames).

---

## 6. RLS test matrix (pgTAP, Milestone 4)

For each table, assert for roles **anon**, **authenticated non-admin**, **admin with aal1**,
**admin with aal2**:

- SELECT returns only permitted rows/columns (draft/hidden/expired/future deals invisible to public).
- INSERT / UPDATE / DELETE denied where not explicitly allowed (including `admins` self-insert).
- Admin functions not executable by anon; return/raise correctly for non-admin.
- Inactive admin (`is_active = false`) has no admin access.
- Storage: anon cannot list or read `submission-uploads`; non-admin cannot write `business-images`.
