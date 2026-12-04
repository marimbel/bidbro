# AI architecture & cost model

> **Beta update:** the live features call Gemini from the Cloud Run server: image editing (`gemini-nano-banana-2.1`, ~$0.034 per 1K image per Google's Oct 2026 pricing), Google-Search-grounded price lists and Google-Maps-grounded local search (text model, plus any grounding charges), intake and transcription (lite model). Daily caps default to 100 redesigns site-wide. Generating all 27 Inspiration images once costs roughly $1. Verify current prices on Google's pricing page; the per-plan analysis below predates the beta.

## Design

- **Provider-agnostic layer** (`src/lib/ai/`): features declare a *tier* (`lite`, `standard`, `pro`, `image`), a Zod input/output schema, a max credit reservation and token cap. Providers implement one interface (`generateJSON`). Model IDs come from env (`AI_MODEL_LITE`, …); provider from `AI_PROVIDER` (`mock` | `gemini`; Claude adapter slot reserved).
- **One call per simple operation.** No multi-agent chains for classification, summaries or Q&A.
- **Deterministic code for authority.** Time, money, permissions, schedule conflicts, approval transitions never depend on model output. The daily-report draft in the demo is assembled deterministically from records with source ids; an AI pass may only rephrase and must cite `refs` (schema requires ≥1 per statement) and list unconfirmed items under `gaps`.
- **Untrusted input handling.** User text, documents and images are passed as a JSON *data* block, never spliced into system instructions. Output must validate or the request fails and credits are released.
- **Separation of recommendations and records.** AI output is shown as a suggestion or saved as a draft (`daily_reports.status='draft'`, `decisions.source='ai_extracted'`, `change_orders.ai_prepared`). Approval always requires a person with the right permission through an RPC.

## Feature → model tier (recommended)

| Feature | Tier | Suggested model family | Typical tokens (in/out) | Reserve |
|---|---|---|---|---|
| Ask Bro Q&A, missing-info prompts | lite | Gemini Flash-Lite | 1.5k / 300 | 2 credits |
| Issue classification, voice-note cleanup, translation, conversation summary | lite | Flash-Lite | 1k / 200 | 1 |
| Daily report draft, estimate review, bid comparison, decision extraction | standard | Gemini Flash | 8k / 1.2k | 6 |
| Agreement / change-order drafting, project planning, property analysis | pro | Gemini Pro (or Claude) | 15k / 3k | 15 |
| Renovation visualization | image | Gemini image model ("Nano Banana" family) | 1 image ~1K px | image allowance |

Long conversations are summarized into a running summary instead of resending full history (Phase 3). Reusable results (e.g. material comparisons for the same inputs) are cacheable by input hash within an org.

## Metering & credits

Per request (`ai_usage_events`): user, org, project, demo session, feature, provider, model, input/output/reasoning tokens, image count/resolution, tool usage, estimated cost, provider-reported usage, request id, status, timestamps, credits reserved/consumed/refunded.

Flow: insert usage event → `reserve_credits` (row lock on wallet; checks balance − reserved, concurrency limit, daily spend cap; idempotency key) → provider call → validate → `settle_credits` (consume actual ≤ reserved, release the rest; idempotent). Failures release everything. Tests prove concurrent reservations cannot overdraw.

Controls: per-user and per-org rate limits, monthly allowances (plan credits/images), per-account daily cap, concurrent generation cap, platform-wide daily USD hard stop (`usage_limits.ai.platform_daily_usd_cap`), admin-editable model pricing (`ai_model_pricing`). Public demo: mock provider, 25 credits per demo session, live image generation off; pre-generated images are served instead.

**1 Bro Credit ≈ $0.01 of provider cost** (configurable `credits_per_usd`), minimum 1 credit per request.

## Provider price assumptions (placeholders — verify before launch)

Seeded in `ai_model_pricing` from public Gemini API pricing seen in Dec 2026. Model lineups and prices change frequently; Flash pricing is noted as introductory through Dec 31, 2026.

| Logical model | Input $/M tok | Output $/M tok | Per image |
|---|---|---|---|
| gemini flash-lite | 0.25 | 1.50 | — |
| gemini flash | 0.75 | 3.75 | — |
| gemini pro (≤200K ctx) | 2.00 | 12.00 | — |
| gemini image | — | — | ~$0.067 (assumed) |

### Unit costs

| Operation | Est. provider cost | Credits charged |
|---|---|---|
| Ask Bro answer (lite) | ~$0.0008 | 1 |
| Issue classification (lite) | ~$0.0006 | 1 |
| Daily report draft (flash) | ~$0.011 | 2 |
| Agreement draft (pro) | ~$0.066 | 7 |
| Renovation image | ~$0.067 | from image allowance |

### Worst-case AI cost per plan (every allowance fully used)

| Plan | Price | Credits | Images | Max AI cost | Gross after AI |
|---|---|---|---|---|---|
| Home Free | $0 | 0 | 3 (one-time intro) | ~$0.20 | −$0.20 |
| Home Plus | $14.99 | 100 | 30 | ~$1.00 + $2.01 = $3.01 | ~$11.98 |
| Home Project Pass | $39 one-time | 200 | 60 | ~$2.00 + $4.02 = $6.02 | ~$32.98 |
| Contractor Starter | $29 | 150 | 10 | ~$1.50 + $0.67 = $2.17 | ~$26.83 |
| Contractor Professional | $79 ($39 founding) | 500 | 40 | ~$5.00 + $2.68 = $7.68 | ~$71 ($31) |
| Contractor Business | $179 | 1,500 | 100 | ~$15.00 + $6.70 = $21.70 | ~$157 |

Before payment processing fees (check Stripe's current pricing), infrastructure and support. Average usage is typically far below allowance; the worst case is shown so plan limits are safe.

## Monthly operating cost assumptions (demo / early pilot)

| Item | Assumption | Monthly |
|---|---|---|
| Supabase Pro | $25 plan, includes $10 compute credit (1 Micro project) | $25 |
| Vercel Pro | $20 platform fee incl. $20 usage credit (Hobby is non-commercial) | $20 |
| Domain + email (transactional) | domain ~$15/yr; free tier email to start | $1–$20 |
| AI — public demo | mock provider; live AI only for signed-in testers, capped | $0–$30 |
| AI — 20 pilot contractors + 100 homeowners | typical (not worst-case) usage | ~$40–$120 |
| Stripe | test mode: $0; live: per-transaction fees | — |
| **Total (demo)** | | **~$50–$100** |

Set the platform daily AI cap to ~$5 during the demo period (default seed: $50).
