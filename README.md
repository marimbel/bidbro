# BidBro

**Imagine it. Price it. Build it.**

BidBro is a renovation platform with three connected apps on one shared project record:

| App | Who | Route | What it does |
|---|---|---|---|
| **BidBro Home** | Homeowners, property owners | `/home` | Design studio, itemized estimates, contractor bids, decision approvals, progress |
| **BidBro Pro** | Contractor owners, PMs, estimators, office staff | `/pro` | Dashboard, CRM/pipeline, schedule, time tracking, issues, change orders, job costing |
| **BidBro Crew** | Field employees, subcontractors | `/crew` | Mobile PWA: clock in/out, tasks, photos, voice/issue reports, checklists |

Plus a marketing site (`/`), demo role picker (`/demo`) and platform admin (`/admin`).

**Live demo:** https://bidbro.com (custom domain; GitHub Pages) · **Repo:** https://github.com/marimbel/bidbro

> **Status: Phase 1 foundation + Phase 2 (part 1) contractor operations.** This is a demonstration build, not production software. See [ROADMAP.md](ROADMAP.md) for what is real, what is simulated and what is next.

## Quick start

```bash
npm install
npm run dev            # http://localhost:3000 — runs in demo mode with no keys
```

Open `/demo` and pick a role. The demo is a fictional company (Oak & Anchor Renovation Co.) and a sample kitchen remodel. Your demo session lives in your browser and can be reset from the dark demo bar.

### Database (optional for the demo, required for production)

Migrations target Supabase Postgres. To run them and the authorization tests against a local Postgres 16:

```bash
# start a throwaway cluster on port 54329 (socket in /tmp/pg) — see DEPLOYMENT.md
./scripts/db-reset.sh --seed   # shim + migrations + seed
npm run test:db                # 32 RLS / RPC / concurrency tests
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Next.js (Vercel-style, with API routes) |
| `npm run build:pages` | Static export for GitHub Pages → `out/` |
| `npm test` | Unit tests (money, time tracking, job costing, pricing engine) |
| `npm run test:db` | Database authorization + workflow tests (needs local Postgres) |
| `node tests/e2e/workflow.mjs` | Browser test of the 16-step cross-role demo workflow (needs a running server + Chrome; set `BASE`) |
| `node tests/e2e/phase2.mjs` | Browser test of Phase 2 forms, schedule persistence, notifications, offline replay |
| `node tests/e2e/a11y.mjs` | axe-core WCAG 2 A/AA scan of 12 pages |
| `npm run db:seed:generate` | Regenerate `supabase/seed.sql` from `src/lib/demo/dataset.ts` |
| `npx tsx --tsconfig tsconfig.scripts.json scripts/export-brand.tsx` | Export brand SVGs from the React mascot |
| `npx tsx scripts/generate-demo-art.ts` | Regenerate illustrative kitchen scenes |

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — system design, route map, data flow
- [DATABASE.md](DATABASE.md) — tables, relationships, RLS model
- [SECURITY.md](SECURITY.md) — authorization, privacy, threat model, test coverage
- [API.md](API.md) — HTTP routes and database RPCs
- [AI_COSTS.md](AI_COSTS.md) — AI architecture, metering, credits, cost assumptions
- [DEMO_GUIDE.md](DEMO_GUIDE.md) — presenter script for the connected workflow
- [DEPLOYMENT.md](DEPLOYMENT.md) — Supabase + Vercel + Stripe test setup, monthly costs
- [ROADMAP.md](ROADMAP.md) — phases, status, known limitations
- [docs/BRAND.md](docs/BRAND.md) — mascot, assets, design tokens

## Stack

Next.js 15 App Router · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui-style primitives (Radix) · Lucide · Recharts · Zod · React Hook Form · Supabase (Postgres, Auth, Realtime, Storage) · Stripe (test mode) · Gemini (via provider-agnostic AI layer) · Vercel.
