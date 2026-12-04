# Roadmap

Legend: ✅ done · 🟡 partial / demo-only · ⬜ not started. Updated after Phase 2 (part 1).

**Live demo:** https://marimbel.github.io/bidbro/ (static build, deployed by GitHub Actions on every push to `main`).

## Beta — real homeowner product (Dec 4, 2026)

Direction change: no sample data. The fictional company/demo was removed; contractor and crew apps are gated until real accounts.

| Item | Status | Notes |
|---|---|---|
| Cloud Run AI server | ✅ code / ⬜ deployed | `/api/visualize`, `/api/pricing`, `/api/pros`, `/api/intake`, `/api/transcribe`, `/api/prospects`, `/api/health`; CORS allow-list, per-IP limits, daily caps; Dockerfile + deploy workflow. Needs Google Cloud setup (DEPLOYMENT.md §5) |
| Photo → AI redesign (Gemini image editing) | ✅ code | Before/after compare, renders saved in browser, SynthID noted |
| Materials price list (Gemini + Google Search) | ✅ code | Retailer links + listed prices, totals in integer cents, untrusted-domain flags, CSV export, Search Suggestions displayed |
| Local pros & vendors (Gemini + Google Maps) | ✅ code | Bay Area cities, Maps attribution, nothing stored but place IDs |
| Voice input | ✅ | Speak-once smart fill (Gemini intake) + mic on every field; Web Speech API with server transcription fallback |
| Inspiration: 27 styles | ✅ / ⬜ images | Pages, palettes, materials, hallmarks, links to redesign/price/pros. Images via the "Generate style images" workflow once the key exists |
| Landing page | ✅ | Rebuilt around the real features |
| Prospect finder (internal) | ✅ code | Token-gated; trade × city; place IDs + status only; CSV |
| Business directory tables | ✅ | `business_prospects`, `business_profiles` (+ pgvector embedding column for member RAG) |
| Real accounts (Supabase) for projects, members, Pro, Crew | ⬜ | Next: auth, sync projects, claim flow, member RAG search, wire Pro/Crew to the adapter |

Known limits: AI features are untested against the live Gemini API until a key is configured (request formats follow Google's docs; model IDs are env-configurable). In-memory rate limits are per instance. Marketing/listing forms validate but aren't stored yet.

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

## Phase 2 — Contractor operations 🟡 (part 1 done)

| Item | Status | Notes |
|---|---|---|
| GitHub Pages deployment | ✅ | `npm run build:pages` static export under `/bidbro`; CI runs typecheck, lint, unit, DB (Postgres service) and browser tests before deploying |
| Create/edit forms (RHF + Zod) | ✅ | Customers (+ secure invite link), projects for existing customers, tasks (+ inline reassignment), team invitations, schedule assignments, leads, issue triage fields |
| Persisted schedule | ✅ | Drag-and-drop moves, cancel, week navigation; conflicts from `domain/scheduling.ts`; history log; affected employees notified |
| Persisted pipeline, timesheets, corrections | ✅ | Pipeline drags saved; weekly approvals with self-approval and on-the-clock guards; crew can request corrections; manager decides |
| Notifications | ✅ | Bell in all three apps; fired on assignment, schedule change, new issue, CO proposed/approved, correction/timesheet decisions |
| Offline outbox | ✅ | Crew actions taken offline are queued with a client ref + device time, replayed in order on reconnect; failures become visible conflicts with Discard (never silent overwrite) |
| Photos stored on device | ✅ | Compressed (≤1600 px, EXIF stripped) JPEG in IndexedDB; rendered in project/customer views |
| DB: schedule history, conflicts, issue RPC, invites | ✅ | `assignment_events` + notification trigger, `schedule_conflicts`, `move_assignment`, field-controlled `update_issue` (closes Phase 1 gap), hashed `create_customer_invite` / `accept_customer_invite`; 6 new DB tests |
| Supabase action adapter | 🟡 | `src/lib/data/supabase-actions.ts` maps every store action to its RPC/insert; compiled, **not yet exercised against a live project** |
| Connect UI reads to Supabase + realtime | ⬜ | Needs a Supabase project (keys) — repository reads + `postgres_changes` subscriptions |
| Server routes for employee invites, correction-by-entry, signed photo uploads | ⬜ | Require service role / Storage; Vercel deployment |
| Crews editor, thumbnails, photo annotations, before/after pairing | ⬜ | |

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
| Unit (`npm test`) — money, time, job costing, pricing, scheduling, Phase 2 reducer + outbox | 19/19 pass |
| Database (`npm run test:db`) — RLS, privilege escalation, RPCs, concurrency, credits, Phase 2 RPCs | 32/32 pass |
| Browser e2e (`tests/e2e/workflow.mjs`) — cross-role workflow, no internal leaks, no page errors | 9/9 checks pass (static build) |
| Browser e2e (`tests/e2e/phase2.mjs`) — forms, persisted schedule, notifications, offline replay | 7/7 checks pass (static build) |
| Accessibility (`tests/e2e/a11y.mjs`, axe-core WCAG 2 A/AA) — 12 pages | 0 violations (automated only; manual screen-reader pass pending) |
| Typecheck / lint / production build | pass |

## Known limitations

- **Demo UI is not yet connected to Postgres.** The database layer is complete and tested and the action adapter exists, but pages read the in-browser demo store. Do not present the UI as production-ready.
- GitHub Pages is static: no server API routes, so Ask Bro runs the deterministic demo model in the browser and marketing forms are not sent. Use the Vercel build for the server features.
- Demo sessions live in one browser (localStorage + IndexedDB); a different browser or device starts fresh.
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
