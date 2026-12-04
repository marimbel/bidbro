# Deployment

Nothing in this repo provisions paid infrastructure or enables live payments. Every step below is manual and opt-in.

## 1. Local development

```bash
npm install
cp .env.example .env.local   # leave blank for demo mode
npm run dev
```

### Local Postgres for migrations and RLS tests

Requires Postgres 16 binaries.

```bash
mkdir -p /tmp/pg && initdb -D /tmp/pg/data -A trust
pg_ctl -D /tmp/pg/data -o "-p 54329 -k /tmp/pg" -l /tmp/pg/log start
./scripts/db-reset.sh --seed
npm run test:db
```

`supabase/tests/supabase_shim.sql` emulates Supabase's `auth.uid()`, `auth.users` and `anon`/`authenticated`/`service_role` roles. It is **not** applied to Supabase. Alternatively use the Supabase CLI (`supabase start`, `supabase db reset`), which applies `supabase/migrations` and `supabase/seed.sql` natively.

## 2. Supabase project

1. Create a project (Free tier works for evaluation; Pro recommended for anything public — Free projects pause after a week of inactivity).
2. Apply migrations in order: `supabase link --project-ref <ref>` then `supabase db push`, or paste each file in the SQL editor.
3. Optionally load demo data: run `supabase/seed.sql` (creates `auth.users` rows without passwords).
4. **Auth**: enable Email (magic link). Site URL = your Vercel URL; redirect URL `https://<domain>/auth/callback`.
5. **Storage**: the `…1000` migration creates private buckets `project-photos`, `project-documents`, `voice-notes` and path-based policies (`{org_id}/{project_id}/…`). Verify they exist.
6. **Realtime**: the migration adds tables to `supabase_realtime`. Confirm under Database → Replication.
7. Copy the project URL, anon key and service-role key into Vercel env vars. Never expose the service-role key to the client.

## 3. AI providers

- Demo: `AI_PROVIDER=mock` (default) — no external calls.
- Gemini: set `AI_PROVIDER=gemini`, `GEMINI_API_KEY`, and model IDs `AI_MODEL_LITE`, `AI_MODEL_STANDARD`, `AI_MODEL_PRO`, `AI_MODEL_IMAGE` from Google's current model list. Update `ai_model_pricing` rows to match current prices (see AI_COSTS.md). Lower `usage_limits.ai.platform_daily_usd_cap` for demos.

## 4. Stripe (test mode only)

1. Create products/prices in **test mode** matching `subscription_plans`; put price ids in `subscription_plans.stripe_price_id`.
2. Add webhook endpoint `https://<domain>/api/stripe/webhook` for `customer.subscription.*`; set `STRIPE_WEBHOOK_SECRET`.
3. Set `STRIPE_SECRET_KEY=sk_test_…`. The webhook refuses non-test keys unless `STRIPE_ALLOW_LIVE=true` — **do not set this without explicit approval.**
4. Local testing: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

Checkout session creation is Phase 5.

## 5. GitHub Pages (public static demo)

Live: https://marimbel.github.io/bidbro/

- `npm run build:pages` exports a static site to `out/` with base path `/bidbro` (override with `PAGES_BASE_PATH`). It builds a copy of the project without server-only files (API routes, auth callback, middleware), which static export can't include.
- `.github/workflows/ci-pages.yml` runs on every push to `main`: typecheck → lint → unit tests → DB tests (migrations + RLS against a `postgres:16` service) → static build → browser tests against the built site (workflow, Phase 2, accessibility) → deploy with `actions/deploy-pages`.
- One-time repo setting: **Settings → Pages → Source: GitHub Actions**.
- **Custom domain** (optional — add a `CNAME` file only after you own the domain): when a `CNAME` file exists the workflow builds with base path `""` (site at the domain root) and copies `CNAME` into the artifact; without it the site builds under `/<repo>`. DNS must point at GitHub Pages: apex `A` records 185.199.108.153, .109.153, .110.153, .111.153 (and/or `AAAA` 2606:50c0:8000::153 … 8003::153), plus `www` `CNAME` → `marimbel.github.io`. Then enable **Enforce HTTPS** once the certificate is issued.
- What differs from Vercel: demo entry and session guard run client-side; Ask Bro uses the in-browser demo model with the same quota/rate limit; marketing forms validate but don't send; magic-link sign-in returns to `/bidbro/pro/` (if Supabase keys are baked in at build time).

## 6. Vercel

1. Import the GitHub repo; framework preset Next.js; Node 20+.
2. Add env vars from `.env.example` for Production and Preview.
3. Deploy. The app works in demo mode even before Supabase keys are added.
4. Use Vercel Pro for a public commercial demo (Hobby is for non-commercial use).

## Environment variables

See `.env.example`. Required for connected mode: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.

## Backups

Supabase Pro: daily backups, 7-day retention. Point-in-time recovery is a paid add-on. Before launch: schedule a restore drill into a scratch project and document RPO/RTO.

## Monthly cost assumptions

See [AI_COSTS.md](AI_COSTS.md#monthly-operating-cost-assumptions-demo--early-pilot): roughly **$50–$100/month** for the demo phase (Supabase Pro $25 + Vercel Pro $20 + capped AI + domain).

## Known limitations & unimplemented integrations

See [ROADMAP.md](ROADMAP.md#known-limitations).
