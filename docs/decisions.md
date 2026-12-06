# Architecture Decision Records

Format: context → decision → consequences. Status: **Proposed** (awaiting owner),
**Accepted**, **Rejected**, **Superseded by ADR-xxx**. Never delete an ADR; supersede it.
Decision IDs (D-xx) refer to `PROJECT_PLAN.md` §15.

| ADR | Title                                                                     | Status                                                      |
| --- | ------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 001 | Next.js App Router, Server Components and Server Actions                  | Accepted (owner-specified stack)                            |
| 002 | Supabase as the only backend; no ORM                                      | Accepted (owner-specified stack)                            |
| 003 | Leaflet with a keyed OSM-based raster tile provider                       | Accepted 2026-11-28 (D-02)                                  |
| 004 | Public writes go through Server Actions; `anon` has no write access       | Accepted 2026-11-28 (D-04)                                  |
| 005 | Image upload pipeline                                                     | Accepted 2026-11-28                                         |
| 006 | Invite-only admins with mandatory TOTP MFA enforced in RLS                | Accepted 2026-11-28 (D-06)                                  |
| 007 | Plain lat/lng columns; PostGIS deferred                                   | Accepted 2026-11-28; `nearby_deals()` superseded by ADR-025 |
| 008 | Expiry derived from dates in Europe/Belgrade, not stored as status        | Accepted 2026-11-28                                         |
| 009 | Search with `unaccent` + `pg_trgm`                                        | Accepted 2026-11-28                                         |
| 010 | Submissions as versioned JSONB payload + atomic approval function         | Accepted 2026-11-28                                         |
| 011 | Anti-abuse: Turnstile, honeypot, IP-hash rate limiting on existing tables | Accepted 2026-11-28 (D-03)                                  |
| 012 | Single-locale Albanian string dictionary, no i18n framework               | Accepted 2026-11-28 (D-08)                                  |
| 013 | Trigger-based audit log                                                   | Accepted 2026-11-28 (D-07)                                  |
| 014 | Three environments: local (Docker), staging, production                   | Accepted 2026-11-28 (D-05)                                  |
| 015 | Vitest on Vite 7 with rollup WASM build                                   | Accepted 2026-11-28 (M2, technical)                         |
| 016 | Next.js Cache Components enabled                                          | Accepted 2026-11-28 (M2, framework default)                 |
| 017 | Demo data only locally and on previews; production stays "coming soon"    | Accepted 2026-11-29 (owner, M3)                             |
| 018 | Albanian formatting without runtime `sq` locale data                      | Accepted 2026-11-29 (M3, technical)                         |
| 019 | No `upgrade-insecure-requests` in the CSP                                 | Accepted 2026-11-29 (M3, technical)                         |
| 020 | Dynamic public routes may block (`instant = false`) for real 404s         | Amended 2026-11-30 (owner: soft 404 accepted)               |
| 021 | Public GitHub repository during development (deviates from D-14)          | Accepted 2026-11-29 (owner)                                 |
| 022 | E2E map coverage with a placeholder tile server                           | Accepted 2026-11-29 (M3, technical)                         |
| 023 | RLS helper functions live in a non-exposed `private` schema               | Accepted 2026-11-29 (M4, Security Advisor)                  |
| 024 | Staging in Frankfurt, loaded only via CLI; functions pinned to `fra1`     | Accepted 2026-11-30 (owner, M4)                             |
| 025 | Nearby sorting in the browser; location never leaves the device           | Accepted 2026-12-05 (owner, M5)                             |
| 026 | Marker clustering with `leaflet.markercluster` 1.5.3                      | Accepted 2026-12-05 (owner, M5)                             |
| 027 | Mobile map preview sheet may cover markers (WCAG 2.5.8 equivalent)        | Accepted 2026-12-06 (owner, M5)                             |

---

## ADR-001 — Next.js App Router, Server Components and Server Actions

**Context.** Owner-specified stack. Public pages must be fast on mobile and indexable; admin
needs secure mutations.
**Decision.** App Router; Server Components by default; client components only for
interactivity (map, filters, forms); Server Actions for mutations; Route Handlers only where an
HTTP endpoint is genuinely needed (auth callback, sitemap).
**Consequences.** Minimal client JS on content pages; secrets stay server-side; must respect
the server/client boundary carefully (enforced with `server-only`).

## ADR-002 — Supabase as the only backend; no ORM

**Context.** Owner-specified. Supabase provides Postgres, Auth, Storage and RLS.
**Decision.** Use `@supabase/supabase-js` + `@supabase/ssr` with generated TypeScript types;
complex/atomic logic lives in SQL functions; no ORM layer.
**Consequences.** One source of truth for access control (RLS). Fewer dependencies. SQL skills
required for migrations and pgTAP tests.

## ADR-003 — Leaflet with a keyed OSM-based raster tile provider

**Context.** Leaflet is owner-specified. The public `tile.openstreetmap.org` server has a usage
policy unsuitable for production apps. Design calls for a light, low-saturation basemap.
**Decision.** Use a hosted OSM-based provider (recommended: MapTiler or Stadia Maps) with a
light style and a key restricted to our domains. Tile URL and key come from env vars so the
provider can change without code changes. OSM attribution always visible.
**Alternatives.** Self-hosted tiles (too much ops); Mapbox GL (not Leaflet, heavier);
raw OSM tiles (policy risk).
**Consequences.** A free-tier account is required; free tiers are generally non-commercial, so
revisit if monetised.
**Resolution (2026-11-28).** Owner approved the default: **MapTiler**, light style, domain-restricted key.

## ADR-004 — Public writes go through Server Actions; `anon` has no write access

**Context.** Businesses and students submit data without accounts. If `anon` had INSERT
policies, anyone could call the Supabase REST API directly with the public key and bypass
server-side Turnstile and rate limiting.
**Decision.** Revoke all write privileges from `anon` (and from non-admin `authenticated`).
Public submissions/reports are inserted by Server Actions using the **secret key**, from a single
`server-only` module, **after** Zod validation, honeypot, Turnstile verification and rate limiting.
**Alternatives.** Anon INSERT with strict RLS `WITH CHECK` (bypassable for spam);
Edge Function proxy (more moving parts for no gain here).
**Consequences.** The secret key bypasses RLS, so its usage must stay narrow, audited and tested;
insert functions accept only whitelisted, validated fields.

## ADR-005 — Image upload pipeline

**Context.** Vercel limits request bodies (~4.5 MB) and Server Actions default to 1 MB. Phone
photos are often 3–10 MB and contain EXIF/GPS metadata.
**Decision.** In the browser: resize (max 1600 px long edge) and re-encode to WebP via canvas
(removes EXIF), ≤ 4 images. Send with the submission Server Action (body limit raised
modestly, e.g. 4 MB). Server: verify count, size, MIME **and magic bytes**, store with random
names in the private `submission-uploads` bucket. On approval, the server copies chosen images
to the public `business-images` bucket.
**Fallback.** If limits prove tight, switch to server-issued signed upload URLs after Turnstile.
**Consequences.** No image-processing dependency; uploads never public before moderation.

## ADR-006 — Invite-only admins with mandatory TOTP MFA enforced in RLS

**Context.** Admin accounts can publish anything; they are the highest-value target.
**Decision.** Disable public sign-up. Admins are created by the owner and listed in `admins`.
`is_admin()` requires an active admin row **and** `aal2` in the JWT, so a stolen password alone
grants nothing. App layer re-checks in `requireAdmin()`.
**Consequences.** First-login flow must enrol TOTP. Recovery requires the owner (documented runbook).

## ADR-007 — Plain lat/lng columns; PostGIS deferred

**Context.** Expected data: hundreds of businesses in one city.
**Decision.** `double precision` latitude/longitude with CHECKs; `nearby_deals()` uses a bounding
box prefilter on an index plus haversine distance.
**Alternatives.** PostGIS `geography` + GIST — better at scale, more complexity.
**Consequences.** Simple and fast enough; migration to PostGIS later is additive (generated column).
**Update 2026-12-05.** The `nearby_deals()` part is superseded by ADR-025: distances are computed
in the browser, so no SQL nearby function exists. The column choice stands.

## ADR-008 — Expiry derived from dates in Europe/Belgrade

**Context.** A stored `expired` status goes stale without a job; UTC evaluation shifts expiry by
one to two hours around midnight in Kosovo.
**Decision.** `starts_at`/`expires_at` are `date` (inclusive). Public visibility compares against
`public.today_local()` = today in `Europe/Belgrade`. "Hide expired" in admin is an explicit status change.
**Consequences.** Always correct at query time; cached pages use time-based revalidation to bound staleness.

## ADR-009 — Search with `unaccent` + `pg_trgm`

**Context.** Postgres ships no Albanian text-search dictionary; users often type without ë/ç.
**Decision.** Generated `*_search` columns via an immutable `normalize_search()` wrapper, with
GIN trigram indexes; search via SQL function ranking by similarity.
**Consequences.** Good fuzzy matching at our scale; no external search service.

## ADR-010 — Submissions as versioned JSONB payload + atomic approval

**Context.** A submission contains a business plus several offers and images; admins edit
before approving; the shape may evolve.
**Decision.** Store the Zod-validated payload in `submissions.payload` with `payload_version`,
plus denormalised listing columns. `approve_submission()` creates/updates the business and
offers and marks the submission approved in one transaction.
**Consequences.** Flexible intake, normalised published data, no half-approved states.

## ADR-011 — Anti-abuse controls

**Context.** Anonymous forms attract bots.
**Decision.** Cloudflare Turnstile (verified server-side), a hidden honeypot field, and rate
limits computed by counting recent rows with the same `*_ip_hash` in `submissions`/`reports`
(indexed). IPs hashed with HMAC-SHA256 and a server secret; raw IPs never stored.
**Alternatives.** Upstash/Redis rate limiter (extra service); Vercel WAF rules (plan-dependent).
**Consequences.** No extra infrastructure; limits are approximate but sufficient for our volume.

## ADR-012 — Single-locale Albanian dictionary

**Context.** v1 is Albanian-only; adding an i18n framework now adds routing and bundle cost.
**Decision.** All UI strings in `lib/i18n/sq.ts` (typed object), formatting helpers in
`lib/i18n/format.ts`. Components never inline user-facing copy.
**Consequences.** Adding English later means adding a second dictionary and a locale switch —
straightforward because copy is already centralised.

## ADR-013 — Trigger-based audit log

**Context.** Multiple admins may edit content; accountability and debugging need history.
**Decision.** `audit_log` table written by AFTER triggers on content tables, recording admin id,
action and changed columns (PII excluded). Append-only, admin-readable.
**Consequences.** One extra table (beyond the six planned); small write overhead.

## ADR-014 — Three environments

**Context.** RLS and migrations must be tested before production; Vercel previews need a
reachable database.
**Decision.** Local Supabase via CLI + Docker (development, pgTAP), a cloud **staging** project
for Vercel previews, and a cloud **production** project. Same migrations applied in order.
**Consequences.** Requires Docker Desktop locally; two cloud projects fit the free tier.

## ADR-015 — Vitest on Vite 7 with the rollup WASM build

**Context.** Vitest 5 defaults to Vite 8, whose bundler (rolldown) ships an unsigned native
binary. Windows Smart App Control on the owner's PC blocks it ("An Application Control policy has
blocked this file"); rollup's native binary (used by Vite 7) is blocked too. Next.js, Tailwind,
lightningcss, sharp and esbuild binaries load fine. Disabling Smart App Control is not acceptable
(it weakens OS security and cannot be re-enabled without reinstalling Windows).
**Decision.** Pin `vite@7` as a dev dependency (Vitest 5 supports `^7`) and replace `rollup` with
its official platform-independent WASM build via `"overrides": { "rollup": "npm:@rollup/wasm-node@…" }`.
JSX in tests is compiled by esbuild (`jsx: "automatic"`), so `@vitejs/plugin-react` is not needed.
**Consequences.** Slightly slower test bundling (negligible at our size); identical behaviour on
Linux CI. Revisit when Vite 7 leaves support or the binaries become signed — upgrading Vite or
removing the override must be re-tested on the owner's PC.

## ADR-016 — Next.js Cache Components enabled

**Context.** `create-next-app` 16.4 enables `cacheComponents` and `partialPrefetching` by default.
With it, caching is opt-in per function/component (`'use cache'`, `cacheLife`, `cacheTag`) rather
than route-level ISR settings.
**Decision.** Keep the framework defaults. Public data access in `lib/db` will use `'use cache'`
with tags per entity (e.g. `business:{slug}`, `deals`), invalidated by admin mutations.
**Consequences.** PROJECT_PLAN §5.4 updated. Code that reads request data (cookies, headers) must
sit inside Suspense boundaries; the bundled docs in `node_modules/next/dist/docs/` are the
reference for exact APIs.

## ADR-017 — Demo data only locally and on previews; production stays "coming soon"

**Context.** Milestone 3 builds every public page on typed mock data. CLAUDE.md rule 8 forbids mock
data in production, but merging to `main` deploys to Vercel production.
**Decision.** `isDemoDataAllowed()` (`lib/env.ts`) is false when `VERCEL_ENV === "production"`.
There the public layout renders only the "coming soon" page and the data facade
(`lib/data/catalog.ts`) returns an empty catalog, so no demo business reaches production HTML,
metadata or RSC payloads. Locally and on PR previews a banner labels all content as examples.
Demo businesses are fictional, with placeholder contacts (`example.com`, `+383 38 000 0xx`).
**Consequences.** Production shows the placeholder until real data exists (Milestone 4+ data,
public launch in Milestone 9). The gate is removed when the facade switches to Supabase.
**Status.** Accepted by the owner 2026-11-29 (merged PR #3 and approved the gap plan keeping the
gate). The first production deploy failed on a gate-only code path (`generateMetadata()` reading
`params` while the page was static); since then CI also builds with `VERCEL_ENV=production` and
`scripts/check-production-gate.mjs` fails the build if any prerendered HTML/RSC file contains demo data.

## ADR-018 — Albanian formatting without runtime `sq` locale data

**Context.** Browsers ship different ICU data; the in-app Chromium formatted `0,03 €` as `€0.03`,
so server-rendered text differed from the client render and React hydration failed.
**Decision.** `lib/i18n/format.ts` formats dates (month names from the dictionary), numbers and
euros deterministically, matching Intl's `sq` output where it exists. Calendar days are computed
in Europe/Belgrade with a locale-neutral `Intl` call (`en-CA` + `timeZone`).
**Consequences.** Identical output on server and every browser; no `Intl` with `"sq"` in
components. Unit tests pin the exact strings.

## ADR-019 — No `upgrade-insecure-requests` in the CSP

**Context.** WebKit applies `upgrade-insecure-requests` even on `http://localhost`, rewriting
every asset of a local production build to `https://localhost` — all CSS and JS failed in the
mobile-webkit E2E project (it went unnoticed in Milestone 2 because the smoke test only checked text).
**Decision.** Drop the directive. All CSP sources are `'self'` or explicit `https://` origins
(validated), HSTS forces HTTPS in production, and browsers block or upgrade mixed content anyway.
**Consequences.** E2E runs against the real production build on all three browser projects;
no loss of protection in production. Revisit with the Milestone 8 CSP hardening.

## ADR-020 — Dynamic public routes may block (`instant = false`) for real 404s

**Context.** With Partial Prefetching, Next.js warns in development when a page reads `params`
outside `<Suspense>`. Streaming the business/category page behind a shell would send HTTP 200
before `notFound()` runs for unknown slugs (a "soft 404").
**Decision.** `/bizneset/[slug]` and `/kategorite/[slug]` set `export const instant = false`.
Known slugs are prerendered via `generateStaticParams` (fast regardless); unknown slugs return a
real 404 status (covered by E2E).
**Consequences.** Navigations to these pages wait for the prerendered page instead of showing an
instant skeleton; acceptable because the pages are static and small.
**Update 2026-11-30 (M4 audit).** The 404 guarantee does not hold. The bundled docs
(`loading.md`, "Status codes") state that with Cache Components a request-time `notFound()` runs
after the shell is sent, even with `instant = false`, so the **first** request for an unknown slug
answers 200 with `<meta name="robots" content="noindex">` and the not-found UI; later requests
for the same slug get 404 from the cache. The E2E test passed only through CI retries.
**Owner decision 2026-11-30.** The documented soft 404 is accepted: unknown business/category slugs
may answer 200 on the first request as long as they render the not-found page with `noindex`.
A Proxy-side slug check was rejected (a database lookup in front of every page request).
`instant = false` stays (navigation may block). E2E checks a fresh slug for not-found + `noindex`
(status 200 or 404); unmatched routes must still return a real 404. Revisit if analytics or a
crawler report ever needs real 404 statuses.

## ADR-021 — Public GitHub repository during development (deviates from D-14)

**Context.** D-14 planned a private repository until launch. On a free personal account, a private
repository gets neither secret scanning nor push protection, and branch rulesets are not enforced.
**Decision.** The owner made `RonBerisha/student-deals-map` public on 2026-11-29. Secret scanning,
push protection, Dependabot (alerts, malware alerts, security updates) and the enforced ruleset
"Protect main" (PR + green CI required, no deletions or force pushes) are on.
**Consequences.** Code and planning documents are readable by anyone; security does not rely on
obscurity. Rules that follow: `.env.example` holds names only, real values live in `.env.local`
and Vercel; commit authors use the GitHub noreply address (history was rewritten once, before
the repository was recreated, to remove a personal email).

## ADR-022 — E2E map coverage with a placeholder tile server

**Context.** CI has no map provider key (and must never get a real one), so the map showed only its
fallback in CI and keyboard/marker behaviour was untested there.
**Decision.** CI sets `NEXT_PUBLIC_MAP_TILE_URL=https://tiles.e2e.invalid/{z}/{x}/{y}.png`. The map
and its markers render; a shared Playwright fixture (`tests/e2e/fixtures.ts`) answers those tile
requests with a transparent PNG so `networkidle` never stalls on an unresolvable host.
**Consequences.** Keyboard selection, zoom-button size and axe scans cover the real map in CI.
All E2E specs import `test`/`expect` from `./fixtures`.

## ADR-023 — RLS helper functions live in a non-exposed `private` schema

**Context.** The staging Security Advisor flagged `public.is_admin()`: a `SECURITY DEFINER`
function in an API-exposed schema is callable as `/rest/v1/rpc/is_admin` by anyone.
**Decision.** Helpers that only RLS policies need live in schema `private` (not exposed by the Data
API). `anon`/`authenticated` get `USAGE` on the schema and `EXECUTE` on the function, because
policies run with the caller's privileges. Policies call `(select private.is_admin())`.
**Consequences.** `rpc/is_admin` returns 404; the Security Advisor is clean. New security helpers
follow the same pattern; functions meant for the API (e.g. `search_deals`) stay in `public`.

## ADR-024 — Staging in Frankfurt, loaded only via CLI; functions pinned to `fra1`

**Context.** The first staging project was created in Ireland and filled by pasting SQL into the
SQL Editor, so it had no migration history. The Vercel dashboard setting for the function region
could not be found, leaving functions in the default `iad1` (US East), far from the database.
**Decision.** The owner deleted that project and created `student-deals-staging` in
`eu-central-1` (Frankfurt). It is loaded only with `supabase db push --include-seed` against the
session pooler, with the database password typed at a hidden prompt (never stored). Functions are
pinned to `fra1` in `vercel.json` (`regions`), which applies to every deployment.
**Consequences.** Staging matches local migration history exactly and is next to the functions.
Production (M9) follows the same path, without `--include-seed` (ADR-017). `vercel.json` must be
kept in sync if the database ever moves region.

## ADR-025 — Nearby sorting in the browser; location never leaves the device

**Context.** FR-5 ("Afër meje") planned a SQL `nearby_deals()` that receives rounded coordinates
(ADR-007, PROJECT_PLAN §6.2). Sending a position to the server, even rounded, is personal data
under Kosovo's Law No. 06/L-082, and per-position queries cannot be cached. The catalogue is one
city: hundreds of offers, a few hundred kilobytes at most.
**Decision.** Owner decision 2026-12-05 (M5 plan): the browser asks for the position only on a
user action ("Afër meje" or "Përdor vendndodhjen time"), keeps it in memory for the tab
(`lib/geo/location.ts`, never in storage, a URL or a request) and sorts the already-loaded public
offers by haversine distance. The URL holds only `afer=1`. Opening such a link never prompts: the
position is fetched silently only if the visitor already granted permission. In nearby mode the
list loads every match (pages of 100, capped at 1 000); the map always does, so no business drops
off the map. Denied or unavailable location sorts from the Prishtinë centre with an Albanian
message (FR-5 fallback).
**Alternatives.** `nearby_deals(lat, lng)` RPC with rounded coordinates (server sees an
approximate position; uncacheable). PostGIS (ADR-007, not needed at this size).
**Consequences.** No location reaches the server or logs, and nearby pages stay cached. The cap
must be revisited if the catalogue approaches 1 000 offers (then: bounding-box RPC without storing
the position). Without JavaScript nearby mode shows the normal order.

## ADR-026 — Marker clustering with `leaflet.markercluster` 1.5.3

**Context.** FR-1 needs readable maps when many businesses sit in the centre; overlapping markers
are hard to tap and to reach by keyboard.
**Decision.** Owner decision 2026-12-05 (M5 plan): `leaflet.markercluster` (MIT, ~40 KB minified,
loaded only in the map's client chunk) as a react-leaflet layer built with `@react-leaflet/core`
(now a direct dependency because it is imported directly). Version 1.5.3, the long-stable line
for Leaflet 1.9; 2.0.0 (released 2026-11-25) is deferred until it has a track record. Only
`MarkerCluster.css` is used; cluster bubbles are our own near-black icons with an Albanian label
("3 biznese. Zmadho për t’i parë."), focusable, and Enter/Space zoom into them. Clustering stops
at zoom 17; the business-page mini-map does not cluster. Selecting a business from the list zooms
its cluster open (`zoomToShowLayer`).
**Alternatives.** Own grid clustering (more code to maintain); no clustering (overlapping markers).
**Consequences.** One runtime dependency plus `@types/leaflet.markercluster` (dev). The plugin
extends the global `L` that Leaflet 1.x sets; moving to Leaflet 2 requires markercluster 2.

## ADR-027 — Mobile map preview sheet may cover markers (WCAG 2.5.8 "equivalent")

**Context.** On phones the business preview is a bottom sheet over the page (M5 plan). While it
is open it can partly cover other map markers, and axe then reports `target-size` (under 24 px)
for them, in roughly one of ten WebKit runs.
**Decision.** Owner decision 2026-12-06: keep the sheet. The selected marker is always panned into
the uncovered part of the map. Other markers rely on WCAG 2.5.8's "equivalent" exception: every
marker's function is available through the list's 44 px "Shfaq në hartë" buttons, and closing the
sheet (button or Escape) uncovers the map. The axe scan with the preview open ignores
`target-size` on `.leaflet-marker-icon` only; all other rules and elements stay checked.
**Alternatives.** Preview card in the page below the map on phones (no overlap, less map-like).
**Consequences.** The exception is limited to that one scan; the manual accessibility pass in
Milestone 8 re-checks the sheet.
