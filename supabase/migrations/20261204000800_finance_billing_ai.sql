-- Invoices, expenses, equipment, subscriptions, entitlements, AI metering, credits.

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  number text not null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'partially_paid', 'paid', 'overdue', 'void')),
  amount_cents bigint not null check (amount_cents >= 0),
  paid_cents bigint not null default 0 check (paid_cents >= 0),
  issued_on date,
  due_on date,
  paid_at timestamptz,
  memo text,
  created_at timestamptz not null default now(),
  unique (organization_id, number),
  check (paid_cents <= amount_cents)
);
create index invoices_org_status_idx on public.invoices(organization_id, status);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  category text not null check (category in ('material', 'subcontractor', 'equipment', 'permit', 'disposal', 'transportation', 'overhead', 'other')),
  description text not null,
  vendor text,
  amount_cents bigint not null check (amount_cents >= 0),
  incurred_on date not null,
  receipt_path text,
  purchase_order_id uuid references public.purchase_orders(id) on delete set null,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index expenses_project_idx on public.expenses(project_id, category);

-- Budget lines per project for job costing (estimated cost basis by category).
create table public.project_budgets (
  project_id uuid not null references public.projects(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  category text not null check (category in ('labor', 'material', 'subcontractor', 'equipment', 'permit', 'disposal', 'transportation', 'overhead', 'other')),
  estimated_cents bigint not null check (estimated_cents >= 0),
  estimated_labor_minutes integer,
  projected_remaining_cents bigint,
  primary key (project_id, category)
);

create table public.equipment (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  category text not null,
  serial_number text,
  status text not null default 'available' check (status in ('available', 'assigned', 'maintenance', 'retired')),
  daily_cost_cents integer not null default 0 check (daily_cost_cents >= 0),
  next_service_on date,
  created_at timestamptz not null default now()
);

create table public.equipment_assignments (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references public.equipment(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  assigned_to uuid references public.users(id) on delete set null,
  starts_on date not null,
  ends_on date,
  check (ends_on is null or ends_on >= starts_on)
);

-- ---------------------------------------------------------------------------
-- Subscriptions & entitlements (admin-editable data; no prices in code)
-- ---------------------------------------------------------------------------
create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  audience text not null check (audience in ('home', 'contractor')),
  name text not null,
  price_cents integer not null check (price_cents >= 0),
  billing_interval text not null check (billing_interval in ('month', 'one_time')),
  seats integer,
  active_projects integer,
  monthly_credits integer not null default 0,
  monthly_images integer not null default 0,
  pass_days integer,
  stripe_price_id text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.feature_entitlements (
  plan_id uuid not null references public.subscription_plans(id) on delete cascade,
  feature_key text not null,
  enabled boolean not null default true,
  limit_value integer,
  primary key (plan_id, feature_key)
);

create table public.promotions (
  key text primary key,
  plan_id uuid not null references public.subscription_plans(id),
  name text not null,
  price_cents integer not null check (price_cents >= 0),
  eligibility jsonb not null default '{}'::jsonb,
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  max_redemptions integer,
  redemptions integer not null default 0,
  is_active boolean not null default true
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  user_id uuid references public.users(id) on delete cascade,
  plan_id uuid not null references public.subscription_plans(id),
  project_id uuid references public.projects(id) on delete set null, -- for Project Pass
  status text not null check (status in ('trialing', 'active', 'past_due', 'canceled', 'expired', 'incomplete')),
  promotion_key text references public.promotions(key),
  stripe_customer_id text,
  stripe_subscription_id text unique,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((organization_id is null) <> (user_id is null))
);
create unique index subscriptions_one_live_org on public.subscriptions(organization_id) where status in ('trialing', 'active', 'past_due') and organization_id is not null;

create table public.stripe_webhook_events (
  id text primary key,          -- Stripe event id: the idempotency key
  type text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text
);

-- ---------------------------------------------------------------------------
-- AI metering
-- ---------------------------------------------------------------------------
create table public.ai_model_pricing (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  model text not null,
  input_usd_per_mtok numeric(12,6) not null default 0,
  output_usd_per_mtok numeric(12,6) not null default 0,
  reasoning_usd_per_mtok numeric(12,6),
  usd_per_image numeric(12,6),
  credits_per_usd numeric(12,4) not null default 100, -- 1 Bro Credit ~ $0.01 provider cost (configurable)
  effective_from timestamptz not null default now(),
  is_active boolean not null default true,
  source_note text not null default 'Placeholder — verify against provider pricing page before launch',
  unique (provider, model, effective_from)
);

create table public.ai_usage_events (
  id uuid primary key default gen_random_uuid(),
  request_id text not null unique,
  user_id uuid references public.users(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  demo_session_id uuid references public.demo_sessions(id) on delete cascade,
  feature text not null,
  provider text not null,
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  reasoning_tokens integer,
  image_count integer not null default 0,
  image_resolution text,
  tool_usage jsonb,
  estimated_cost_usd numeric(12,6),
  reported_usage jsonb,
  status text not null default 'reserved' check (status in ('reserved', 'succeeded', 'failed', 'cancelled', 'cached')),
  error text,
  credits_reserved integer not null default 0 check (credits_reserved >= 0),
  credits_consumed integer not null default 0 check (credits_consumed >= 0),
  credits_refunded integer not null default 0 check (credits_refunded >= 0),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index ai_usage_events_org_idx on public.ai_usage_events(organization_id, created_at desc);
create index ai_usage_events_user_idx on public.ai_usage_events(user_id, created_at desc);

-- One balance row per wallet (org or user). Row lock serializes concurrent reservations.
create table public.credit_accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid unique references public.organizations(id) on delete cascade,
  user_id uuid unique references public.users(id) on delete cascade,
  demo_session_id uuid unique references public.demo_sessions(id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  reserved integer not null default 0 check (reserved >= 0),
  daily_spend_limit integer,
  max_concurrent integer not null default 3,
  updated_at timestamptz not null default now(),
  check (reserved <= balance),
  check (num_nonnulls(organization_id, user_id, demo_session_id) = 1)
);

create table public.credit_transactions (
  id bigint generated always as identity primary key,
  account_id uuid not null references public.credit_accounts(id) on delete cascade,
  kind text not null check (kind in ('grant', 'reserve', 'consume', 'release', 'refund', 'adjust', 'expire')),
  amount integer not null,
  idempotency_key text not null unique,
  ai_usage_event_id uuid references public.ai_usage_events(id) on delete set null,
  balance_after integer not null,
  reserved_after integer not null,
  note text,
  actor_id uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index credit_transactions_account_idx on public.credit_transactions(account_id, created_at desc);
create trigger credit_transactions_immutable before update or delete on public.credit_transactions
  for each row execute function public.prevent_mutation();

create table public.image_allowances (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.credit_accounts(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  granted integer not null check (granted >= 0),
  used integer not null default 0 check (used >= 0),
  unique (account_id, period_start),
  check (used <= granted)
);

-- Platform-wide usage limits (editable by platform admins).
create table public.usage_limits (
  key text primary key,
  value integer not null,
  description text not null
);
