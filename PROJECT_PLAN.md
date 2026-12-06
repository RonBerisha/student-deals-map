# Student Deals Map — Project Plan

> Status: **Milestone 5 — Interactive map & discovery: implemented on `feat/m5-discovery`, awaiting owner review** (staging migration and preview check pending) — see §20. Milestone 4 approved 2026-11-30.
> Last updated: 2026-12-06
> Companion documents: [`CLAUDE.md`](CLAUDE.md) · [`docs/database.md`](docs/database.md) · [`docs/decisions.md`](docs/decisions.md)

---

## Table of contents

1. [Product overview](#1-product-overview)
2. [Product requirements](#2-product-requirements)
3. [Functional requirements](#3-functional-requirements)
4. [Non-functional requirements](#4-non-functional-requirements)
5. [Technical architecture](#5-technical-architecture)
6. [Database architecture](#6-database-architecture)
7. [Security architecture](#7-security-architecture)
8. [Application folder structure](#8-application-folder-structure)
9. [Design system direction](#9-design-system-direction)
10. [Development milestones](#10-development-milestones)
11. [Testing strategy](#11-testing-strategy)
12. [Deployment strategy](#12-deployment-strategy)
13. [Technical risks and mitigations](#13-technical-risks-and-mitigations)
14. [External services and manual setup](#14-external-services-and-manual-setup)
15. [Decisions requiring owner approval](#15-decisions-requiring-owner-approval)
16. [Milestone 1 checklist](#16-milestone-1-checklist)
17. [Milestone 2 checklist](#17-milestone-2-checklist)
18. [Milestone 3 checklist](#18-milestone-3-checklist)

---

## 1. Product overview

**Student Deals Map** is a mobile-first web platform that helps university students in
**Prishtinë, Kosovo** discover businesses offering student discounts.

| Audience       | Goal                                               | Account?                               |
| -------------- | -------------------------------------------------- | -------------------------------------- |
| Students       | Find trustworthy, current student discounts nearby | No accounts (out of scope)             |
| Businesses     | Get listed with their student offer                | No accounts — submit via a public form |
| Administrators | Curate, verify and moderate all content            | Yes — Supabase Auth, invite-only, MFA  |

**Core value proposition:** every published offer is _human-verified_ and shows _when it was
last verified_. Trust is the product; the map is the interface.

**Scope boundaries (v1):**

- Geography: Prishtinë only (data model allows more cities later).
- Language: all public UI in **Albanian (sq)**. Code, comments, docs in English.
- Out of scope: student accounts, favourites synced to an account, payments, business
  self-service dashboards, native mobile apps, reviews/ratings, push notifications.

---

## 2. Product requirements

### 2.1 User stories — Students (public, anonymous)

| ID   | Story                                                                                                                           | Priority |
| ---- | ------------------------------------------------------------------------------------------------------------------------------- | -------- |
| S-01 | As a student, I can see student offers on an interactive map of Prishtinë.                                                      | Must     |
| S-02 | I can browse all active offers as a list (alternative to the map, also for accessibility).                                      | Must     |
| S-03 | I can search businesses/offers by name, tolerant of missing diacritics (e.g. "cajtore" ≈ "Çajtore", "prishtine" ≈ "Prishtinë"). | Must     |
| S-04 | I can filter offers by category.                                                                                                | Must     |
| S-05 | I can see offers near my current location, sorted by distance (opt-in geolocation).                                             | Must     |
| S-06 | I can open a business page with its details, photos, offers, address and hours.                                                 | Must     |
| S-07 | I can read each offer's conditions (e.g. student ID required, valid days/times).                                                | Must     |
| S-08 | I can see when an offer was last verified, with a clear "verified" indicator when recent.                                       | Must     |
| S-09 | I can see an offer's expiration date, and offers past expiry are never shown.                                                   | Must     |
| S-10 | I can get directions to a business in my maps app with one tap.                                                                 | Must     |
| S-11 | I can report an invalid or outdated offer without an account.                                                                   | Must     |
| S-12 | I can share a business page link (proper preview image/title in messaging apps).                                                | Should   |

### 2.2 User stories — Businesses (public, anonymous)

| ID   | Story                                                                                                        | Priority |
| ---- | ------------------------------------------------------------------------------------------------------------ | -------- |
| B-01 | As a business, I can submit my business information (name, category, address, map location, contact, hours). | Must     |
| B-02 | I can submit one or more student offers with conditions.                                                     | Must     |
| B-03 | I can upload a few business images (logo / cover / gallery).                                                 | Must     |
| B-04 | I can set an optional start and expiration date for each offer.                                              | Must     |
| B-05 | I do not need to create an account; I receive an on-screen confirmation.                                     | Must     |
| B-06 | I can request a correction to an existing listing (submission type "update").                                | Should   |

### 2.3 User stories — Administrators

| ID   | Story                                                                                                                   | Priority                   |
| ---- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| A-01 | As an admin, I log in securely (email + password + TOTP MFA).                                                           | Must                       |
| A-02 | I can create, edit, hide and publish businesses.                                                                        | Must                       |
| A-03 | I can create, edit, hide and publish offers.                                                                            | Must                       |
| A-04 | I can review pending submissions, edit them, and approve (creating/updating business + offers) or reject with a reason. | Must                       |
| A-05 | I can review user reports and resolve/dismiss them, hiding or re-verifying the offer.                                   | Must                       |
| A-06 | I can mark an offer as verified today (updates "last verified").                                                        | Must                       |
| A-07 | I can see and hide expired offers; expired offers disappear from public views automatically.                            | Must                       |
| A-08 | I can see platform statistics (counts, pending queue, stale verifications, reports).                                    | Must                       |
| A-09 | I can see an audit trail of admin changes.                                                                              | Should (see Decision D-07) |

---

## 3. Functional requirements

### 3.1 Public discovery

- **FR-1 Map** — Leaflet map centred on Prishtinë (≈ 42.6629, 21.1655). Custom markers per
  category; selecting a marker opens a compact preview card (bottom sheet on mobile, popover on
  desktop) linking to the business page. The map is lazy-loaded client-side only.
- **FR-2 List** — Responsive card grid/list of active offers; same filters as the map. On mobile
  a "Harta / Lista" toggle switches views; on desktop they sit side by side.
- **FR-3 Search** — Single search box matching business name, offer title and category,
  accent-insensitive and typo-tolerant (Postgres `unaccent` + `pg_trgm`). Debounced; state
  reflected in the URL (`?q=`), so results are shareable and back-button friendly.
- **FR-4 Category filter** — Chips for active categories (`?kategoria=`); combinable with search
  and nearby.
- **FR-5 Nearby** — "Afër meje" asks for browser geolocation **only on user action**; results
  sorted by distance with distance labels. Location is used **only in the browser** to sort the
  loaded public offers (ADR-025, owner 2026-12-05); it is **never sent to the server or stored**.
  Denied/unavailable → graceful message and Prishtinë-centre fallback.
- **FR-6 Business page** — `/bizneset/[slug]`: name, category, description, address, mini-map,
  opening hours, contact links, image gallery, all active offers, "Udhëzime" (directions)
  button, "Raporto" (report) action per offer. Server-rendered with metadata, Open Graph and
  `LocalBusiness` JSON-LD.
- **FR-7 Offer display** — Each offer shows: title, discount (e.g. "-20%"), conditions,
  "requires student ID" flag, valid days/hours note, start date, expiry date
  ("Skadon më 15 dhjetor 2026" / "Pa afat skadimi"), "expires soon" indicator (≤ 7 days),
  verification state (see FR-8).
- **FR-8 Verification state** — Computed from `last_verified_at`:
  - ≤ **60 days** (configurable; Decision D-09): green "Verifikuar" badge + date.
  - \> 60 days: neutral grey "Verifikuar së fundmi më …" (no green).
  - A published offer must always have a verification date (DB constraint).
- **FR-9 Expiry** — Expiry is a calendar date, inclusive, evaluated in the
  `Europe/Belgrade` time zone (Kosovo's IANA zone). Offers with `expires_at < today` or
  `starts_at > today` are excluded from all public queries at the database level.
- **FR-10 Directions** — Deep link with coordinates, no API key:
  `https://www.google.com/maps/dir/?api=1&destination={lat},{lng}`; Apple Maps link on iOS.
- **FR-11 Report an offer** — Short form: reason (expired / wrong info / business closed /
  discount not honoured / other), optional message, optional email for follow-up, anti-bot
  check. Confirmation shown; no public visibility of reports.

### 3.2 Business submissions

- **FR-12 Submission form** — `/shto-oferte`, multi-step on mobile:
  1. Business info (name, category, description, address, phone, website/Instagram, hours).
  2. Location (pin on map, constrained to the Prishtinë bounding area; address text required).
  3. Offers (1–5): title, discount type/value, conditions, student-ID flag, start/expiry dates.
  4. Images (≤ 4; JPEG/PNG/WebP; resized and re-encoded in the browser before upload).
  5. Contact person (name, email and/or phone — private, admin-only) + consent checkboxes
     (accuracy, image rights, privacy notice).
- **FR-13 Validation** — The same Zod schema validates on the client (UX) and on the server
  (authority). The server is the only trust boundary.
- **FR-14 Anti-abuse** — Cloudflare Turnstile token verified server-side + per-IP-hash rate
  limit (e.g. 3 submissions/hour, 10 reports/hour) + honeypot field.
- **FR-15 Result** — Submission stored as `pending`; nothing is publicly visible until an admin
  approves it. Confirmation screen explains the review process.

### 3.3 Administration (`/admin`)

- **FR-16 Auth** — Email/password via Supabase Auth, **public sign-up disabled**, admins invited
  manually, TOTP MFA required (AAL2) for every admin operation (Decision D-06).
- **FR-17 Dashboard** — KPIs: published businesses, active offers, offers expiring in 7 days,
  offers with stale verification (> 60 days), pending submissions, open reports; recent activity.
- **FR-18 Businesses CRUD** — Table with search/filter by status/category; create/edit form with
  map pin picker, slug editing (unique, auto-generated from name with Albanian transliteration
  ë→e, ç→c), image management, publish/hide.
- **FR-19 Offers CRUD** — Per-business offer management; publish/hide; "Verifiko sot"
  (verify today) one-click action; bulk "hide expired".
- **FR-20 Submissions queue** — List pending → detail view showing submitted data and private
  images (short-lived signed URLs) → edit → **Approve** (atomic DB function creates/updates
  business + offers, copies approved images to the public bucket, marks submission approved)
  or **Reject** (reason) or **Mark spam**.
- **FR-21 Reports queue** — List open reports grouped by offer → actions: hide offer,
  re-verify offer, edit offer, resolve, dismiss; resolution note.
- **FR-22 Statistics** — Served by an admin-only SQL function; no third-party analytics needed
  for v1 (Decision D-10 for optional page analytics).

### 3.4 Static & legal pages (Albanian)

- About (`/rreth-nesh`), For businesses (explains the process), Privacy policy (`/privatesia`),
  Terms (`/kushtet`), 404 and error pages.

---

## 4. Non-functional requirements

| Area                | Requirement                                                                                                                                                                                                                                                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Performance**     | Mobile (mid-range Android, 4G): LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 on home and business pages. Map JS loaded only when the map is visible. Initial JS for non-map pages kept minimal (Server Components by default).                                                                                                       |
| **Responsiveness**  | Mobile-first from 360 px width; tested at 360, 390, 768, 1024, 1440 px. Touch targets ≥ 44×44 px.                                                                                                                                                                                                                            |
| **Accessibility**   | WCAG 2.2 AA: keyboard navigation, visible focus, semantic HTML, labelled forms, colour contrast ≥ 4.5:1 (green accents checked), list view as the accessible alternative to the map, `prefers-reduced-motion` respected. `lang="sq"` on `<html>`.                                                                            |
| **Localization**    | All public strings centralised in one Albanian dictionary (no hard-coded copy scattered in components). Dates/numbers via `Intl` with `sq` locale; currency EUR; phone format +383.                                                                                                                                          |
| **SEO**             | SSR/ISR business and category pages, unique titles/descriptions in Albanian, `sitemap.xml`, `robots.txt`, canonical URLs, Open Graph images, JSON-LD.                                                                                                                                                                        |
| **Security**        | See §7. RLS on every exposed table; secret key server-only; OWASP Top 10 addressed; security headers; dependency audit in CI.                                                                                                                                                                                                |
| **Privacy**         | Data minimisation; no tracking cookies; geolocation never stored; IPs stored only as salted HMAC hashes; submitter contact data admin-only with a retention limit (12 months, Decision D-12). Aligned with Kosovo's Law No. 06/L-082 on Protection of Personal Data (GDPR-aligned) — legal review recommended before launch. |
| **Reliability**     | Graceful empty/error/loading states everywhere; map tile failure does not break the list view; forms preserve input on validation error.                                                                                                                                                                                     |
| **Maintainability** | Strict TypeScript (`strict`, `noUncheckedIndexedAccess`), ESLint, Prettier, generated DB types, small reusable components, documented decisions (ADRs).                                                                                                                                                                      |
| **Observability**   | Vercel function logs; structured server-side error logging without PII; Supabase logs and Security/Performance Advisors reviewed each milestone.                                                                                                                                                                             |
| **Scalability**     | Designed for hundreds of businesses and low thousands of daily visitors on free/low tiers; schema supports multiple cities without migration of existing data.                                                                                                                                                               |
| **Browser support** | Last 2 versions of Chrome, Safari (iOS ≥ 16), Firefox, Edge, Samsung Internet.                                                                                                                                                                                                                                               |

---

## 5. Technical architecture

### 5.1 Stack

Exact versions are pinned at install time in Milestone 2 (latest stable, mutually compatible).
Expected majors at the time of writing: Next.js 16 · React 19 · Tailwind CSS 4 · Zod 4 ·
Leaflet 1.9 · React Leaflet 5 · `@supabase/supabase-js` 2 + `@supabase/ssr` · Vitest · Playwright.

| Layer      | Technology                                                     | Notes                                                            |
| ---------- | -------------------------------------------------------------- | ---------------------------------------------------------------- |
| Framework  | Next.js (App Router), React, TypeScript strict                 | Server Components by default; Server Actions for mutations       |
| Styling    | Tailwind CSS                                                   | Design tokens via CSS variables / `@theme`                       |
| Data       | Supabase Postgres                                              | SQL migrations, RLS, SQL functions for atomic admin operations   |
| Auth       | Supabase Auth                                                  | Admins only; cookie sessions via `@supabase/ssr`                 |
| Files      | Supabase Storage                                               | `business-images` (public read) · `submission-uploads` (private) |
| Maps       | Leaflet + React Leaflet                                        | Raster tiles from an OSM-based provider (Decision D-02)          |
| Validation | Zod                                                            | Shared client/server schemas; env validation                     |
| Anti-bot   | Cloudflare Turnstile                                           | Decision D-03                                                    |
| Tests      | Vitest (+ Testing Library), Playwright, pgTAP via Supabase CLI | §11                                                              |
| Hosting    | Vercel                                                         | Preview per PR, production from `main`                           |
| VCS / CI   | GitHub + GitHub Actions                                        | Lint, typecheck, tests, build                                    |

**Deliberately not used:** global state libraries (URL + server state suffices), ORMs (Supabase
client + generated types + SQL functions), UI kits with heavy runtime, i18n frameworks
(single-locale dictionary is enough for v1), analytics SDKs.

### 5.2 System context

```mermaid
flowchart LR
  subgraph Browser
    S[Student]:::u
    B[Business]:::u
    A[Admin]:::u
  end
  subgraph Vercel["Vercel — Next.js app"]
    RSC[Server Components<br/>public pages, ISR]
    SA[Server Actions<br/>submissions, reports, admin]
    PX[Proxy / middleware<br/>session refresh, /admin gate]
  end
  subgraph Supabase
    PG[(Postgres + RLS)]
    AU[Auth]
    ST[Storage]
  end
  T[Tile provider]
  CF[Cloudflare Turnstile]
  MAPS[Google / Apple Maps<br/>directions deep link]

  S -->|HTTPS| RSC
  B -->|form + images| SA
  A -->|session cookie| PX --> SA
  RSC -->|publishable key, anon role| PG
  SA -->|secret key, server-only<br/>inserts submissions/reports| PG
  SA -->|admin session, RLS enforced| PG
  SA --> ST
  SA -->|verify token| CF
  PX --> AU
  S -->|tiles| T
  S -.->|tap Udhëzime| MAPS
  classDef u fill:#f4f4f5,stroke:#a1a1aa
```

### 5.3 Data-access paths (the core security design)

| Path                                             | Who                                    | Supabase credential                                           | Enforcement                                                                                                                                                                 |
| ------------------------------------------------ | -------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Public read**                                  | Anyone                                 | Publishable key → `anon` role                                 | RLS: only published, active, non-expired rows; column-level grants hide internal columns                                                                                    |
| **Public write** (submissions, reports, uploads) | Anyone, via Server Action only         | Secret key, inside a `server-only` module                     | Zod validation → Turnstile → rate limit → narrow insert function. `anon` has **no** write grants at all, so the public API cannot be used to bypass these checks. (ADR-004) |
| **Admin read/write**                             | Authenticated admin                    | Publishable key + admin's session JWT → `authenticated` role  | RLS policies require `is_admin()` (active admin row + MFA `aal2`). The secret key is **not** used for admin CRUD, so RLS remains the authority.                             |
| **Admin image publish**                          | Authenticated admin, via Server Action | Secret key for cross-bucket copy only, after `requireAdmin()` | Server re-checks admin + validates file signature before copying                                                                                                            |

### 5.4 Rendering & caching

- Public pages: Server Components fetching with the anon client (no cookies) → cacheable.
  Next.js 16 **Cache Components** are enabled (ADR-016): public data functions use
  `'use cache'` with `cacheTag()` and `cacheLife()`; admin mutations call `updateTag()`/
  `revalidateTag()` so changes appear within seconds. Expiry is enforced in SQL relative to
  "today", and a bounded `cacheLife` (e.g. hourly) limits staleness of cached pages.
  (API names to be confirmed against the bundled Next.js docs when implemented in M4.)
- Map/list discovery: server-renders the initial list; filters update via URL search params.
- Admin: fully dynamic, never cached, `noindex`.

### 5.5 Layering inside the app

```
UI (app/, components/)            → renders; no direct DB calls in client components
   ↓
Server Actions / Route Handlers   → auth check, input parsing (Zod), call services
   ↓
Services (lib/services)           → business rules (approve submission, verify deal, rate limits)
   ↓
Data access (lib/db)              → typed Supabase queries / RPC calls only
   ↓
Supabase (RLS, SQL functions)     → final authority on access and integrity
```

### 5.6 Proposed public routes (Albanian, ASCII slugs — Decision D-08)

| Route                                    | Purpose                                                             |
| ---------------------------------------- | ------------------------------------------------------------------- |
| `/`                                      | Home: search, categories, nearby, latest verified offers, map entry |
| `/harta`                                 | Full-screen map with filters                                        |
| `/ofertat`                               | Offer list with search, category and nearby filters                 |
| `/kategorite/[slug]`                     | Category landing page (SEO)                                         |
| `/bizneset/[slug]`                       | Business page                                                       |
| `/shto-oferte`                           | Business submission form                                            |
| `/rreth-nesh`, `/privatesia`, `/kushtet` | Static pages                                                        |
| `/admin/...`                             | Admin area (Albanian UI, `noindex`)                                 |

---

## 6. Database architecture

Full column-level specification, constraints, indexes, RLS matrix and SQL functions:
**[`docs/database.md`](docs/database.md)**. Summary below.

### 6.1 Entity relationship diagram

```mermaid
erDiagram
  categories  ||--o{ businesses  : "classifies"
  businesses  ||--o{ deals       : "offers"
  businesses  |o--o{ submissions : "result of / target of"
  businesses  |o--o{ reports     : "about"
  deals       |o--o{ reports     : "about"
  admins      |o--o{ submissions : "reviews"
  admins      |o--o{ reports     : "resolves"
  admins      |o--o{ deals       : "verifies"
  auth_users  ||--|| admins      : "is"
  admins      |o--o{ audit_log   : "performs (proposed)"

  categories {
    uuid id PK
    text slug UK
    text name
    text icon
    int  sort_order
    bool is_active
  }
  businesses {
    uuid id PK
    uuid category_id FK
    text slug UK
    text name
    text description
    text address
    text city
    float8 latitude
    float8 longitude
    jsonb opening_hours
    text cover_image_path
    text logo_path
    business_status status
    timestamptz published_at
  }
  deals {
    uuid id PK
    uuid business_id FK
    text title
    discount_type discount_type
    numeric discount_value
    text conditions
    bool requires_student_id
    date starts_at
    date expires_at
    timestamptz last_verified_at
    uuid last_verified_by FK
    deal_status status
  }
  submissions {
    uuid id PK
    submission_type type
    submission_status status
    jsonb payload
    text business_name
    text contact_email
    text[] image_paths
    uuid target_business_id FK
    uuid resulting_business_id FK
    uuid reviewed_by FK
    text submitter_ip_hash
  }
  reports {
    uuid id PK
    uuid deal_id FK
    uuid business_id FK
    report_reason reason
    text message
    report_status status
    uuid resolved_by FK
    text reporter_ip_hash
  }
  admins {
    uuid id PK "= auth.users.id"
    text email
    text full_name
    admin_role role
    bool is_active
  }
  audit_log {
    bigint id PK
    uuid admin_id FK
    text action
    text entity_table
    uuid entity_id
    jsonb changes
  }
```

All tables have `created_at` and `updated_at` (`timestamptz`, maintained by a shared trigger)
except the append-only `audit_log` (`created_at` only).

### 6.2 Key modelling decisions

- **UUID PKs** (`gen_random_uuid()`), `audit_log` uses `bigint identity` (append-only, internal).
- **Enums** for statuses: `business_status (draft, published, hidden)`,
  `deal_status (draft, published, hidden)`, `submission_status (pending, approved, rejected, spam)`,
  `report_status (open, in_review, resolved, dismissed)`, plus `submission_type`,
  `report_reason`, `discount_type`, `admin_role`.
- **"Expired" is computed, not stored** — derived from `expires_at` vs today (Europe/Belgrade),
  so it can never be stale. Admin "hide expired" sets `status = hidden` explicitly.
- **Submissions store a versioned `jsonb` payload** (validated by Zod before insert) plus a few
  denormalised columns for listing/search. Approval converts it to normalised rows in one
  transaction via `approve_submission()`.
- **Coordinates** as `double precision` with range CHECKs + app-level Prishtinë bounds.
  Nearby sorting happens in the browser (ADR-025, supersedes the planned SQL nearby function);
  PostGIS deferred until data volume justifies it (ADR-007).
- **Search**: `unaccent` + `pg_trgm` GIN index on a normalised name (Postgres has no Albanian
  full-text dictionary).
- **Slugs**: unique, lower-case ASCII, generated with Albanian transliteration, editable by admins.

### 6.3 Migration plan (Milestone 4)

1. `extensions` — `pgcrypto` (if needed), `unaccent`, `pg_trgm`.
2. `enums` and `set_updated_at()` trigger function.
3. `categories`, `businesses`, `deals`.
4. `admins` + `is_admin()` helper.
5. `submissions`, `reports`.
6. `audit_log` + triggers (if D-07 approved).
7. RLS enablement + policies + column grants for every table.
8. SQL functions: `search_deals` (M4). Owner decision 2026-11-29: `nearby_deals` moves to M5
   (2026-12-05: replaced by browser-side sorting, ADR-025),
   `approve_submission` and `admin_dashboard_stats` to M7 — each is built with the UI that uses it.
9. Storage buckets + storage policies.
10. `seed.sql` — categories (production-safe) and realistic demo data (local/staging only).

---

## 7. Security architecture

### 7.1 Threat model (summary)

| Threat                                                | Vector                                            | Mitigation                                                                                                                                                                   |
| ----------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unauthorised publishing/modification                  | Direct calls to Supabase REST with the public key | `anon` and non-admin `authenticated` roles have **no** INSERT/UPDATE/DELETE on any table; RLS denies by default; admin policies require `is_admin()`                         |
| Reading private data (submissions, reports, contacts) | Public API, IDOR on IDs                           | No SELECT policy for non-admins; private storage bucket; signed URLs with short TTL for admins                                                                               |
| Secret key leakage                                    | Client bundle, logs, repo                         | Only in server env vars (no `NEXT_PUBLIC_`), wrapped in `import 'server-only'` module, never logged; GitHub push protection + secret scanning; `.env*` git-ignored           |
| Admin account takeover                                | Credential stuffing, phishing                     | Sign-up disabled, strong passwords, **TOTP MFA required** (`aal2` checked in RLS), Supabase auth rate limits, short sessions, no admin link in public UI                     |
| Privilege escalation                                  | Non-admin inserting into `admins`                 | No write policies on `admins`; admins created only via SQL by the owner                                                                                                      |
| Spam / abuse of public forms                          | Bots, flooding                                    | Turnstile, honeypot, per-IP-hash rate limits, size limits, all content moderated before publication                                                                          |
| Malicious uploads                                     | Polyglot files, SVG XSS, oversized files          | Allow-list JPEG/PNG/WebP (no SVG), magic-byte check server-side, size caps, browser re-encode (also strips EXIF/GPS), private bucket until approval, bucket MIME/size limits |
| XSS                                                   | User-submitted text                               | React escaping; plain text only (no HTML/Markdown rendering); no `dangerouslySetInnerHTML` with user data; CSP                                                               |
| CSRF                                                  | Cross-site form posts                             | Server Actions' built-in origin checks; `SameSite=Lax` auth cookies; mutations only via POST                                                                                 |
| Clickjacking                                          | Framing the admin                                 | `frame-ancestors 'none'` / `X-Frame-Options: DENY`                                                                                                                           |
| SQL injection                                         | RPC parameters                                    | Parameterised Supabase client calls; SQL functions with typed params, `set search_path = ''`                                                                                 |
| Privacy breach                                        | Location, IPs, contact data                       | Geolocation never sent to the server and never stored (ADR-025); IPs → HMAC-SHA256 with secret salt; retention purge job; admin-only access                                  |
| Supply chain                                          | Malicious npm packages                            | Minimal dependencies, lockfile committed, `npm audit` + Dependabot, review new deps in PRs                                                                                   |

### 7.2 Authentication & authorisation

- Supabase Auth email/password for admins; **public sign-ups disabled** in project settings.
- Next.js proxy/middleware refreshes the session cookie and redirects unauthenticated `/admin`
  requests to `/admin/login` (UX only — **not** a security boundary).
- Every admin Server Component layout and Server Action calls `requireAdmin()`, which verifies
  the JWT server-side (`getClaims()`/`getUser()`, never trusting `getSession()` alone), checks
  `aal2`, and checks the `admins` row.
- RLS is the final authority: helper `private.is_admin()` (`SECURITY DEFINER`, `search_path = ''`,
  checks `auth.uid()` in active `admins` **and** `auth.jwt()->>'aal' = 'aal2'`).

### 7.3 Row Level Security matrix (summary)

| Table       | anon                                                                    | authenticated (non-admin) | admin (aal2)   |
| ----------- | ----------------------------------------------------------------------- | ------------------------- | -------------- |
| categories  | SELECT active                                                           | SELECT active             | ALL            |
| businesses  | SELECT published (safe columns)                                         | same as anon              | ALL            |
| deals       | SELECT published + parent published + within date window (safe columns) | same as anon              | ALL            |
| submissions | —                                                                       | —                         | SELECT, UPDATE |
| reports     | —                                                                       | —                         | SELECT, UPDATE |
| admins      | —                                                                       | —                         | SELECT         |
| audit_log   | —                                                                       | —                         | SELECT         |

Public inserts into `submissions`/`reports` happen only through the server-side path (§5.3).
Detailed policies: [`docs/database.md`](docs/database.md#5-rls-policies).

### 7.4 Storage

| Bucket               | Visibility | Write                                                             | Read                             |
| -------------------- | ---------- | ----------------------------------------------------------------- | -------------------------------- |
| `business-images`    | Public     | Admin only (storage RLS `is_admin()`) or server after admin check | Public URLs                      |
| `submission-uploads` | Private    | Server only (secret key) after validation                         | Admin via signed URLs (≤ 10 min) |

Bucket limits: max 2 MB per file, MIME allow-list `image/jpeg, image/png, image/webp`.
Orphaned/rejected uploads purged after 30 days.

### 7.5 Secrets & configuration

| Variable                                               | Exposure                               | Purpose                   |
| ------------------------------------------------------ | -------------------------------------- | ------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                 | Public                                 | Canonical URLs            |
| `NEXT_PUBLIC_SUPABASE_URL`                             | Public                                 | Supabase endpoint         |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`                 | Public                                 | Anon access (RLS-limited) |
| `SUPABASE_SECRET_KEY`                                  | **Server only**                        | Narrow server-side writes |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`                       | Public                                 | Widget                    |
| `TURNSTILE_SECRET_KEY`                                 | **Server only**                        | Token verification        |
| `NEXT_PUBLIC_MAP_TILE_URL` / `NEXT_PUBLIC_MAP_API_KEY` | Public (domain-restricted at provider) | Tiles                     |
| `IP_HASH_SECRET`                                       | **Server only**                        | HMAC salt for IP hashing  |

All variables validated at boot by a Zod schema in `lib/env.ts` (separate server/client schemas);
the build fails if a server-only variable is referenced from client code. `.env.example`
documents names with empty values; real values live only in `.env.local` (git-ignored),
Vercel env settings and GitHub Actions secrets.

### 7.6 HTTP security headers

`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy:
strict-origin-when-cross-origin`, `Permissions-Policy: geolocation=(self), camera=(), microphone=()`,
`X-Frame-Options: DENY`, and a Content-Security-Policy allowing only self, Supabase, the tile
provider and Turnstile. Nonce-based script CSP forces dynamic rendering in Next.js, so v1 uses a
strict CSP for all non-script directives and evaluates nonces for `/admin` in Milestone 8 (R-11).

### 7.7 Security process

- Supabase **Security Advisor** and **Performance Advisor** clean before each milestone sign-off.
- pgTAP RLS tests for every table and role (§11).
- `npm audit` / Dependabot; GitHub secret scanning + push protection.
- Milestone 8: full audit (OWASP ASVS L1 checklist), header scan, manual penetration-style
  checks against the public API with the publishable key.

---

## 8. Application folder structure

Created incrementally — folders appear when the first real file needs them (no empty scaffolding).

```
student-deals-map/
├── app/                              # Next.js App Router (routing + composition only)
│   ├── (public)/                     # Public site: shared header/footer layout
│   │   ├── layout.tsx
│   │   ├── page.tsx                  # /
│   │   ├── harta/page.tsx            # /harta
│   │   ├── ofertat/page.tsx          # /ofertat
│   │   ├── kategorite/[slug]/page.tsx
│   │   ├── bizneset/[slug]/page.tsx
│   │   ├── shto-oferte/page.tsx      # submission form
│   │   ├── rreth-nesh/ privatesia/ kushtet/
│   ├── admin/
│   │   ├── login/page.tsx
│   │   └── (protected)/              # layout calls requireAdmin()
│   │       ├── layout.tsx
│   │       ├── page.tsx              # dashboard / statistics
│   │       ├── businesses/ deals/ submissions/ reports/
│   ├── auth/callback/route.ts        # Supabase auth redirects (password reset)
│   ├── layout.tsx                    # <html lang="sq">, fonts, global providers
│   ├── not-found.tsx  error.tsx  globals.css
│   ├── sitemap.ts  robots.ts
├── components/
│   ├── ui/                           # Primitives: Button, Input, Select, Badge, Card, Dialog, Sheet, Skeleton…
│   ├── layout/                       # Header, Footer, MobileNav, Container
│   ├── deals/                        # DealCard, DiscountBadge, VerifiedBadge, ExpiryLabel
│   ├── businesses/                   # BusinessCard, BusinessHeader, Gallery, DirectionsButton, OpeningHours
│   ├── map/                          # DealsMap (client-only), MarkerIcon, MapPreviewCard, LocationPicker
│   ├── search/                       # SearchBar, CategoryChips, NearbyToggle
│   ├── forms/                        # SubmissionForm steps, ReportForm, field components
│   └── admin/                        # DataTable, StatCard, ReviewPanel, StatusPill
├── lib/
│   ├── env.ts                        # Zod-validated environment
│   ├── supabase/                     # client.ts (browser) · server.ts (RSC/actions) · admin.ts (server-only secret key) · proxy.ts
│   ├── db/                           # Typed queries & RPC wrappers: categories, businesses, deals, submissions, reports, stats
│   ├── services/                     # Business logic: submissions, reports, verification, approval, image pipeline
│   ├── validation/                   # Zod schemas shared by client + server
│   ├── auth/                         # requireAdmin(), session helpers
│   ├── security/                     # turnstile.ts, rate-limit.ts, ip-hash.ts, file-signature.ts
│   ├── geo/                          # distance, Prishtinë bounds, directions URLs
│   ├── i18n/                         # sq.ts (all Albanian UI strings), format.ts (dates, currency, distance)
│   └── utils/                        # slugify (Albanian transliteration), cn(), dates (Europe/Belgrade)
├── hooks/                            # useGeolocation, useDebouncedValue, useMediaQuery, useDealFilters
├── types/
│   ├── database.ts                   # Generated: `supabase gen types typescript`
│   └── domain.ts                     # App-level types derived from DB types
├── public/                           # Static assets: icons, OG fallback, marker SVGs
├── supabase/
│   ├── config.jsonc                  # Supabase CLI local config
│   ├── migrations/                   # Timestamped SQL migrations (source of truth for schema)
│   ├── tests/                        # pgTAP tests (RLS, constraints, functions)
│   └── seed.sql                      # Local/staging seed data
├── tests/
│   ├── unit/                         # Vitest: lib/ logic, schemas, components
│   ├── e2e/                          # Playwright specs
│   └── fixtures/                     # Test data, sample images
├── docs/
│   ├── database.md                   # Schema, indexes, RLS, functions
│   ├── decisions.md                  # Architecture Decision Records
│   └── runbooks/                     # (M8–M9) deploy, rollback, admin onboarding, backups
├── .github/workflows/ci.yml          # lint · typecheck · format · unit · prod-gate build · build · e2e
├── CLAUDE.md
├── PROJECT_PLAN.md
├── .env.example
└── package.json, tsconfig.json, eslint/prettier/vitest/playwright configs
```

**Rules:** `app/` composes; `components/` render; `lib/db` is the only place that talks to
Supabase tables; `lib/services` holds rules; `lib/validation` is the single source of input
truth; anything importing `lib/supabase/admin.ts` must be server-only.

---

## 9. Design system direction

| Token            | Direction                                                                                                                                           |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surfaces         | White `#FFFFFF`, light greys (zinc-50/100) for page background and dividers                                                                         |
| Text             | Near-black (zinc-900) primary, zinc-600 secondary; never pure black on white                                                                        |
| Accent           | A single restrained green (≈ emerald-600/700, contrast-checked) used **only** for verified state and primary success; primary buttons in near-black |
| Category colours | Muted, desaturated marker tints; never competing with the verified green                                                                            |
| Typography       | One modern sans (proposal: **Geist**, fallback Inter) via `next/font`; tabular numerals for discounts/dates; restrained scale (12/14/16/18/24/32)   |
| Radius           | Small and consistent: 6 px controls, 10 px cards; pills only for badges                                                                             |
| Elevation        | Hairline borders first, very soft shadows on hover/overlays only                                                                                    |
| Spacing          | 4 px base grid; generous whitespace; max content width ~1200 px                                                                                     |
| Motion           | 150–220 ms ease-out for sheets, cards, map preview; no decorative animation; reduced-motion honoured                                                |
| Imagery          | Real business photos in consistent aspect ratios (4:3 cards, 16:9 cover), blur placeholders                                                         |
| Map              | Light, low-saturation basemap so markers and the green accent stand out                                                                             |

Milestone 3 produces the component library and page designs before data integration.

---

## 10. Development milestones

Each milestone ends with: checks run (lint, typecheck, tests, build), docs updated
(`PROJECT_PLAN.md`, `CLAUDE.md`, ADRs), an honest status report, and **owner approval**.

| #   | Milestone                                | Key deliverables                                                                                                                                                                                                                                       | Exit criteria                                                                                                        |
| --- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| 1   | **Planning & architecture**              | This plan, `CLAUDE.md`, `docs/database.md`, `docs/decisions.md`                                                                                                                                                                                        | Owner approves decisions in §15                                                                                      |
| 2   | **Initialization & deployment setup**    | Next.js + TS strict + Tailwind; ESLint/Prettier; Vitest + Playwright configured with smoke tests; `lib/env.ts`; Supabase CLI init (local); `.env.example`; Git repo + GitHub + CI; Vercel project with preview + production; security headers baseline | `npm run lint/typecheck/test/build` pass locally and in CI; a "hello" page deployed on Vercel preview and production |
| 3   | **Frontend UI/UX**                       | Design tokens, UI primitives, layout, all public pages with typed mock data, map with mock markers, responsive + accessibility pass, Albanian dictionary                                                                                               | Pages reviewed on mobile and desktop; component tests; no Supabase dependency yet                                    |
| 4   | **Database & backend integration**       | Migrations, RLS, column grants, SQL functions, storage buckets, seed, generated types, `lib/db` layer, public pages wired to real data                                                                                                                 | pgTAP RLS suite passes; Security Advisor clean; pages render from DB                                                 |
| 5   | **Interactive map & discovery**          | Real markers, preview cards, search (unaccent/trgm), category filters, nearby, URL state, list/map sync                                                                                                                                                | E2E discovery flows pass on mobile + desktop viewports                                                               |
| 6   | **Business pages & submissions**         | Business page (SEO, JSON-LD, gallery, directions), submission form (multi-step, images, Turnstile, rate limit), report form                                                                                                                            | E2E submission + report flows; abuse controls verified                                                               |
| 7   | **Admin dashboard**                      | Login + MFA, protected layout, CRUD, submission approval, reports queue, verification, stats, audit log                                                                                                                                                | E2E admin flows; RLS denies non-admin/no-MFA access                                                                  |
| 8   | **Testing, security & production audit** | Coverage gaps closed, accessibility audit, performance budget, security audit, CSP hardening, backup/restore test, runbooks                                                                                                                            | All checks green; audit report with findings resolved or accepted                                                    |
| 9   | **Launch & portfolio**                   | Production Supabase (incl. production-safe categories, M4 finding A2), domain, real data entry, monitoring, privacy/terms final, README, case study, screenshots                                                                                       | Production live; launch checklist complete                                                                           |

---

## 11. Testing strategy

| Level         | Tool                                                                     | Scope                                                                                                                                                                                       | When                           |
| ------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Static        | TypeScript strict, ESLint, Prettier                                      | Whole codebase                                                                                                                                                                              | Every commit (CI)              |
| Unit          | Vitest                                                                   | `lib/` — Zod schemas, slugify (Albanian), expiry/verification logic in Europe/Belgrade, distance & bounds, directions URLs, IP hashing, rate-limit logic, file-signature checks, formatters | M2 onward                      |
| Component     | Vitest + Testing Library (jsdom)                                         | DealCard states (verified/stale/expiring), forms (validation messages in Albanian), filters                                                                                                 | M3 onward                      |
| Database      | pgTAP via `supabase test db`                                             | RLS per table × role (anon / authenticated non-admin / admin aal1 / admin aal2), column grants, constraints, `approve_submission` atomicity, storage policies                               | M4 onward                      |
| Integration   | Vitest against local Supabase                                            | Services & Server Actions: submission pipeline, report pipeline, approval                                                                                                                   | M6–M7                          |
| End-to-end    | Playwright (Chromium desktop + mobile emulation, WebKit mobile)          | Discover → filter → business page → directions; submit offer; report; admin login → approve → visible publicly; unauthenticated `/admin` redirect                                           | M2 smoke, M3 discovery, M5+    |
| Accessibility | Playwright + `@axe-core/playwright` + manual keyboard/screen-reader pass | Key pages                                                                                                                                                                                   | M3, M8                         |
| Performance   | Lighthouse (mobile), Vercel Speed Insights optional                      | Home, map, business page                                                                                                                                                                    | M5, M8                         |
| Security      | Supabase Advisors, `npm audit`, header scan, manual API abuse tests      | Platform                                                                                                                                                                                    | Every milestone; deep audit M8 |

**Rules:** tests are never weakened or skipped to pass; security is never disabled for tests
(RLS tests run with real roles/JWTs); Turnstile uses Cloudflare's official test keys in
non-production; a test is reported as passing only after it has actually run.

**Coverage target:** ≥ 80 % lines for `lib/` (logic), qualitative coverage of all critical user
flows by E2E; UI components covered where they contain logic.

---

## 12. Deployment strategy

### 12.1 Environments

| Environment | App                        | Database                        | Purpose                                |
| ----------- | -------------------------- | ------------------------------- | -------------------------------------- |
| Local       | `next dev`                 | Supabase local (CLI + Docker)   | Development, pgTAP + integration tests |
| Preview     | Vercel preview per PR      | Supabase **staging** project    | Review, E2E against deployed build     |
| Production  | Vercel production (`main`) | Supabase **production** project | Live                                   |

### 12.2 Workflow

1. Feature branch → PR → CI (lint, typecheck, format, unit, production-gate build, build, E2E + axe) → Vercel preview.
2. Owner reviews preview → merge to `main` → Vercel production deploy.
3. Database: migrations are committed SQL (never pasted into the Supabase SQL Editor — owner
   decision 2026-11-29); applied to staging with `supabase db push`
   before merging, then to production as an explicit, checklisted release step
   (automate via GitHub Action with protected environment later).
4. Migrations are forward-only and backward-compatible (expand → migrate → contract),
   so a Vercel instant rollback never breaks against the current schema.

### 12.3 Operations

- **Backups:** Supabase free tier has limited backup options → scheduled `supabase db dump`
  (GitHub Action, encrypted artifact) from M8, or Supabase Pro at launch (Decision D-11).
- **Free-tier pausing:** inactive free Supabase projects pause → production on Pro, or a
  documented keep-alive until then.
- **Monitoring:** Vercel logs/alerts, Supabase logs, uptime check (free external monitor) at launch.
- **Runbooks (M8):** deploy, rollback, rotate keys, add/remove admin, restore backup.

---

## 13. Technical risks and mitigations

| ID   | Risk                                                                                                                    | Impact         | Mitigation                                                                                                                                            |
| ---- | ----------------------------------------------------------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-01 | **Project inside OneDrive** — sync locks/corrupts `node_modules` and `.next`, slow installs, phantom file errors        | High           | Move to a non-synced path (e.g. `C:\dev\student-deals-map`) before M2; GitHub is the backup (D-01)                                                    |
| R-02 | **Leaflet is browser-only** — `window is not defined` during SSR; default marker icons break under bundlers             | Medium         | Client-only map component loaded via `next/dynamic` with `ssr: false`; custom SVG `divIcon` markers; Leaflet CSS imported once                        |
| R-03 | **Tile provider terms** — the public OSM tile server forbids heavy/app usage; free tiers are often non-commercial       | High           | Use a provider with an API key restricted by domain (D-02); attribution always shown; tile URL configurable via env                                   |
| R-04 | **Public forms abused** (spam, flooding, malicious images)                                                              | High           | Turnstile + honeypot + IP-hash rate limits + moderation queue + strict file handling (§7)                                                             |
| R-05 | **Secret key misuse** — bypasses RLS if leaked or used too broadly                                                      | Critical       | Single `server-only` module, used only for public inserts and image copy; lint rule/grep check in CI; key rotation runbook                            |
| R-06 | **RLS mistakes** expose private data or allow writes                                                                    | Critical       | Deny-by-default, column grants, pgTAP matrix tests per role, Security Advisor, review every policy in PRs                                             |
| R-07 | **Time-zone off-by-one on expiry** (UTC server vs local date)                                                           | Medium         | Date-only `expires_at`; evaluate "today" in `Europe/Belgrade` in SQL; unit tests around midnight boundaries                                           |
| R-08 | **Albanian search** — no Postgres Albanian dictionary; users omit ë/ç                                                   | Medium         | `unaccent` + `pg_trgm` with an immutable normalise function and GIN index                                                                             |
| R-09 | **Upload size limits** — Vercel request body ≈ 4.5 MB, Server Actions default 1 MB                                      | Medium         | Browser resize/re-encode to WebP (~≤ 500 KB each), ≤ 4 images, raise action body limit modestly; fallback: server-issued signed upload URLs (ADR-005) |
| R-10 | **Supabase free-tier limits** (pausing, 2 projects, backups, default SMTP very rate-limited)                            | Medium         | Staging + prod on free during development; Pro (or keep-alive + dumps) at launch; custom SMTP if email features grow                                  |
| R-11 | **CSP vs static rendering** — nonces require dynamic rendering                                                          | Low            | Strict non-script directives now; nonces for `/admin` evaluated in M8                                                                                 |
| R-12 | **Docker on Windows** required for local Supabase                                                                       | Medium         | Docker Desktop with WSL2 backend; fallback: develop against the staging project (no local pgTAP)                                                      |
| R-13 | **Dependency version drift** (e.g. Leaflet 2.x vs React Leaflet support, Next.js major changes like middleware → proxy) | Medium         | Pin exact versions in M2 after checking compatibility; upgrade deliberately with tests                                                                |
| R-14 | **Stale data erodes trust** — offers change without notice                                                              | High (product) | Visible verification dates, reports, stale-verification queue on dashboard, expiry handling                                                           |
| R-15 | **Cold start content** — empty map at launch                                                                            | High (product) | Admin data entry of an initial set of businesses before launch (M9); business outreach                                                                |
| R-16 | **Vercel Hobby plan is for non-commercial use**                                                                         | Low now        | Fine for the student/portfolio phase; move to Pro if monetised                                                                                        |
| R-17 | **Legal/privacy** — personal data of submitters, image rights                                                           | Medium         | Consent checkboxes, privacy policy in Albanian, retention purge, data-minimisation; legal review before launch                                        |
| R-18 | **Windows Smart App Control blocks unsigned native binaries** (rolldown, rollup native) on the owner's PC               | Medium         | Vite 7 + `@rollup/wasm-node` override for Vitest (ADR-015); never disable the OS control; re-test native builds on dependency upgrades                |

---

## 14. External services and manual setup

Things **you** must create/configure (I cannot create accounts or enter credentials for you).

| #   | Service                                          | Needed by                                     | What to do                                                                                                                                                    | Cost                         |
| --- | ------------------------------------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| 1   | **GitHub** account + repository                  | M2                                            | Create an (initially private) repo `student-deals-map`; enable secret scanning + push protection, Dependabot alerts; branch protection on `main` (require CI) | Free                         |
| 2   | **Vercel** account                               | M2                                            | Sign in with GitHub, import the repo, add env vars for Preview and Production                                                                                 | Free (Hobby)                 |
| 3   | **Supabase** account — **staging** project       | M2/M4                                         | Region: EU (Frankfurt `eu-central-1`, closest to Kosovo); save URL + publishable key + secret key into Vercel (Preview) and local `.env.local`                | Free                         |
| 4   | **Supabase** — **production** project            | M8/M9                                         | Same region; separate keys; consider Pro plan for backups/no pausing                                                                                          | Free → $25/mo Pro (optional) |
| 5   | **Supabase Auth settings** (both projects)       | M7                                            | Disable sign-ups, enable TOTP MFA, set Site URL + redirect URLs, minimum password length, create the first admin user and insert its row into `admins`        | —                            |
| 6   | **Map tile provider** (D-02)                     | M3/M5                                         | Create account, create a key restricted to `localhost`, the Vercel preview domain and the production domain                                                   | Free tier                    |
| 7   | **Cloudflare** account → Turnstile widget (D-03) | M6                                            | Create a widget for your domains; save site key + secret key                                                                                                  | Free                         |
| 8   | **Docker Desktop** (WSL2) on your PC             | M2/M4                                         | Install for local Supabase (CLI runs via `npx supabase`)                                                                                                      | Free (personal)              |
| 9   | **Domain name** (D-11)                           | M9                                            | Buy and point to Vercel                                                                                                                                       | ~€10–15/yr                   |
| 10  | Optional: **SMTP provider** (e.g. Resend)        | Only if admin emails/notifications are needed | Configure in Supabase Auth SMTP                                                                                                                               | Free tier                    |
| 11  | Optional: **Google Search Console**              | M9                                            | Verify domain, submit sitemap                                                                                                                                 | Free                         |
| 12  | Optional: **uptime monitor**                     | M9                                            | e.g. a free uptime checker on `/`                                                                                                                             | Free                         |

---

## 15. Decisions requiring owner approval

**Status: all recommended defaults approved by the owner on 2026-11-28.**
Resolutions where the recommendation left a choice open:

- D-02 → **MapTiler** (light style, domain-restricted key).
- D-11 → free tiers until Milestone 8; domain and Supabase Pro still to be decided before launch.
- D-13 → working name **"Student Deals Map"** stays until the owner chooses otherwise; font **Geist**.

Details and alternatives in [`docs/decisions.md`](docs/decisions.md).

| ID       | Decision                 | Recommendation                                                                                                                                                            |
| -------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **D-01** | Project location         | **Move the project out of OneDrive** to e.g. `C:\dev\student-deals-map` before Milestone 2                                                                                |
| **D-02** | Map tile provider        | **MapTiler** light/minimal style, domain-restricted key; plain OSM tiles allowed only for local dev. Check free-tier "non-commercial" terms if the project ever monetises |
| **D-03** | Anti-spam                | **Cloudflare Turnstile** (privacy-friendly, free) + honeypot + IP-hash rate limiting                                                                                      |
| **D-04** | Public write path        | **Server Actions with server-only secret key; `anon` has zero write access** (vs. anon INSERT policies, which bots could call directly and bypass Turnstile)              |
| **D-05** | Environments             | **Local Supabase (Docker) + cloud staging + cloud production**                                                                                                            |
| **D-06** | Admin security           | **Mandatory TOTP MFA** (checked in RLS via `aal2`), sign-ups disabled, invite-only                                                                                        |
| **D-07** | Audit log                | **Add a 7th table `audit_log`** (trigger-based, admin-readable, append-only)                                                                                              |
| **D-08** | Language of URLs & admin | **Albanian ASCII public URLs** (`/bizneset/…`, `/ofertat`); **admin UI also in Albanian**, admin URL paths in English                                                     |
| **D-09** | Verification freshness   | **60 days** for the green "Verifikuar" badge; "expires soon" = 7 days                                                                                                     |
| **D-10** | Analytics                | **None in v1** (stats from DB); optionally Vercel Web Analytics (cookieless) later                                                                                        |
| **D-11** | Hosting tier & domain    | Free tiers through M8; decide **domain name** and **Supabase Pro** before launch                                                                                          |
| **D-12** | Data retention           | Submitter contact data and IP hashes purged **12 months** after review; rejected uploads after 30 days                                                                    |
| **D-13** | Brand & typography       | Product name as displayed to students (keep "Student Deals Map" or an Albanian name?); font **Geist**                                                                     |
| **D-14** | Repository visibility    | **Private during development, public at launch** (no secrets are ever committed either way) — superseded: public since 2026-11-29 (ADR-021)                               |
| **D-15** | Extra dev dependencies   | Approve: `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `@axe-core/playwright`, `server-only`, `supabase` (CLI, dev)                                   |

---

## 16. Milestone 1 checklist

- [x] Inspect working directory (empty; Node 24.16, npm 11.13, git 2.54 available; not a git repo; located in OneDrive)
- [x] Product requirements and user stories (§2)
- [x] Functional requirements (§3)
- [x] Non-functional requirements (§4)
- [x] Technical architecture and data-access paths (§5)
- [x] Database ERD and summary (§6) + column-level spec (`docs/database.md`)
- [x] Security architecture, threat model, RLS matrix (§7)
- [x] Folder structure (§8)
- [x] Design direction (§9)
- [x] Milestones with exit criteria (§10)
- [x] Testing strategy (§11)
- [x] Deployment strategy (§12)
- [x] Risks and mitigations (§13)
- [x] External services list (§14)
- [x] Architecture decision records (`docs/decisions.md`)
- [x] `CLAUDE.md` permanent instructions
- [x] **Owner reviews documents**
- [x] **Owner answers decisions D-01 … D-15** (all defaults approved, 2026-11-28)
- [x] Update ADR statuses from _Proposed_ to _Accepted/Rejected_
- [x] **Owner approves start of Milestone 2** (2026-11-28)

## 17. Milestone 2 checklist

Restarted from scratch on 2026-11-29 on branch `chore/m2-restart` (owner request; Milestone 1 docs
unchanged). The first attempt is preserved in git history (`41ed4eb`).

- [x] (D-01) Project at `C:\dev\student-deals-map` (the OneDrive copy holds only the original docs)
- [x] Next.js 16.4.6 scaffolded with `create-next-app` (App Router, TypeScript, Tailwind 4, ESLint, no `src/`, Cache Components — ADR-016)
- [x] Exact versions pinned (`.npmrc` `save-exact` + `engine-strict`), `engines.node` 24, `.nvmrc`; `.gitattributes` (LF)
- [x] TypeScript 6.0.3 (newest version typescript-eslint supports, `<6.1`); strict extras `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`; `types: ["node"]` explicit (TS 6 default is none)
- [x] ESLint 9.39.5 (eslint-plugin-react does not support ESLint 10) with `no-explicit-any`, `ban-ts-comment`, `consistent-type-imports` as errors; Prettier 3.10
- [x] Vitest 5 on Vite 7.3.8 + `@rollup/wasm-node` override (Smart App Control, ADR-015); Testing Library + jsdom
- [x] Playwright 1.65: desktop Chromium, mobile Chromium (Pixel 7), mobile WebKit (iPhone 15); `sq-AL`, Europe/Belgrade; dev server locally, production build with `CI=1`
- [x] `lib/env.ts` + `lib/env.server.ts` (Zod, values never echoed in errors), `.env.example` (names only)
- [x] Security headers + CSP (`lib/security/headers.ts`), `poweredByHeader: false`
- [x] Albanian placeholder page (`lang="sq"`, strings in `lib/i18n/sq.ts`, Geist with `latin-ext`)
- [x] `supabase init` → `supabase/config.jsonc` (Postgres 17, defaults); auth hardening in M4/M7
- [x] npm scripts incl. `check`, `typecheck`, `db:*`
- [x] GitHub Actions CI (actions v7: lint, typecheck, format, unit, build, e2e) + Dependabot (majors of eslint, vite, `@types/node`, typescript ignored)
- [x] Verified locally 2026-11-29: `npm run check` green (20 unit tests), Playwright 6/6 on production build and on dev server, `npm audit` 0 vulnerabilities
- [x] Old GitHub repo and old Vercel project deleted; new **public** repo `RonBerisha/student-deals-map` created (owner)
- [x] `chore/m2-restart` fast-forwarded into `main` (`c1476d8`) and pushed; first CI run green on GitHub (all steps incl. E2E)
- [x] GitHub settings: secret scanning + push protection, dependency graph, Dependabot alerts + malware alerts + security updates; active ruleset "Protect main" (PR required, 0 approvals, required check "Lint, typecheck, test, build, e2e" with up-to-date branch, no deletions, no force pushes, empty bypass list)
- [x] Vercel project `student-deals-map` imported (Hobby, no env vars). Production https://student-deals-map.vercel.app verified 2026-11-29: 200, `lang="sq"`, title/h1, `og:locale` `sq_AL`, all security headers incl. CSP + HSTS, no `X-Powered-By`, prerendered; unknown path → 404. Deployment URLs are behind Vercel Authentication (302 to login)
- [x] First PR (#1, this checklist update): required CI check green, Vercel preview deployed, ruleset reports it mergeable
- [x] WSL2 + Docker Desktop 29.9.3 installed (owner); `npm run db:start` verified 2026-11-29: Postgres 17.12, Auth health 200, Studio and Mailpit respond. Known Windows issue: the `vector` log shipper restarts (needs the Docker daemon on unauthenticated `tcp://localhost:2375` — deliberately not enabled); only Studio's log views are affected
- [x] Milestone 2 audit 2026-11-29: READY WITH WARNINGS, no critical issues; Milestone 4 preparation items listed in the audit report (auth defaults in `config.jsonc`, staging project + env vars, `types/` folder, `seed.sql`, pgTAP permission tests given the open local REST root)
- [x] **Owner approved Milestone 2** (2026-11-29). Order confirmed: Milestone 3 before Milestone 4

## 18. Milestone 3 checklist

Branch `feat/m3-ui`. All public pages on typed mock data; no Supabase dependency.

- [x] Dependencies (stated reasons): `leaflet` 1.9.4 + `react-leaflet` 5.0.0 + `@types/leaflet` (map, §5.1);
      `lucide-react` (tree-shaken icons); `@testing-library/user-event` + `@axe-core/playwright` (D-15)
- [x] Design tokens in `app/globals.css` (§9): radii 6/10 px, single verified green (`text-verified`,
      emerald-700, 5.5:1), focus ring, `prefers-reduced-motion`
- [x] UI primitives `components/ui/`: Button/ButtonLink/ExternalButtonLink, Badge, Field/Input/Textarea/Select/Checkbox,
      Container/Skeleton/EmptyState/PageHeader, CategoryIcon
- [x] Layout: header with inline nav (desktop) and native `<details>` menu (mobile, works before hydration),
      footer, skip link, demo banner; error boundary; 404 pages (root and public)
- [x] Domain types `types/domain.ts` mirroring `docs/database.md`; demo data `lib/mock/*` (fictional businesses,
      placeholder contacts, dates relative to today); cached facade `lib/data/catalog.ts` (`'use cache'`,
      `cacheLife("hours")`, tags) — the Milestone 4 swap point
- [x] Production gate (ADR-017, **owner to confirm**): production shows "coming soon", demo data only locally and on previews
- [x] Pages: `/`, `/ofertat` (search + category via URL, empty state, skeleton), `/harta` (map + list,
      mobile toggle, preview card), `/kategorite/[slug]`, `/bizneset/[slug]` (offers, contact, hours,
      directions, mini-map), `/shto-oferte` (process + form preview), `/rreth-nesh`, `/privatesia`, `/kushtet` (drafts)
- [x] Offer display (FR-7/8/9): discount badge, conditions, student-ID note, schedule, expiry / "expires soon"
      (≤ 7 d), green "Verifikuar" only ≤ 60 d, expired and not-yet-started offers excluded
- [x] Map (FR-1): client-only Leaflet via `next/dynamic` `ssr:false`; OSM tiles in development, configured
      provider elsewhere, clear fallback without one; CSP `img-src` gets only the configured tile origin
- [x] Albanian dictionary extended (`lib/i18n/sq.ts`); deterministic Albanian formatting (ADR-018)
- [x] Tests: 74 unit/component (Vitest, jsdom), 66 E2E incl. 33 axe WCAG 2.2 A/AA scans
      (desktop Chromium, Pixel 7, iPhone 15) — all green on dev server and production build
- [x] Fixes found while testing: hydration mismatch from browser ICU data (ADR-018), WebKit + CSP
      `upgrade-insecure-requests` broke all assets on the production build (ADR-019), soft-404 risk on
      dynamic routes (ADR-020), map markers below the 24 px target size
- [x] MapTiler key (owner), restricted by origin; `NEXT_PUBLIC_MAP_TILE_URL` (256 px XYZ template with `{key}`) and
      `NEXT_PUBLIC_MAP_API_KEY` set for Vercel **Preview**; preview map verified (16/16 tiles, CSP `img-src` only `api.maptiler.com`)
- [x] PR #3 merged (`444f76f`); its **production deploy failed** (gate-only build path, fixed in Stage 1 below);
      production kept serving the Milestone 2 build

Gap closure after the Phase 1 review (branch `fix/m3-gaps`, owner-approved plan, one commit per stage):

- [x] Stage 1 — production build fixed: `generateMetadata()` respects the gate; CI builds with `VERCEL_ENV=production`
      and `scripts/check-production-gate.mjs` fails on demo data in prerendered output (verified both ways)
- [x] Stage 2 — responsive sweep: every page at 360/768/1024/1440 px without overflow (36 cases, negative control);
      no layout changes needed
- [x] Stage 3 — accessibility: Enter/Space selects map markers (was broken), reduced motion disables map animation,
      44 px zoom buttons, CI renders the real map via a placeholder tile server (ADR-022); keyboard tab order checked
- [x] Stage 4 — `ImagePlaceholder` (16:9 / 4:3), 16:9 cover on business pages (§9)
- [x] Stage 5 — app icon (`app/icon.svg`, `app/apple-icon.tsx`) replaces the Next.js favicon
- [x] Stage 6 — ADR-017 accepted, ADR-021 (public repo), ADR-022; doc drift fixed (§8, §11, §12.2, D-14)
- [ ] **Owner:** review on phone and desktop, incl. Albanian copy (exit criterion)
- [x] Vercel Function Region `fra1` — done in Milestone 4 via `vercel.json`
- [ ] Owner approval of Milestone 3

Deferred by plan (not Milestone 3): real search/filters/nearby and marker clustering (M5); report and
submission flows, gallery, Open Graph image, JSON-LD, sitemap/robots (M6); manual screen-reader pass (M8).

## 19. Milestone 4 checklist

Branch `feat/m4-database`: PR #5 (stages 1–9) and PR #6 (advisor fixes, `vercel.json`, env check) merged; PR #7 docs.
Owner-approved recommended scope.

- [x] Stage 1 — local auth hardening (`supabase/config.jsonc`): sign-up off, password ≥ 12 with lower/upper
      letters and digits, secure password change, TOTP MFA on, local log collection off (verified on the running stack)
- [x] Stage 2 — extensions (`unaccent`, `pg_trgm`), enums, `set_updated_at`, `normalize_search` (immutable wrapper),
      `today_local`; `categories`, `businesses`, `deals` with constraints, generated search columns, trigram indexes
- [x] Stage 3 — `admins` + `is_admin()` (active + aal2), `submissions`, `reports`, append-only `audit_log` (no PII)
- [x] Stage 4 — access control: Supabase default privileges revoked (incl. TRUNCATE), explicit grants, column grants,
      RLS policies; pgTAP matrix for anon / non-admin / admin aal1 / inactive admin / admin aal2
- [x] Stage 5 — `search_deals()` (INVOKER, public-only, wildcard-safe, capped)
- [x] Stage 6 — storage buckets `business-images` (public) and `submission-uploads` (private) with policies
- [x] Stage 7 — demo seed generated from `lib/mock/data.ts` (`npm run db:seed:generate`); `types/database.ts`
- [x] Stage 8 — pages read from Supabase (`lib/supabase/public.ts`, `lib/db/*`, Zod-parsed rows); production gate kept
- [x] Stage 9 — CI runs local Supabase: pgTAP, type/seed drift checks, build + E2E against the database
- [x] Verified locally 2026-11-29: pgTAP 148/148; `npm run check` (83 unit tests, build prerendered from the database);
      Playwright 108/108 on dev server and production build; production-gate build clean; database outage shows the
      Albanian error page with code-only logs; REST/storage probes as anon refused
- [x] **Owner:** Supabase **staging** project `student-deals-staging` in Frankfurt (`eu-central-1`). It replaces a
      first staging project (Ireland, SQL pasted into the SQL Editor) that the owner deleted on 2026-11-30.
- [x] Staging loaded only through the CLI: `supabase db push --include-seed` (all 9 migrations + seed, history in sync),
      run by the owner with the password typed at a hidden prompt
- [x] Staging verified 2026-11-30: as anon, 12 businesses / 9 categories / 13 public deals via `search_deals`; writes,
      `submissions`, `audit_log`, `select *` and `rpc/is_admin` refused; production build against staging prerenders
      all pages; Security Advisor 0/0/0; Performance Advisor 0 errors, 0 warnings (info: unused indexes only)
- [x] Hosted staging Auth matches `config.jsonc`: sign-up off, password ≥ 12 with lower/upper letters and digits,
      secure password change on, TOTP enabled (leaked-password protection needs the Pro plan)
- [x] **Owner:** Vercel **Preview** variables `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` set to
      the new project (publishable key only). `NEXT_PUBLIC_SUPABASE_URL` must be the origin only; `lib/env.ts` now
      rejects a path (a pasted `/rest/v1` URL had failed the preview with PGRST125)
- [x] Preview verified against staging 2026-11-30 (commit `b833af1`): home, offers (13), search `q=printim` (1),
      category filter, map with markers, business page, unknown business → 404 (a cached repeat request; see the audit
      finding on the first request); functions run in `fra1`
- [x] Vercel Function Region `fra1`, pinned in `vercel.json` (`regions`) instead of the dashboard setting
- [x] Completion audit 2026-11-30 at `5f67dcc`: `db:reset` + pgTAP 149/149; type/seed drift none; `npm run check`
      (85 unit tests); production-gate build clean (78 files); build; Playwright 102 passed / 78 skipped locally
      (72 desktop-only responsive by design, 6 map tests without tile URL — 32/32 discovery with the CI placeholder);
      `npm audit --omit=dev` 0 vulnerabilities; CI green on PR #6; ADR-023/024 added
- [x] **Audit finding A1 (resolved 2026-11-30):** the first request for an unknown business/category slug answers
      200 + `noindex` (soft 404) — documented Cache Components behaviour. Owner accepted the soft 404 (ADR-020
      amended); E2E now checks a fresh slug for not-found + `noindex`, unmatched routes still for a real 404
- [x] **Audit finding A2 → Milestone 9 (owner, 2026-11-30):** §6.3 step 10 plans production-safe categories
      separate from demo data, but `supabase/seed.sql` mixes both. Before production data: split the seed or add a
      categories migration (production is pushed without `--include-seed`, ADR-017/024)
- [x] **Owner approved Milestone 4** (2026-11-30)

## 20. Milestone 5 checklist

Branch `feat/m5-discovery`. Owner approved the 7-stage plan on 2026-12-05 with nearby sorting in the browser
(ADR-025) and `leaflet.markercluster` (ADR-026).

- [x] Stage 1 — typo-tolerant `search_deals` (migration `20261205233246`): pg_trgm word similarity ≥ 0.5 for terms of
      4+ characters, accent-insensitive substrings as before; best matches first, then most recently verified; pgTAP
- [x] Stage 2 — search as you type on `/ofertat` and `/harta` (300 ms, `router.replace`, URL `?q=`), plain GET form
      without JavaScript, chips keep the query; discovery params `afer` and `faqe`
- [x] Stage 3 — "Afër meje" (FR-5): position only on a click, kept in memory in the tab, never sent or stored; URL holds
      only `afer=1`; a shared link fetches silently only if permission was already granted; distance sort and labels
      ("350 m larg", "1,2 km nga qendra"); denied/unavailable → Albanian message + Prishtinë-centre fallback (ADR-025)
- [x] Stage 4 — map: clustering with keyboard-reachable, labelled bubbles (ADR-026); fit to results (nearby: visitor +
      five closest); "you are here" dot; list ↔ map sync (reveal inside clusters, scroll/highlight list item); preview
      as a bottom sheet on phones and a corner card on desktop with "Shiko biznesin" and directions; Escape closes
- [x] Stage 5 — "Shfaq më shumë" (`?faqe=`, up to 10 × 100); nearby list and map load every match (cap 1 000)
- [x] Stage 6 — tests: unit (distance, rounding, location store, params, paging) and component (search box, nearby
      toggle/status/grid, distance label); E2E on desktop, Android and iPhone: search → category → nearby (allowed and
      denied) → map preview → business page, shared nearby link, cluster reveal; axe on nearby pages and open preview
- [x] Lighthouse mobile 2026-12-06 (local production build, OSM tiles, simulated throttling):
      home perf 89 · a11y 100 · BP 100 · SEO 100 (LCP 1.0 s, TBT 440 ms, CLS 0);
      map 88 · 100 · 96 · 100 (LCP 3.2 s from map tiles, TBT 270 ms, CLS 0);
      business 97 · 100 · 100 · 100 (LCP 0.8 s, TBT 180 ms, CLS 0). NFR targets (LCP ≤ 2.5 s, CLS ≤ 0.1 on home and
      business) met; home TBT and the map's LCP go to the Milestone 8 performance budget
- [x] **Owner decision 2026-12-06 (ADR-027):** the mobile preview sheet may partly cover other markers (axe
      `target-size`); WCAG 2.5.8 "equivalent" exception accepted; only that scan ignores marker target size
- [x] Completion audit 2026-12-06: `db:reset` + pgTAP 156/156; type/seed drift none; `npm run check` (126 unit tests);
      production-gate build clean (78 files, no demo data); Playwright 132 passed / 72 skipped (desktop-only responsive
      by design) against the production build with the CI placeholder tiles; `npm audit --omit=dev` 0 vulnerabilities
      (one low dev-only advisory in typescript-eslint's `minimatch`, left to Dependabot)
- [ ] **Owner:** apply migration `20261205233246` to staging (`supabase db push`, password at a hidden prompt)
- [ ] Preview verified against staging (typo search, nearby, clusters, paging), PR with green CI
- [ ] **Owner approved Milestone 5**

Known limitations: without JavaScript nearby mode shows the normal order; after Enter on a cluster bubble the
keyboard focus returns to the page (the bubble is replaced by its markers); the category page still shows at most
100 offers (link to `/ofertat?kategoria=` for more is a Milestone 8 candidate).
