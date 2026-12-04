# Roadmap

Legend: ✅ done · 🟡 partial / demo-only · ⬜ not started. Updated after Phase 1.

## Phase 1 — Foundation & visual identity ✅

| Item | Status | Notes |
|---|---|---|
| Inspect repository | ✅ | No existing repo or prior spec was available; started fresh from the V2 spec |
| Architecture, route map, DB model, cost assumptions | ✅ | ARCHITECTURE.md, DATABASE.md, AI_COSTS.md |
| Design system | ✅ | Slate-blue tokens as CSS variables + Tailwind theme, Geist, shadcn-style primitives, focus states, reduced motion |
| Brand: original mascot "Bro" | 🟡 | Parametric in-house SVG (full, head, icon, wordmark, mono, Ask Bro avatar, loading/empty/success moods). **Placeholder** pending commissioned art — see docs/BRAND.md |
| Landing page | ✅ | All requested sections; legal pages are marked placeholders |
| Authentication | 🟡 | Supabase magic link + callback + middleware; demo cookie sessions. Area-level role checks against `organization_members` pending |
| Database migrations | ✅ | 64 tables, FKs, indexes, unique/partial constraints, triggers, RPCs |
| Multi-tenant authorization | ✅ | RLS on every table; 26 DB tests incl. concurrency |
| Three app layouts | ✅ | Distinct nav/dashboards for Home, Pro, Crew (+ admin) |
| Demo data | ✅ | One dataset → browser store + `seed.sql` |

## Phase 2 — Contractor operations 🟡

Built against the demo store (fully interactive): dashboard, projects, issues (Kanban/list, issue→CO), change orders, time tracking (timesheets, corrections, CSV), schedule (drag/drop, conflicts), pipeline, messaging, daily reports, job costing, crew app (clock, tasks, photos, issues, voice dictation, checklists, material requests, offline indicators, PWA).

Next:
- ⬜ Replace demo store reads/writes with Supabase queries + RPCs (repository layer per entity) and realtime subscriptions.
- ⬜ Create/edit forms: customers (+ invitation links), projects, tasks, crews, employees, assignments.
- ⬜ Persist schedule moves to `crew_assignments` with history + notifications.
- ⬜ Signed-URL photo uploads to Storage, server thumbnails, annotations, before/after pairing.
- ⬜ Offline queue (IndexedDB) replaying RPCs with `client_ref`; conflict UI for rejected replays.
- ⬜ Move assignee issue updates to an RPC (column-level control).

## Phase 3 — Homeowner AI experience 🟡

Built: guided 6-step wizard (not persisted), design studio with pre-generated illustrations, material swaps, pricing engine + estimate page, bid comparison, contractor discovery.

Next: persist project creation + photo uploads; property analysis and image generation via background jobs; pricing provider adapters (commercial dataset, BLS wage data, supplier catalogs, permit fees, price books, historical costs); proposal submission from contractor estimates; conversation summarization.

## Phase 4 — Shared project workspace 🟡

Built: decision ledger + mutual approvals, scope versioning, change orders, customer progress portal, real-time-ready activity feed with visibility flags (RPCs + RLS done).

Next: contract drafting (AI draft → human edit → e-signature), realtime wiring in UI, notifications.

## Phase 5 — Monetization & analytics 🟡

Built: plan/entitlement/promotion tables, AI usage events, credit ledger with reservation/settlement, webhook handler, admin screens (illustrative), job costing.

Next: Stripe Checkout + customer portal (test mode), entitlement enforcement middleware, image allowance enforcement, admin edits persisted with audit, platform metrics from real aggregates.

## Phase 6 — Demonstration & deployment 🟡

Built: connected 16-step demo, role picker, per-browser isolated + resettable sessions, AI quota for demo sessions, e2e workflow test, deployment docs.

Next: server-side demo org cloning per visitor (connected mode), Vercel deploy, responsive QA on real devices, accessibility audit (axe + screen reader pass), load test of RPCs.

## Test results (this phase)

| Suite | Result |
|---|---|
| Unit (`npm test`) — money, time, job costing, pricing | 11/11 pass |
| Database (`npm run test:db`) — RLS, privilege escalation, RPCs, concurrency, credits | 26/26 pass |
| Browser e2e (`tests/e2e/workflow.mjs`) — cross-role workflow, no internal leaks, no page errors | 9/9 checks pass |
| Accessibility (`tests/e2e/a11y.mjs`, axe-core WCAG 2 A/AA) — 8 key pages | 0 violations (automated only; manual screen-reader pass pending) |
| Typecheck / lint / production build | pass |

## Known limitations

- **Demo UI is not yet connected to Postgres.** The database layer is complete and tested, but pages read the in-browser demo store. Do not present the UI as production-ready.
- Demo-store state (schedule moves, pipeline drags, timesheet approvals, correction decisions) for some pages lives in page state only and resets on navigation.
- Pre-generated design images are flat illustrations, not photoreal AI renders.
- In-memory rate limiting (per serverless instance).
- Marketing forms are validated but not stored or emailed.
- Admin metrics are illustrative.
- Overtime is a weekly 40h indicator only — no jurisdiction-specific payroll rules.
- AI pricing rows are placeholders; verify against provider pricing pages.
- Two token values were darkened for AA contrast: muted text `#5F6E7E` (spec `#667585`) and success `#276A48`; secondary text uses `#4F6E88` while `#64849D` remains for fills/borders.
- No legal review of terms, privacy, contract templates or checklists.

## Unimplemented integrations

Gemini/Claude live calls (adapter present, untested against live API) · Gemini image generation · Stripe Checkout/portal · email/SMS notifications · e-signature · accounting (QuickBooks/Xero) · pricing data providers · maps/geocoding · push notifications · translation.
