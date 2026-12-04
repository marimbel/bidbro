# Demo guide

**Story:** Dana Whitfield is remodeling her kitchen in San Leandro with **Oak & Anchor Renovation Co.** (fictional). The project is ~42% complete. Yesterday the crew found water damage under the sink; a change order is waiting for Dana. Everything — people, company, addresses, prices — is fictional; AI, payments and storage are simulated.

Start at `/demo`. The dark bar at the top of every app switches roles, shows workflow progress (7/16 pre-completed) and resets the session. Sessions live in the browser for 24 hours.

## 10-minute connected walkthrough

| # | Role | Where | Do / say |
|---|---|---|---|
| 1–3 | Homeowner | `/home`, `/home/design`, `/home/estimates` | Before/after slider, three design directions, swap cabinets or counters → live cost delta. Itemized estimate with range and labeled (low-confidence demo) pricing source. Point out the four-way cost ladder: **Estimated · Proposed · Mutually approved · Actual paid**. |
| 4–6 | Homeowner → Contractor | `/home/contractors`, `/pro/pipeline`, `/pro/leads` | Two proposals compared; Oak & Anchor's was accepted and became contract v1. On the Pro side: marketplace leads and the drag-and-drop pipeline. |
| 7 | Contractor | `/pro/schedule` | Crew A booked all week. Drag a block onto Ana on Tuesday → conflict with her time off is flagged. |
| 8 | Crew | `/crew` (try a phone-width window) | Tyrell taps **Clock in** — server-timestamped, no location collected. |
| 9 | Crew | `/crew` | Check off "Install upper cabinets". |
| 10 | Crew | `/crew` → Progress photo | Choose any image → compressed, location metadata stripped; toggle "Share with homeowner". Go offline in devtools to see "not synced" handling. |
| 11 | Crew | `/crew/report` | Report an issue (try **Dictate** in Chrome). It stays internal. |
| 12 | Contractor | `/pro/issues` | New issue appears in Kanban. Open it, change status. Open BB-1 to show the linked change order; on a fresh issue, propose a change order. |
| 13 | Contractor | `/pro/change-orders` | CO #1: price, schedule, **internal cost and margin** (contractor-only). Contractor already approved. |
| 14 | Homeowner | `/home` | Approval card shows customer-safe fields only. Click **Approve change**. |
| 15 | Contractor | `/pro/change-orders`, `/pro/projects/…` | Contract value history now has v2 ($54,250); v1 is untouched. Activity feed shows the approval. |
| 16 | Contractor | `/pro/analytics` | Job costing: contract, actual cost (time × burdened rates + expenses), forecast, margin, labor/material variances. |

### Phase 2 additions (2–3 minutes)

- **Pro → Customers → New customer**: add a customer you already work with; copy the secure invite link (expires in 7 days).
- **Pro → Projects → New project** for that customer, open it, **Add task** and assign it to Tyrell. Reassign any task inline from the table.
- **Pro → Schedule**: drag a block to another person/day — it's saved, logged under *Assignment history*, conflicts are flagged, and the employee gets a notification (bell icon). Use **Assign** to add work or time off; hover a block to cancel it.
- **Crew → bell**: Tyrell sees the new task and schedule change. **Crew → More → Fix a time entry** sends a correction to Priya; approve it in **Pro → Time Tracking**.
- **Offline**: in Chrome DevTools set Network → Offline, then Clock in on Crew → the action is queued and marked *not synced*. Go back online → it replays with the original time.

Extras: Ask Bro (top right) answers from demo data with a credit counter; `/pro/reports` generates a daily-report draft that cites its source records and lists what it couldn't confirm; `/pro/time` exports a CSV and approves a correction; `/pro/messages` vs `/home/messages` shows the internal/customer boundary; `/admin` shows plan and AI-pricing controls (illustrative numbers).

## Talking points

- Three apps, one record; each role sees only what it should — enforced by database row-level security, with 26 automated tests.
- AI drafts, people decide: nothing contractual changes without both parties' approval, and history is never overwritten.
- Money is computed to the cent in code, never by a model.

## Demo accounts (seeded database)

| Persona | Email | Role |
|---|---|---|
| Dana Whitfield | dana.whitfield@demo.bidbro.app | Homeowner |
| Marcus Reyes | marcus@oakandanchor.demo | Owner |
| Priya Nair | priya@oakandanchor.demo | Project manager |
| Luis Ortega | luis@oakandanchor.demo | Foreman |
| Hannah Cole / Grace Kim | hannah@ / grace@oakandanchor.demo | Estimator / Office admin |
| Tyrell Brooks, Sam Patel, Ana Morales | tyrell@ / sam@ / ana@oakandanchor.demo | Employees |
| Jordan Lee | jordan@brightlineelectric.demo | Subcontractor |
| Erik Lund | erik@summitridge.demo | Owner of a *different* org (isolation tests) |
| Platform admin | admin@bidbro.demo | Platform admin |

Seeded users have no passwords. In connected mode, demo sign-in should mint sessions server-side for a fresh cloned demo org per visitor (Phase 6).

## Resetting

- Browser demo: **Reset** in the demo bar, or clear site data.
- Database: `./scripts/db-reset.sh --seed` (local) or re-run `supabase/seed.sql` against a demo project.
