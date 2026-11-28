# Architecture Decision Records

Format: context → decision → consequences. Status: **Proposed** (awaiting owner),
**Accepted**, **Rejected**, **Superseded by ADR-xxx**. Never delete an ADR; supersede it.
Decision IDs (D-xx) refer to `PROJECT_PLAN.md` §15.

| ADR | Title                                                                     | Status                                      |
| --- | ------------------------------------------------------------------------- | ------------------------------------------- |
| 001 | Next.js App Router, Server Components and Server Actions                  | Accepted (owner-specified stack)            |
| 002 | Supabase as the only backend; no ORM                                      | Accepted (owner-specified stack)            |
| 003 | Leaflet with a keyed OSM-based raster tile provider                       | Accepted 2026-11-28 (D-02)                  |
| 004 | Public writes go through Server Actions; `anon` has no write access       | Accepted 2026-11-28 (D-04)                  |
| 005 | Image upload pipeline                                                     | Accepted 2026-11-28                         |
| 006 | Invite-only admins with mandatory TOTP MFA enforced in RLS                | Accepted 2026-11-28 (D-06)                  |
| 007 | Plain lat/lng columns; PostGIS deferred                                   | Accepted 2026-11-28                         |
| 008 | Expiry derived from dates in Europe/Belgrade, not stored as status        | Accepted 2026-11-28                         |
| 009 | Search with `unaccent` + `pg_trgm`                                        | Accepted 2026-11-28                         |
| 010 | Submissions as versioned JSONB payload + atomic approval function         | Accepted 2026-11-28                         |
| 011 | Anti-abuse: Turnstile, honeypot, IP-hash rate limiting on existing tables | Accepted 2026-11-28 (D-03)                  |
| 012 | Single-locale Albanian string dictionary, no i18n framework               | Accepted 2026-11-28 (D-08)                  |
| 013 | Trigger-based audit log                                                   | Accepted 2026-11-28 (D-07)                  |
| 014 | Three environments: local (Docker), staging, production                   | Accepted 2026-11-28 (D-05)                  |
| 015 | Vitest on Vite 7 with rollup WASM build                                   | Accepted 2026-11-28 (M2, technical)         |
| 016 | Next.js Cache Components enabled                                          | Accepted 2026-11-28 (M2, framework default) |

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
