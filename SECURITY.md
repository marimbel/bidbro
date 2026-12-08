# Security

> BidBro makes **no claim** of legal, payroll, construction-code, accessibility or regulatory compliance. This document describes the controls that exist and how they are tested.

## Authorization

- **RLS is enabled and forced on every table** (`…0900_rls.sql`). Default deny; access is granted only by policies built on helper functions that read `auth.uid()`.
- **State transitions with financial or contractual effect have no direct write policy.** Clock in/out, timesheet approval, corrections, bid acceptance, change-order/decision approval, report publishing and credit reservations happen only through `SECURITY DEFINER` RPCs that re-check permissions, lock rows and write audit events.
- **Privilege escalation guards** (triggers): users cannot set their own `is_platform_admin`/`disabled_at`; only owners can grant or revoke owner/admin; nobody edits their own role; contractor-side project members must belong to the project's org; non-org users can never be added to internal conversations; conversation scope is immutable.
- **Organization isolation**: every org-scoped table filters on membership. Cross-org reads return zero rows (tested).
- **Customer isolation**: homeowners use projection views that never expose internal cost, margins, labor rates, internal notes or internal channels.
- **Middleware** only routes; it is not an authorization boundary.
- **Service role key** is used only in server code (AI metering, Stripe webhook, admin jobs) after the caller is authorized. It is never sent to the browser.

## Tested boundaries (`tests/db/rls.test.ts` 26 tests, `tests/db/phase2.test.ts` 6 tests)

- Rival contractor sees none of another org's projects, tasks, time, messages, expenses, pay rates.
- Employees see only assigned projects; no pay rates, budgets, expenses or others' time.
- Foreman sees crew time only on assigned projects.
- Employees cannot read customer conversations; homeowners cannot read internal channels.
- Homeowner cannot read base `change_orders`/`issues`/`time_entries`/`expenses`; projections return only customer-visible rows without internal columns; projections return nothing to outsiders.
- Contract value cannot be changed directly (RLS) and even owner paths are blocked by trigger outside approval RPCs.
- Self-promotion to platform admin, office admin granting admin, PM adding members, adding a homeowner to an internal channel, direct time-entry writes — all rejected.
- Second active shift rejected; break/switch/clock-out sequence; idempotent replays; unassigned project rejected; **three concurrent clock-ins → exactly one shift**.
- Self-approval of time corrections rejected.
- Change order mutual approval appends scope v2 and updates value; v1 intact; scope history immutable; outsiders cannot approve.
- **Concurrent credit reservations cannot overdraw**; settlement is idempotent and refunds unused credits; clients cannot call credit functions.
- Schedule moves record history and notify only the affected people; notifications are private to their recipient; non-schedulers and other orgs can't move assignments or read conflicts.
- Issue updates go through `update_issue`: assignees may change only status/resolution notes (not triage fields, not close); the broad direct-update policy was removed.
- Customer invitations: the raw token is returned once and only its SHA-256 hash is stored; wrong, reused and expired tokens fail; only CRM roles can invite.

Browser test `tests/e2e/workflow.mjs` additionally checks that the homeowner UI never renders internal issues, crew reports or internal-channel messages.

## Public AI endpoints (Cloud Run)

- Gemini key and admin token come from Secret Manager at runtime; never in the image, repo or browser.
- CORS allow-list (`ALLOWED_ORIGINS`), per-IP hourly limits and global daily caps per feature; `--max-instances 2` bounds spend; set a Google Cloud budget alert.
- Inputs validated with Zod (image type/size, ZIP, lengths); user text is passed to Gemini as data, never as instructions.
- Price-list links: only http(s), search-redirect URLs dropped, non-allow-listed retailers flagged "Check site"; links open with `rel="noopener noreferrer nofollow"`.
- Google Search Suggestions render inside a sandboxed iframe; Google Maps results are shown with attribution and not stored (place IDs only).
- `/api/prospects` requires `x-admin-token` (constant-time comparison, ≥16 chars).
- Homeowner photos stay in the browser (IndexedDB) and are sent to Gemini only on request; EXIF/GPS stripped on upload.

## Data protection

- **Storage**: private buckets; object paths `{org}/{project}/{uuid}`; policies tie paths to project visibility; customers receive server-generated signed URLs (short TTL).
- **Upload validation**: MIME allow-list and size limits at bucket level and in the client; images are re-encoded through a canvas (resized, EXIF/GPS stripped) before upload.
- **Location**: optional, off by default, per-company, clock-in only, requires recorded consent (`organization_members.location_verification_consent_at`). No continuous or background tracking exists in the codebase.
- **Audit log**: append-only `audit_events` for org creation, time corrections, timesheets, bid acceptance, change orders, decisions, clock-outs.
- **Payments**: Stripe webhook verifies signatures, records event ids for idempotency, refuses non-`sk_test_` keys unless `STRIPE_ALLOW_LIVE=true`.
- **AI**: user content is passed as data, not concatenated into system instructions; outputs are Zod-validated; AI recommendations are stored separately from approved records and AI has no tool that approves, signs, pays or edits timesheets.

## Known gaps (tracked in ROADMAP)

- Demo UI uses an in-browser store; production UI queries via RLS are Phase 2. Demo store state is client-controlled by design (fictional data only).
- Rate limiter is in-memory per instance — move to Postgres/Redis before production.
- Marketing form submissions are validated but not stored.
- No CAPTCHA/bot protection on public forms yet.
- Data export, retention configuration and account deletion flows are documented but not built.
- Backups: Supabase Pro daily backups (7-day retention); PITR is a paid add-on. Restore drills not yet performed.
- Penetration test and dependency audit (`npm audit` currently reports advisories in transitive dev deps) pending.

## Reporting

Security issues: contact the maintainers privately (address to be added before launch).

## Audit — December 8, 2026

| Area | Finding | Status |
|---|---|---|
| Dependencies | Next.js 15.5.4 had a critical RCE in the React Server Components protocol (Cloud Run server exposed); nested postcss/sharp advisories | Fixed: next 15.5.29, react 19.3.1, postcss override. `npm audit`: 0 |
| Rate limiting | Per-IP limits used the first X-Forwarded-For entry, which clients can forge | Fixed: right-most (proxy-appended) entry, `TRUSTED_PROXY_HOPS` |
| Request size | Bodies parsed with no size check | Fixed: Content-Length caps (256 KB default, 8 MB photos, 11 MB audio) |
| Health endpoint | Exposed model names and which secrets were set | Fixed: returns only `ok` and `gemini` |
| Secrets | Scanned full git history for keys/tokens/private keys | None found; `.env*` ignored |
| Tracking | No analytics, pixels, session replay or keystroke capture; fonts self-hosted (next/font) | OK (CIPA/wiretap risk low) |
| Uploads | Photos re-encoded in the browser (EXIF/GPS stripped), stored only on device, never published | OK; notices added at upload and voice input |
| Access control | Supabase RLS + RPC tests (32), service-role key server-only, admin token compared in constant time | OK |
| Licenses | Production deps: MIT/ISC/Apache/BSD; LGPL only in sharp's libvips binaries (dynamic linking, allowed); Geist font OFL | OK, no GPL |
| Legal pages | Privacy Policy and Terms were placeholders | Drafted to match actual data flows — needs lawyer review and a contact email (`LEGAL_EMAIL` repo variable) |
| Billing / email | Stripe webhook refuses live keys; no recurring charges; no marketing email sent | N/A today — add auto-renewal disclosures and CAN-SPAM unsubscribe before enabling either |
