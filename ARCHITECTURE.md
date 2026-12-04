# Architecture

## Principles

1. **One shared project record, three role-specific apps.** Home, Pro and Crew have separate layouts, navigation and dashboards, but read and write the same tables.
2. **Authorization lives in Postgres.** Row-level security (RLS) on every table plus `SECURITY DEFINER` RPCs for state transitions. The UI hides things for convenience only.
3. **Deterministic core, AI at the edges.** Time, money, permissions, schedule conflicts and approvals are plain code/SQL. AI drafts and suggests; humans approve.
4. **Modular monolith.** One Next.js app on Vercel + one Supabase project. Service boundaries are TypeScript interfaces (AI providers, pricing providers, metering) so pieces can move to Cloud Run or workers later without rewrites.

## System diagram

```
             ┌───────────────────────── Vercel (Next.js App Router) ─────────────────────────┐
 Browser ───►│  /            marketing (server components)                                   │
  (Home,     │  /demo        role picker → sets bb_demo session cookie                        │
   Pro,      │  /home /pro /crew /admin   client apps (middleware: session or demo cookie)    │
   Crew PWA) │  /api/ask-bro   → AI gateway: rate limit → reserve credits → provider → Zod → settle
             │  /api/stripe/webhook → signature verify → idempotent event log → subscriptions │
             │  /api/marketing → validated form intake                                        │
             └──────────────┬─────────────────────────────────────────┬──────────────────────┘
                            │ anon key + user JWT (RLS applies)      │ service role (server only:
                            ▼                                         ▼  metering, webhooks, admin)
             ┌──────────────────────────── Supabase ───────────────────────────────────┐
             │ Postgres: 64 tables, RLS on all, RPCs (clock_in, decide_change_order…)  │
             │ Realtime: project_activity, messages, issues, tasks, shifts, …           │
             │ Storage: private buckets project-photos / project-documents / voice-notes│
             │ Auth: email magic link (OTP); demo users have no passwords               │
             └──────────────────────────────────────────────────────────────────────────┘
                            │
             Gemini API (Flash-Lite / Flash / Pro / image), optional Claude — via src/lib/ai/providers.ts
```

## Demo mode vs. connected mode

| | Demo mode (no env keys) | Connected mode (Supabase configured) |
|---|---|---|
| Data | `src/lib/demo/dataset.ts` → in-browser store (`localStorage`, 24 h expiry, resettable) | Postgres via RLS |
| State transitions | `src/lib/demo/state.ts` reducer mirrors the SQL RPC rules | RPCs in `supabase/migrations/…_activity_and_rpc.sql` |
| AI | Mock provider, per-demo-session credit quota, rate limits | Gemini via env-configured models, `ai_usage_events` + credit ledger |
| Auth | `bb_demo` cookie (random id) | Supabase session |

The same dataset generates `supabase/seed.sql`, so demo and database describe the same company. Wiring the UI to Supabase queries is Phase 2 (see ROADMAP).

## Route map

| Route | Purpose | Status |
|---|---|---|
| `/` | Marketing: hero, before/after, product preview, contractor/crew/AI/ledger sections, pricing, founding program, demo & waitlist forms, FAQ, contact | Built |
| `/demo`, `/demo/enter?as=` | Role picker; starts isolated demo session | Built |
| `/login`, `/auth/callback` | Supabase magic-link auth (no-op notice when unconfigured) | Built |
| `/legal/privacy`, `/legal/terms` | Placeholders marked for legal review | Placeholder |
| **Home** `/home` | Dashboard: project, cost ladder, approvals, customer-visible activity & photos, journey | Built |
| `/home/projects`, `/home/projects/new` | Projects; 6-step guided creation with Ask Bro missing-info prompts | Built (wizard not persisted) |
| `/home/design` | Before/after, design alternatives, material swaps with cost delta | Built |
| `/home/estimates` | Pricing-engine estimate, range, breakdown chart, source labels | Built |
| `/home/contractors` | Bid comparison, contractor discovery | Built |
| `/home/messages`, `/agreements`, `/documents`, `/settings` | Customer conversation; decision ledger + CO approval + scope versions; docs; settings | Built |
| **Pro** `/pro` | Overview: 13 linked metrics, date/project filters, revenue chart, profitability, crew on site, alerts, live activity | Built |
| `/pro/projects`, `/pro/projects/[id]` | Project list; detail with tasks, scope versions, photos, real-time feed, team | Built |
| `/pro/issues` | Kanban + list, detail drawer, status changes, issue → proposed change order | Built |
| `/pro/change-orders` | Mutual approval, internal cost/margin, contract value history | Built |
| `/pro/time` | Weekly timesheets, OT flag, approvals, corrections, CSV export, clocked-in now | Built |
| `/pro/schedule` | Week grid, drag-and-drop, conflict detection (double-booking, time off), history | Built (not persisted) |
| `/pro/pipeline` | Drag-and-drop sales pipeline, weighted value | Built (not persisted) |
| `/pro/reports` | Ask Bro daily-report draft with source references, gaps list, review + publish | Built |
| `/pro/analytics` | Job costing: contract, actual, forecast, margin, variances, labor by employee | Built |
| `/pro/messages` | Org/project/crew/customer channels with internal/customer boundary | Built |
| `/pro/leads`, `customers`, `estimates`, `promotions`, `crew`, `materials`, `equipment`, `contracts`, `invoices`, `expenses`, `settings` | Record lists from seeded data (`/pro/[section]`) | List views |
| **Crew** `/crew` | Today: job, address, supervisor, clock in/out/break, shift timer, quick actions, tasks | Built |
| `/crew/tasks`, `/report`, `/messages`, `/more` | Tasks w/ instructions; issue + voice dictation; chat; schedule, safety/quality checklists, material requests | Built |
| `/admin` | Platform metrics, AI usage, unit economics, plan editor, AI pricing, verification | Illustrative |
| `/api/ask-bro` | AI gateway endpoint | Built (mock provider in demo) |
| `/api/stripe/webhook` | Verified, idempotent subscription sync (test keys only) | Built, untested against live Stripe |
| `/api/marketing` | Form validation + rate limit | Built (not stored) |

## Key modules

| Path | Responsibility |
|---|---|
| `src/lib/domain/money.ts` | Integer-cent math, basis points, formatting |
| `src/lib/domain/time-tracking.ts` | Segment aggregation, burdened labor, OT flag, clock transitions |
| `src/lib/domain/job-costing.ts` | Estimated vs. actual, forecast, margin, variances |
| `src/lib/domain/pricing-engine.ts` | Zod-validated estimate inputs, waste, markups, tax, range; every line needs a source |
| `src/lib/ai/*` | Feature registry, providers (Gemini/mock), metering, rate limit |
| `src/lib/demo/*` | Dataset, relative time, reducer, selectors, store |
| `src/lib/supabase/*` | Server/browser/service clients |
| `src/components/brand/bro.tsx` | Parametric mascot (variants, moods, mono) |
| `supabase/migrations/*` | Schema, RLS, RPCs, reference data |

## Real-time

`project_activity` is the realtime feed source. Rows are written by triggers (photos, issues) and RPCs (clock in/out, tasks, change orders, decisions, reports) with a `customer_visible` flag. RLS lets contractor-side viewers read all rows and customers read only customer-visible rows, so a single Supabase Realtime subscription per project is safe for both audiences. (Realtime respects RLS for `postgres_changes`.)

## Background work

Long-running jobs (image generation, report drafting from many records, photo thumbnails) are designed to run outside the request: insert a job row → worker (Supabase Edge Function / Vercel Queue / Cloud Run) processes → updates row → realtime notifies. Phase 1 runs AI inline with timeouts; the job table and worker land in Phase 3.
