# BidBro

**Imagine it. Price it. Build it.**

BidBro is a renovation platform with three connected apps on one shared project record:

| App | Who | Route | What it does |
|---|---|---|---|
| **BidBro Home** | Homeowners, property owners | `/home` | Design studio, itemized estimates, contractor bids, decision approvals, progress |
| **BidBro Pro** | Contractor owners, PMs, estimators, office staff | `/pro` | Dashboard, CRM/pipeline, schedule, time tracking, issues, change orders, job costing |
| **BidBro Crew** | Field employees, subcontractors | `/crew` | Mobile PWA: clock in/out, tasks, photos, voice/issue reports, checklists |

Plus a marketing site (`/`), demo role picker (`/demo`) and platform admin (`/admin`).

**Live demo:** https://marimbel.github.io/bidbro/ · **Repo:** https://github.com/marimbel/bidbro

> **Status: beta homeowner product with real AI** (Gemini redesigns of your photos, Google-Search-grounded material prices with retailer links, Google-Maps-grounded local pros, voice input, 27-style Inspiration library). Contractor/crew apps are built but gated until real accounts launch. The AI features need the Cloud Run server — see [DEPLOYMENT.md](DEPLOYMENT.md#5-google-cloud-run-ai-server--required-for-real-ai). This is a demonstration build, not production software. See [ROADMAP.md](ROADMAP.md) for what is real, what is simulated and what is next.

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
| `node tests/e2e/homeowner.mjs` | Browser test of the real homeowner flow with the API mocked (build with `NEXT_PUBLIC_API_BASE=http://api.test`) |
| `node tests/e2e/a11y.mjs` | axe-core WCAG 2 A/AA scan of 9 pages |
| `npx tsx scripts/generate-style-images.ts` | Generate Inspiration images with Gemini (needs `GEMINI_API_KEY`) |
| `npm run db:seed:generate` | Regenerate `supabase/seed.sql` from `src/lib/demo/dataset.ts` |
| `npx tsx --tsconfig tsconfig.scripts.json scripts/export-brand.tsx` | Export brand SVGs from the React mascot |
| `npx tsx scripts/generate-demo-art.ts` | Regenerate illustrative kitchen scenes |

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — system design, route map, data flow
- [DATABASE.md](DATABASE.md) — tables, relationships, RLS model
- [SECURITY.md](SECURITY.md) — authorization, privacy, threat model, test coverage
- [API.md](API.md) — HTTP routes and database RPCs
- [AI_COSTS.md](AI_COSTS.md) — AI architecture, metering, credits, cost assumptions
- [USER_GUIDE.md](USER_GUIDE.md) — how the homeowner flow, pros page and prospect finder work
- [DEPLOYMENT.md](DEPLOYMENT.md) — Supabase + Vercel + Stripe test setup, monthly costs
- [ROADMAP.md](ROADMAP.md) — phases, status, known limitations
- [docs/BRAND.md](docs/BRAND.md) — mascot, assets, design tokens

## Stack

Next.js 15 App Router · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui-style primitives (Radix) · Lucide · Recharts · Zod · React Hook Form · Supabase (Postgres, Auth, Realtime, Storage) · Stripe (test mode) · Gemini (via provider-agnostic AI layer) · Vercel.
