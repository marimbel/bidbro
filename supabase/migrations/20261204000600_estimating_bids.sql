-- Pricing sources, price books, materials, estimates, bids, purchase orders.

create table public.pricing_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('commercial_dataset', 'government_wage', 'supplier_catalog', 'municipal_permit', 'contractor_price_book', 'historical', 'demo_seed')),
  provider_key text,                 -- maps to a provider adapter in src/lib/pricing/providers
  geographic_coverage text not null, -- e.g. 'US-CA-Alameda County' or 'US national'
  updated_on date not null,
  confidence text not null check (confidence in ('low', 'medium', 'high')),
  is_demo boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

create table public.price_books (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  is_default boolean not null default false,
  labor_rate_cents integer check (labor_rate_cents >= 0),
  overhead_pct numeric(5,2) not null default 10 check (overhead_pct between 0 and 100),
  profit_pct numeric(5,2) not null default 10 check (profit_pct between 0 and 100),
  contingency_pct numeric(5,2) not null default 5 check (contingency_pct between 0 and 100),
  created_at timestamptz not null default now()
);
create unique index price_books_one_default on public.price_books(organization_id) where is_default;

create table public.price_book_items (
  id uuid primary key default gen_random_uuid(),
  price_book_id uuid not null references public.price_books(id) on delete cascade,
  code text not null,
  description text not null,
  unit text not null,
  unit_cost_cents integer not null check (unit_cost_cents >= 0),
  labor_hours_per_unit numeric(8,3) not null default 0,
  unique (price_book_id, code)
);

create table public.materials (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade, -- null = shared catalog
  sku text,
  name text not null,
  category text not null,
  tier text not null default 'mid' check (tier in ('budget', 'mid', 'premium')),
  unit text not null,
  unit_cost_cents integer not null check (unit_cost_cents >= 0),
  pricing_source_id uuid references public.pricing_sources(id) on delete set null,
  region text,
  image_path text,
  attributes jsonb not null default '{}'::jsonb,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index materials_category_idx on public.materials(category, tier);

create table public.material_selections (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  category text not null,
  material_id uuid not null references public.materials(id),
  quantity numeric(12,3) not null check (quantity > 0),
  status text not null default 'proposed' check (status in ('proposed', 'selected', 'approved', 'replaced')),
  selected_by uuid references public.users(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);
create index material_selections_project_idx on public.material_selections(project_id);

-- Estimates: AI/engine estimates for homeowners (organization_id null) and contractor estimates.
create table public.estimates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  kind text not null check (kind in ('engine', 'contractor')),
  version integer not null default 1,
  status text not null default 'draft' check (status in ('draft', 'final', 'superseded')),
  location_label text,
  subtotal_cents bigint not null default 0,
  overhead_cents bigint not null default 0,
  profit_cents bigint not null default 0,
  contingency_cents bigint not null default 0,
  tax_cents bigint not null default 0,
  total_cents bigint not null default 0,
  low_cents bigint,
  high_cents bigint,
  assumptions jsonb not null default '[]'::jsonb,
  pricing_snapshot jsonb not null default '{}'::jsonb,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (project_id, kind, organization_id, version)
);

create table public.estimate_items (
  id uuid primary key default gen_random_uuid(),
  estimate_id uuid not null references public.estimates(id) on delete cascade,
  category text not null check (category in ('labor', 'material', 'equipment', 'demolition', 'disposal', 'delivery', 'permit', 'inspection', 'subcontractor', 'other')),
  description text not null,
  quantity numeric(12,3) not null check (quantity >= 0),
  unit text not null,
  unit_cost_cents integer not null check (unit_cost_cents >= 0),
  waste_pct numeric(5,2) not null default 0 check (waste_pct between 0 and 100),
  total_cents bigint not null check (total_cents >= 0),
  pricing_source_id uuid references public.pricing_sources(id) on delete set null,
  confidence text check (confidence in ('low', 'medium', 'high')),
  internal_only boolean not null default false, -- e.g. labor cost basis not shown to customers
  sort_order integer not null default 0
);
create index estimate_items_estimate_idx on public.estimate_items(estimate_id);

create table public.bids (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  estimate_id uuid references public.estimates(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'accepted', 'declined', 'withdrawn', 'expired')),
  total_cents bigint not null default 0 check (total_cents >= 0),
  timeline_days integer check (timeline_days > 0),
  start_window text,
  scope_summary text,
  exclusions text,
  warranty_terms text,
  valid_until date,
  submitted_at timestamptz,
  decided_at timestamptz,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index bids_one_accepted_per_project on public.bids(project_id) where status = 'accepted';
create trigger bids_updated before update on public.bids for each row execute function public.set_updated_at();

create table public.bid_items (
  id uuid primary key default gen_random_uuid(),
  bid_id uuid not null references public.bids(id) on delete cascade,
  description text not null,
  quantity numeric(12,3) not null check (quantity >= 0),
  unit text not null,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  total_cents bigint not null check (total_cents >= 0),
  sort_order integer not null default 0
);

create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  number text not null,
  supplier text not null,
  status text not null default 'draft' check (status in ('draft', 'ordered', 'partially_delivered', 'delivered', 'cancelled')),
  total_cents bigint not null default 0 check (total_cents >= 0),
  expected_delivery_at timestamptz,
  delivered_at timestamptz,
  line_items jsonb not null default '[]'::jsonb,
  requested_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (organization_id, number)
);
