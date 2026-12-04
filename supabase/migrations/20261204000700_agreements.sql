-- Decision ledger, mutual approvals, scope versions, contracts, change orders.
-- Approved records are immutable; changes create new versions.

create table public.decisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  title text not null,
  description text,
  kind text not null default 'scope' check (kind in ('design', 'material', 'scope', 'schedule', 'budget', 'other')),
  cost_delta_cents bigint not null default 0,
  schedule_delta_days integer not null default 0,
  status text not null default 'proposed' check (status in ('proposed', 'approved', 'rejected', 'superseded')),
  source text not null default 'manual' check (source in ('manual', 'ai_extracted')),
  source_message_id uuid references public.messages(id) on delete set null,
  proposed_by uuid references public.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create index decisions_project_idx on public.decisions(project_id, created_at desc);

create table public.decision_approvals (
  id uuid primary key default gen_random_uuid(),
  decision_id uuid not null references public.decisions(id) on delete cascade,
  side text not null check (side in ('contractor', 'customer')),
  user_id uuid not null references public.users(id),
  verdict text not null check (verdict in ('approved', 'rejected')),
  note text,
  created_at timestamptz not null default now(),
  unique (decision_id, side)
);

create table public.scope_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  version integer not null,
  summary text not null,
  scope jsonb not null default '{}'::jsonb,
  contract_value_cents bigint not null check (contract_value_cents >= 0),
  schedule_days integer,
  created_from text not null check (created_from in ('contract', 'change_order', 'decision')),
  source_id uuid,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (project_id, version)
);
create trigger scope_versions_immutable before update or delete on public.scope_versions
  for each row execute function public.prevent_mutation();

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  bid_id uuid references public.bids(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'signed', 'void')),
  current_version integer not null default 1,
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index contracts_one_active_per_project on public.contracts(project_id) where status <> 'void';
create trigger contracts_updated before update on public.contracts for each row execute function public.set_updated_at();

create table public.contract_versions (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id) on delete cascade,
  version integer not null,
  body_md text not null,
  total_cents bigint not null check (total_cents >= 0),
  ai_drafted boolean not null default false,
  legal_review_required boolean not null default true,
  created_by uuid references public.users(id) on delete set null,
  contractor_signed_by uuid references public.users(id),
  contractor_signed_at timestamptz,
  customer_signed_by uuid references public.users(id),
  customer_signed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (contract_id, version)
);

-- A signed version can never be edited.
create or replace function public.protect_signed_contract_version() returns trigger
language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.contractor_signed_at is not null or old.customer_signed_at is not null then
      raise exception 'signed contract versions cannot be deleted' using errcode = '42501';
    end if;
    return old;
  end if;
  if old.contractor_signed_at is not null and old.customer_signed_at is not null then
    raise exception 'fully signed contract versions are immutable' using errcode = '42501';
  end if;
  if (old.contractor_signed_at is not null or old.customer_signed_at is not null)
     and (new.body_md is distinct from old.body_md or new.total_cents is distinct from old.total_cents) then
    raise exception 'terms cannot change after a signature' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger contract_versions_protect before update or delete on public.contract_versions
  for each row execute function public.protect_signed_contract_version();

create table public.change_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  number integer not null,
  issue_id uuid references public.issues(id) on delete set null,
  title text not null,
  description text not null,
  reason text,
  amount_cents bigint not null,                -- may be negative (credit)
  internal_cost_cents bigint,                  -- contractor-only cost basis
  schedule_delta_days integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'proposed', 'approved', 'rejected', 'void')),
  ai_prepared boolean not null default false,
  contractor_approved_by uuid references public.users(id),
  contractor_approved_at timestamptz,
  customer_approved_by uuid references public.users(id),
  customer_approved_at timestamptz,
  rejected_by uuid references public.users(id),
  rejected_at timestamptz,
  rejection_note text,
  applied_scope_version_id uuid references public.scope_versions(id),
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, number)
);
create trigger change_orders_updated before update on public.change_orders for each row execute function public.set_updated_at();

create or replace function public.protect_approved_change_order() returns trigger
language plpgsql as $$
begin
  if old.status = 'approved' and (new.amount_cents is distinct from old.amount_cents
      or new.description is distinct from old.description or new.status is distinct from old.status
      or new.schedule_delta_days is distinct from old.schedule_delta_days) then
    raise exception 'approved change orders are immutable' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger change_orders_protect before update on public.change_orders
  for each row execute function public.protect_approved_change_order();

alter table public.issues
  add constraint issues_change_order_fk foreign key (change_order_id) references public.change_orders(id) on delete set null;
