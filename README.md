# Student Deals Map

Mobile-first web app for discovering student discounts in Prishtinë, Kosovo.
Public interface in Albanian.

> Status: Milestone 3 — public UI on demo data; production shows "coming soon". See [`PROJECT_PLAN.md`](PROJECT_PLAN.md).

## Stack

Next.js (App Router) · React · TypeScript · Tailwind CSS · Supabase · Leaflet · Zod ·
Vitest · Playwright · Vercel.

## Getting started

Requirements: Node.js 24 (see `.nvmrc`), npm 11. Docker Desktop (WSL2) for the local database.

```bash
npm install
cp .env.example .env.local   # fill in values when a milestone needs them
npm run dev                  # http://localhost:3000
```

## Scripts

| Script                                      | Purpose                                                                           |
| ------------------------------------------- | --------------------------------------------------------------------------------- |
| `npm run dev`                               | Development server                                                                |
| `npm run build` / `npm run start`           | Production build / serve it                                                       |
| `npm run lint`                              | ESLint                                                                            |
| `npm run typecheck`                         | Route type generation + `tsc --noEmit`                                            |
| `npm run format` / `format:check`           | Prettier                                                                          |
| `npm run test`                              | Unit and component tests (Vitest)                                                 |
| `npm run test:e2e`                          | End-to-end tests (Playwright; first run `npx playwright install chromium webkit`) |
| `npm run check`                             | lint + typecheck + format check + unit tests + build                              |
| `npm run build:prod-gate`                   | Build + check that no demo data reaches production (`VERCEL_ENV=production`)      |
| `npm run db:start` / `db:stop` / `db:reset` | Local Supabase (requires Docker)                                                  |
| `npm run db:test`                           | Database tests (pgTAP)                                                            |
| `npm run db:types`                          | Regenerate `types/database.ts`                                                    |

## Documentation

- [`PROJECT_PLAN.md`](PROJECT_PLAN.md) — requirements, architecture, milestones
- [`docs/database.md`](docs/database.md) — schema and RLS
- [`docs/decisions.md`](docs/decisions.md) — architecture decision records
- [`CLAUDE.md`](CLAUDE.md) — development rules
