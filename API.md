# API

## HTTP routes (Next.js)

### `POST /api/ask-bro`
Ask Bro assistant. Requires a demo session cookie (`bb_demo`) or, in connected mode, a Supabase session (Phase 2).

Request (Zod: `FEATURES.ask_bro.input`):
```json
{ "message": "What does change order #1 cover?", "context": "homeowner" }
```
Response 200:
```json
{ "output": { "reply": "…", "suggestedActions": [{ "label": "Review change order", "href": "/home/agreements" }], "missingInfo": [] },
  "creditsCharged": 1, "model": "mock", "provider": "mock", "requestId": "uuid" }
```
Errors: `400` invalid body · `401` no session · `402` insufficient credits / demo allowance used · `429` rate limited (10 req/min per user or demo session) · `502` provider error.

### `POST /api/stripe/webhook`
Stripe Billing webhook. Verifies `stripe-signature` with `STRIPE_WEBHOOK_SECRET`; inserts the event id into `stripe_webhook_events` (duplicates return `{ duplicate: true }`); syncs `customer.subscription.*` into `subscriptions`. Returns `503` unless Supabase + test-mode Stripe keys are configured.

### `POST /api/marketing`
Demo / waitlist / contact forms. Zod-validated (`MarketingLeadSchema`), 5 req/min per IP. Not persisted yet.

### `GET /demo/enter?as=homeowner|contractor|crew|admin`
Creates (or reuses) an httpOnly `bb_demo` session cookie and redirects to the app.

### `GET /auth/callback?code=…&next=/pro`
Supabase magic-link exchange. `next` must be a same-origin path.

## Database RPCs (`supabase.rpc(name, args)`)

All derive identity from the JWT and re-check permissions. Errors use SQLSTATE `42501` (not permitted), `28000` (unauthenticated), `P0001`/`P0002` (state conflicts).

| RPC | Args | Who | Effect |
|---|---|---|---|
| `create_organization` | `p_name, p_slug` | any signed-in user | org + owner membership + credit account + audit |
| `clock_in` | `p_project, p_task?, p_job_site?, p_client_ref, p_client_time?` | assigned staff | shift + work segment; idempotent on `client_ref`; one active shift |
| `transition_shift` | `p_action (break_start\|break_end\|switch\|clock_out), p_client_ref, p_project?, p_task?` | shift owner | closes open segment, opens next; idempotent |
| `request_time_correction` | `p_entry, p_revised jsonb, p_reason` | entry owner or approver | correction row with original + revised values |
| `decide_time_correction` | `p_correction, p_approve, p_note?` | `time.approve`, not self | applies revision, audit log |
| `approve_timesheet` | `p_user, p_week_start, p_approve, p_note?` | `time.approve`, not self | SQL-computed totals + OT flag, history |
| `set_task_status` | `p_task, p_status, p_note?` | assignee, crew member or `tasks.manage` | task event + activity |
| `accept_bid` | `p_bid` | project customer | awards project, declines others, scope v1, contract values |
| `propose_change_order` | `p_project, p_title, p_description, p_amount_cents, p_schedule_days, p_issue?, p_internal_cost_cents?, p_reason?` | `change_orders.manage` | numbered CO, links issue, activity |
| `decide_change_order` | `p_change_order, p_approve, p_note?` | contractor (`change_orders.manage`) or customer | side approval; on both → scope version + contract value |
| `decide_decision` | `p_decision, p_approve, p_note?` | contractor or customer | side approval; on both → approved (+ scope version if cost delta) |
| `publish_daily_report` | `p_report, p_customer_visible, p_customer_summary?` | `reports.publish` | publish; customer view requires separate summary |
| `move_assignment` | `p_assignment, p_user?, p_day_delta` | `schedule.manage` | shifts/reassigns; history + notifications via trigger |
| `schedule_conflicts` | `p_org, p_from, p_to` | schedulers / org-wide viewers | double-booking and time-off conflicts |
| `update_issue` | `p_issue, p_patch jsonb` | managers: triage fields; assignee: status + notes | field allow-list per role; notifies new assignee |
| `create_customer_invite` | `p_customer, p_days?` | `crm.manage` | returns raw token once; stores SHA-256 hash + expiry |
| `accept_customer_invite` | `p_token` | signed-in invitee | links user to customer and their projects; single use |
| `reserve_credits` / `settle_credits` | account, amount, usage event, idempotency key | **service role only** | row-locked reservation; consume/release |

## Connected-mode adapter

`src/lib/data/supabase-actions.ts` — `remoteDispatch(ctx, action, clientRef)` maps every demo-store action to the RPC/insert above, passing the offline outbox id as `client_ref` so replays are idempotent.

## Realtime channels

Subscribe with `postgres_changes` filtered by `project_id=eq.<id>` on `project_activity`, `messages` (by conversation), `issues`, `tasks`, `shifts`, `change_orders`, `notifications` (by user). RLS applies to delivered rows.

## Provider interfaces (internal)

- `AIProvider.generateJSON({ model, system, data, schema, maxOutputTokens })` → `{ output, usage }` — `src/lib/ai/providers.ts`
- Pricing providers (`pricing_sources.provider_key`): commercial datasets, government wage data, supplier catalogs, municipal permits, contractor price books, historical BidBro costs — interface and adapters are Phase 3; the engine (`src/lib/domain/pricing-engine.ts`) already requires a `sourceId` on every line.
