# Database

Postgres (Supabase). Migrations: `supabase/migrations/` (apply in filename order). Seed: `supabase/seed.sql` (generated). Money is `bigint`/`integer` **cents**. Timestamps are `timestamptz`, server-assigned where authoritative.

## Migration files

| File | Contents |
|---|---|
| `…0100_core_tenancy` | demo_sessions, organizations, users, roles, permissions, role_permissions, organization_members, member_pay_rates, audit_events (append-only), auth helper functions |
| `…0200_crm_projects` | customers, projects, project_members, leads, job_sites, project-scoped helpers |
| `…0300_workforce` | crews, crew_members, tasks, task_events, crew_assignments, shifts, time_entries, time_entry_corrections, timesheet_approvals |
| `…0400_field_ops` | daily_reports, issues (+ numbering, history triggers), issue_events, progress_photos |
| `…0500_messaging` | conversations (immutable scope), conversation_members, messages (FTS), notifications |
| `…0600_estimating_bids` | pricing_sources, price_books, price_book_items, materials, material_selections, estimates, estimate_items, bids, bid_items, purchase_orders |
| `…0700_agreements` | decisions, decision_approvals, scope_versions (append-only), contracts, contract_versions (signed = immutable), change_orders (approved = immutable) |
| `…0800_finance_billing_ai` | invoices, expenses, project_budgets, equipment, equipment_assignments, subscription_plans, feature_entitlements, promotions, subscriptions, stripe_webhook_events, ai_model_pricing, ai_usage_events, credit_accounts, credit_transactions (append-only), image_allowances, usage_limits |
| `…0900_rls` | RLS enabled + forced on every table; policies; privilege-protection triggers; customer projection views |
| `…1000_activity_and_rpc` | project_activity (realtime feed) + RPCs; realtime publication; storage buckets/policies (Supabase only) |
| `…1200_phase2_operations` | assignment_events (history) + notification trigger on crew_assignments, `schedule_conflicts`, `move_assignment`, field-controlled `update_issue` (replaces assignee update policy), hashed `create_customer_invite` / `accept_customer_invite` |
| `…1100_reference_data` | permissions, roles, role→permission map, plans, entitlements, founding promotion, AI pricing placeholders, usage limits, demo pricing source |

All 53 tables named in the spec exist (65 in total), plus supporting tables: `assignment_events`, `demo_sessions`, `role_permissions`, `member_pay_rates`, `time_entry_corrections`, `price_book_items`, `project_budgets`, `promotions`, `stripe_webhook_events`, `credit_accounts`, `usage_limits`, `project_activity`.

## Relationship model

```
organizations ─┬─< organization_members >── users ──(1:1)── auth.users
               │        └─< member_pay_rates                (restricted table)
               ├─< customers ──(optional user_id)── users   (homeowner portal link)
               ├─< crews ─< crew_members >── users
               ├─< leads (organization_id NULL = open marketplace lead)
               └─< projects ─┬─< project_members >── users  (side: contractor | customer)
                  (owner_user_id → homeowner; org NULL until a bid is accepted)
                             ├─< job_sites
                             ├─< tasks ─< task_events
                             ├─< crew_assignments (crew or user, time window)
                             ├─< time_entries >── shifts >── users   (one active shift per user)
                             ├─< issues ─< issue_events      ──(optional)── change_orders
                             ├─< progress_photos (task/issue/report links)
                             ├─< daily_reports (source_refs jsonb)
                             ├─< conversations ─< messages ; conversation_members
                             ├─< estimates ─< estimate_items ── pricing_sources
                             ├─< bids ─< bid_items           (one accepted per project)
                             ├─< decisions ─< decision_approvals (one per side)
                             ├─< scope_versions               (append-only; v1 = accepted bid)
                             ├─< contracts ─< contract_versions
                             ├─< change_orders ──► scope_versions (applied_scope_version_id)
                             ├─< invoices, expenses, purchase_orders, project_budgets
                             └─< project_activity             (realtime feed)

subscription_plans ─< feature_entitlements ; ─< subscriptions (org XOR user) ; ─< promotions
credit_accounts (org | user | demo session) ─< credit_transactions ; ─< image_allowances
ai_usage_events ──► credit_transactions (reserve/consume/release)
```

## Key constraints

- `shifts_one_active_per_user` — partial unique index; concurrent clock-ins cannot create two active shifts.
- `time_entries_one_open_per_shift` — exactly one open segment per shift.
- `shifts.client_ref`, `time_entries.client_ref`, `progress_photos.client_ref` — offline idempotency keys.
- `bids_one_accepted_per_project`, `contracts_one_active_per_project`, `subscriptions_one_live_org`.
- `credit_accounts.reserved <= balance`, `balance >= 0` — overdraft is impossible at the row level.
- `credit_transactions.idempotency_key` unique; table append-only.
- `scope_versions` and `audit_events` reject UPDATE/DELETE via trigger.
- Signed `contract_versions` and approved `change_orders` reject edits via trigger.
- `projects` contract values/ownership change only when an RPC sets `bidbro.trusted` for the transaction.

## Authorization model

Helper functions (all `SECURITY DEFINER`, read `auth.uid()`):

| Function | True when |
|---|---|
| `is_platform_admin()` | caller's `users.is_platform_admin` and not disabled |
| `is_org_member(org)` | active membership in an enabled org |
| `has_org_permission(org, perm)` | caller's org role grants `perm` |
| `can_view_project_internal(p)` | contractor side: org has `projects.view_all` **or** caller is a contractor-side project member |
| `is_project_customer(p)` | project owner or customer-side project member |
| `has_project_permission(p, perm)` | internal visibility **and** permission (org role or project role) |
| `can_access_conversation(c)` | explicit membership **and** scope check by conversation kind |

Role → permission mapping is data (`role_permissions`), so admins can tune it without a deploy. Owners: everything. Employees: messaging + AI only, and only assigned projects. Foremen: tasks, issues, report publishing and crew time **on assigned projects**. Homeowners: customer projections only.

### Customer projections

Homeowners never read `issues`, `change_orders`, `daily_reports` or contractor `estimate_items` directly (those rows carry internal cost, notes and margins). They read security-barrier views that filter by `is_project_customer()` and expose safe columns: `customer_issues`, `customer_change_orders`, `customer_daily_reports`, `customer_estimate_items`.

## RPCs (transactional workflows)

`create_organization`, `clock_in`, `transition_shift` (break_start / break_end / switch / clock_out), `request_time_correction`, `decide_time_correction`, `approve_timesheet`, `set_task_status`, `accept_bid`, `propose_change_order`, `decide_change_order`, `decide_decision`, `publish_daily_report`; service-role only: `reserve_credits`, `settle_credits`. Each re-checks authorization, locks rows it changes, and writes `audit_events` and/or `project_activity`. See [API.md](API.md).

## Seed

`scripts/generate-seed.ts` converts the demo dataset to SQL with **relative timestamps** (`date_trunc('day', now()) + interval …`) so the seeded project always looks current. Seeded rows are flagged `is_demo` and tied to a `demo_sessions` row.
