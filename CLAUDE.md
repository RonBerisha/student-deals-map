# CLAUDE.md — Student Deals Map

@AGENTS.md

Permanent instructions for working on this repository. Read this file and
[`PROJECT_PLAN.md`](PROJECT_PLAN.md) before every task.

## Project

Mobile-first web app that helps university students in **Prishtinë, Kosovo** find businesses
with student discounts (map, list, search, categories, nearby, business pages, reports).
Businesses submit listings without accounts; invite-only admins moderate and verify everything.

- Plan & requirements: `PROJECT_PLAN.md`
- Database spec, RLS matrix: `docs/database.md`
- Architecture decisions (ADRs): `docs/decisions.md`

## Current status

- **Milestone 1 — Planning & architecture:** complete; decisions D-01 … D-15 approved 2026-11-28.
- **Milestone 2 — Initialization & deployment setup:** complete; approved 2026-11-29 (restarted from
  scratch that day). Next.js 16.4, strict TS 6.0, Tailwind 4, ESLint 9, Prettier, Vitest, Playwright,
  env validation, security headers, Supabase CLI config (local stack verified), CI, Dependabot. Public
  repo `RonBerisha/student-deals-map` with ruleset "Protect main" (PR + green CI required); production
  https://student-deals-map.vercel.app. Checklist and audit notes: `PROJECT_PLAN.md` §17.
- **Milestone 3 — Frontend UI/UX:** merged (PR #3) plus gap-closure branch `fix/m3-gaps`
  (production-gate build fix, responsive sweep, map keyboard/reduced-motion/44 px zoom, image
  placeholders, app icon). Waiting for owner review and approval. Checklist: `PROJECT_PLAN.md` §18.
- **Milestone 4 — Database & backend integration:** complete; approved 2026-11-30. Merged (PRs #5, #6): migrations, RLS + grants,
  `search_deals`, storage, seed, `lib/db`, CI with Supabase. Staging (`student-deals-staging`,
  Frankfurt) loaded via CLI and verified, advisors clean, Auth hardened, functions pinned to `fra1`
  (`vercel.json`), preview verified. Completion audit 2026-11-30. Carried to Milestone 9: production-safe
  categories seed (finding A2). Checklist: `PROJECT_PLAN.md` §19.
- **Milestone 5 — Interactive map & discovery:** implemented on `feat/m5-discovery` (plan approved 2026-12-05):
  typo-tolerant search, search as you type, "Afër meje" sorted in the browser (ADR-025), marker clustering
  (ADR-026), map preview sheet/card, list ↔ map sync, paging. Audit 2026-12-06. Pending: staging migration (owner),
  preview check, PR, owner approval. Checklist: `PROJECT_PLAN.md` §20.
- Do not start Milestone 6 without explicit owner approval.

Update this section at the end of every milestone.

## Working agreement

The owner reviews and approves each milestone. Work one milestone at a time.

1. Inspect the existing project before modifying files.
2. Never overwrite working code unnecessarily; prefer small, focused edits.
3. Never hardcode credentials, keys, URLs of environments, or secrets.
4. Never expose the Supabase secret (service-role) key to the browser, logs, or the repo.
5. Never disable or weaken security (RLS, auth checks, validation, Turnstile) to make something
   work or to make tests pass.
6. Strict TypeScript. No `any`, no `@ts-ignore` without a written justification.
7. Write reusable components; check `components/ui` before creating a new primitive.
8. Use realistic mock data only where appropriate (Milestone 3 UI, local/staging seed). Never in production.
9. Record architectural decisions in `docs/decisions.md` (new ADR or status change).
10. Write automated tests for critical features (see Testing).
11. Run all checks before declaring work complete.
12. Report unfinished or untested work honestly, including known issues.
13. Keep `PROJECT_PLAN.md` updated (checklists, decisions, scope changes).
14. Keep `CLAUDE.md` updated (status, commands, conventions).
15. Never claim a test passed unless it was actually executed in this session; report the command and result.
16. Do not add dependencies without stating why; prefer the platform and existing deps.
17. Ask the owner before anything irreversible or external: creating accounts, deploying to
    production, applying migrations to production, rotating keys, deleting data.

## Tech stack

Next.js (App Router) · React · TypeScript (strict) · Tailwind CSS · Supabase (Postgres, Auth,
Storage) · Leaflet + React Leaflet · Zod · Vitest · Playwright · Vercel · GitHub.
Exact versions: see `package.json` (pinned in Milestone 2).

## Commands

| Command                                     | Purpose                                                                     |
| ------------------------------------------- | --------------------------------------------------------------------------- |
| `npm run check`                             | lint + typecheck + format check + unit tests + build (run before reporting) |
| `npm run dev`                               | Local dev server (http://localhost:3000)                                    |
| `npm run lint`                              | ESLint                                                                      |
| `npm run typecheck`                         | `next typegen` + `tsc --noEmit`                                             |
| `npm run format` / `format:check`           | Prettier                                                                    |
| `npm run test`                              | Vitest unit/component tests                                                 |
| `npm run test:e2e`                          | Playwright (dev server locally; production build when `CI=1`)               |
| `npm run build`                             | Production build                                                            |
| `npm run build:prod-gate`                   | Build + demo-data leak check; run with `VERCEL_ENV=production` (ADR-017)    |
| `npm run db:start` / `db:stop` / `db:reset` | Local Supabase (Docker) / reset + seed                                      |
| `npm run db:test`                           | pgTAP tests (`supabase test db`)                                            |
| `npm run db:types`                          | Regenerate `types/database.ts`                                              |
| `npm run db:seed:generate`                  | Regenerate `supabase/seed.sql` from `lib/mock/data.ts` (CI checks drift)    |

**Definition of done for any change:** lint, typecheck, unit tests and build pass; relevant
E2E/DB tests pass; docs updated; result reported with the commands actually run.

## Architecture rules

- `app/` routes compose; `components/` render; no Supabase calls in client components.
- `lib/db/*` is the only module that queries Supabase tables or RPCs.
- `lib/services/*` holds business rules (approval, verification, rate limiting, image pipeline).
- `lib/validation/*` Zod schemas are the single source of truth for input shape;
  the same schema validates on the client (UX) and server (authority).
- Server Actions: `'use server'` → parse with Zod → auth check (admin actions) → service → revalidate.
- `lib/supabase/admin.ts` (secret key) starts with `import 'server-only'` and is imported **only**
  by the public submission/report services and the admin image-copy step. Never use it for admin
  CRUD — admin CRUD uses the admin's session so RLS applies.
- Admin pages: protected layout calls `requireAdmin()`; every admin Server Action calls it again.
  Proxy/middleware redirects are UX, not security.
- Server-side auth checks use `getClaims()`/`getUser()`, never `getSession()` alone.
- Leaflet components are client-only (`'use client'` + `next/dynamic` with `ssr: false`).
- Public data fetching uses the cookie-less anon client so pages stay cacheable; admin
  mutations revalidate affected tags/paths. Pages read data only through `lib/data/*` (M3: demo
  data; M4: `lib/db`). Demo data never reaches production (`isDemoDataAllowed`, ADR-017).
- Cache Components: read `searchParams`/runtime data inside `<Suspense>`; compute "today" only inside
  `'use cache'` functions; dynamic routes need `generateStaticParams` (≥ 1 param). A request-time
  `notFound()` answers 200 + `noindex` on the first request (soft 404, accepted in ADR-020).
- URL search params hold discovery state (`q`, `kategoria`, `afer`, `faqe`); no global state library.
- Nearby (ADR-025): the position lives only in `lib/geo/location.ts` memory; never send it to the server, store it
  or put it in a URL. Ask for it only from a click; `resumeLocationIfGranted` is the only silent path.

## Database rules

- Schema changes only via new files in `supabase/migrations/` (never edit an applied migration),
  applied with the Supabase CLI (`supabase db push`), never pasted into the SQL Editor.
- Every new table: RLS enabled in the same migration, explicit grants, policies, pgTAP tests.
- Functions use `set search_path = ''` and schema-qualified names; prefer `SECURITY INVOKER`.
- Policies call helpers as `(select private.is_admin())` / `(select auth.uid())` for performance.
- "Expired" is derived from `expires_at` vs `public.today_local()` (Europe/Belgrade); do not store it.
- Regenerate `types/database.ts` after every migration.
- New tables get no API access by default (default privileges revoked): grant explicitly, list
  columns in queries (`select *` fails for `anon` on tables with hidden columns).
- pgTAP files truncate content tables inside their rolled-back transaction (isolation from the seed).
- Local dev needs Docker + `npm run db:start`; `.env.local` holds the local stack's URL and
  publishable key (fixed development values). Builds read the database (prerendering).
- Never apply migrations to production without owner approval.

## Security rules

- Public (`anon`) role has **no write access** to any table or private bucket.
- Public writes (submissions, reports, images) only through Server Actions:
  Zod → honeypot → Turnstile → IP-hash rate limit → narrow insert.
- Uploads: JPEG/PNG/WebP only (no SVG), magic-byte check, size caps, random object names,
  private bucket until admin approval.
- User text is rendered as plain text only. No `dangerouslySetInnerHTML` with user data.
- IP addresses are stored only as HMAC hashes; geolocation is never stored.
- Never log secrets, tokens, contact details, or full request bodies.
- `.env*` files are git-ignored except `.env.example` (names only, no values — the repo is public).
  Real values go in `.env.local` and Vercel environment settings.

## UI / content rules

- **All public-facing text is in Albanian** and lives in `lib/i18n/sq.ts` — no inline copy in
  components. Admin UI is Albanian too (D-08); admin URL paths are English. Code, comments, commits, docs: English.
- `<html lang="sq">`; dates, numbers and EUR via `lib/i18n/format.ts` (Europe/Belgrade). Never call
  `Intl` with `"sq"` directly: browser ICU data differs and breaks hydration (ADR-018).
- Proper Albanian characters (ë, ç) in UI text; ASCII transliteration only in slugs/URLs.
- Design: white/light-grey surfaces, near-black text, a single green accent reserved for
  verified state, small consistent radii, hairline borders, subtle 150–220 ms motion,
  `prefers-reduced-motion` respected. No heavy gradients, no decorative animation,
  no "generic AI landing page" patterns.
- Mobile-first (360 px up), touch targets ≥ 44 px, WCAG 2.2 AA, list view as map alternative.
- Every data view has loading (skeleton), empty and error states.

## Testing rules

- Unit (Vitest): all logic in `lib/` — schemas, slugify, date/expiry/verification, geo, security helpers.
- Component: cards and forms with meaningful states.
- DB (pgTAP): RLS for every table × role (anon, authenticated, admin aal1, admin aal2).
- E2E (Playwright): discovery, business page, submission, report, admin approval; mobile + desktop.
- Non-production uses Cloudflare Turnstile **test keys**; never bypass verification in code paths.
- Do not skip, delete or loosen a failing test to make CI green; fix the cause or report it.
- E2E specs import `test`/`expect` from `tests/e2e/fixtures.ts` (placeholder map tiles, ADR-022).
- Anything gated by environment (e.g. ADR-017) needs a build/test in that environment: CI builds
  with `VERCEL_ENV=production` because the first production deploy of M3 failed on such a path.

## Git conventions

- Branches: `feat/…`, `fix/…`, `chore/…`, `docs/…`. Conventional Commit messages.
- `main` is production and protected by the "Protect main" ruleset: every change goes through a PR
  with the green CI check; no direct pushes or force pushes. Commit/push only when the owner asks.

## Environment notes

- Windows + PowerShell; Node 24 LTS, npm 11.
- The project must live outside OneDrive (D-01); target path `C:\dev\student-deals-map`.
- Local Supabase requires Docker Desktop (WSL2).
- Windows Smart App Control blocks unsigned native binaries (rolldown, rollup native). Vitest runs on
  Vite 7 with the `@rollup/wasm-node` override (ADR-015). Never suggest disabling Smart App Control;
  re-test before upgrading Vite or removing the override.
- Version caps: ESLint 9 (eslint-plugin-react lacks ESLint 10 support); TypeScript `<6.1`
  (typescript-eslint peer range); `@types/node` 24 (matches Node). Dependabot ignores these majors.
- Next.js 16.4 differs from older docs (Cache Components, `proxy` instead of middleware): read
  `node_modules/next/dist/docs/` before writing Next.js code.
