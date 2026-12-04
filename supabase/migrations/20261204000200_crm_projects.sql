-- Customers, leads, projects, project membership, job sites.

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null, -- linked homeowner account, if invited
  full_name text not null,
  email text,
  phone text,
  address_line1 text,
  city text,
  region text,
  postal_code text,
  source text not null default 'manual' check (source in ('manual', 'marketplace', 'referral', 'website', 'repeat', 'other')),
  notes text,
  invite_token_hash text unique,
  invite_expires_at timestamptz,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index customers_org_idx on public.customers(organization_id);
create index customers_user_idx on public.customers(user_id);
create trigger customers_updated before update on public.customers
  for each row execute function public.set_updated_at();

-- A project may start homeowner-owned (organization_id null) and later be awarded to a contractor,
-- or be created by a contractor for an existing customer.
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  owner_user_id uuid references public.users(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  code text,
  title text not null check (length(title) between 1 and 200),
  category text not null default 'kitchen'
    check (category in ('kitchen', 'bathroom', 'addition', 'roofing', 'flooring', 'exterior', 'basement', 'whole_home', 'other')),
  description text,
  status text not null default 'planning'
    check (status in ('planning', 'designing', 'estimating', 'bidding', 'contracted', 'scheduled', 'in_progress', 'on_hold', 'punch_list', 'completed', 'cancelled')),
  health text not null default 'on_track' check (health in ('on_track', 'at_risk', 'off_track')),
  address_line1 text,
  city text,
  region text,
  postal_code text,
  dimensions jsonb not null default '{}'::jsonb,
  homeowner_budget_cents bigint check (homeowner_budget_cents >= 0),
  original_contract_cents bigint check (original_contract_cents >= 0),
  current_contract_cents bigint check (current_contract_cents >= 0),
  start_date date,
  target_completion_date date,
  marketplace_visible boolean not null default false,
  is_demo boolean not null default false,
  demo_session_id uuid references public.demo_sessions(id) on delete cascade,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (organization_id is not null or owner_user_id is not null)
);
create index projects_org_idx on public.projects(organization_id, status);
create index projects_owner_idx on public.projects(owner_user_id);
create unique index projects_org_code_uidx on public.projects(organization_id, code) where code is not null;
create trigger projects_updated before update on public.projects
  for each row execute function public.set_updated_at();

create table public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  side text not null check (side in ('contractor', 'customer')),
  role_key text not null references public.roles(key),
  added_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
create index project_members_user_idx on public.project_members(user_id);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade, -- null = open marketplace lead
  customer_id uuid references public.customers(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  stage text not null default 'new_lead'
    check (stage in ('new_lead', 'contacted', 'consultation_scheduled', 'site_inspection', 'estimate_in_preparation', 'proposal_submitted', 'negotiation', 'won', 'lost')),
  source text not null default 'manual' check (source in ('manual', 'marketplace', 'referral', 'website', 'repeat', 'other')),
  project_type text,
  budget_cents bigint check (budget_cents >= 0),
  estimated_value_cents bigint check (estimated_value_cents >= 0),
  probability_pct integer not null default 10 check (probability_pct between 0 and 100),
  next_action text,
  next_action_at timestamptz,
  assigned_to uuid references public.users(id) on delete set null,
  lost_reason text,
  city text,
  region text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index leads_org_stage_idx on public.leads(organization_id, stage);
create index leads_marketplace_idx on public.leads(created_at desc) where organization_id is null;
create trigger leads_updated before update on public.leads
  for each row execute function public.set_updated_at();

create table public.job_sites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  address_line1 text,
  city text,
  region text,
  postal_code text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  geofence_radius_m integer check (geofence_radius_m between 25 and 5000),
  access_notes text,
  created_at timestamptz not null default now()
);
create index job_sites_project_idx on public.job_sites(project_id);

-- ---------------------------------------------------------------------------
-- Project-scoped authorization helpers
-- ---------------------------------------------------------------------------

-- Contractor-side internal access: org-wide viewers, or contractor-side project members.
create or replace function public.can_view_project_internal(p_project uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.projects p
    where p.id = p_project and p.organization_id is not null and (
      public.has_org_permission(p.organization_id, 'projects.view_all')
      or (public.is_org_member(p.organization_id) and exists (
            select 1 from public.project_members pm
            where pm.project_id = p.id and pm.user_id = auth.uid() and pm.side = 'contractor'))
    )
  );
$$;

-- Customer-side access: project owner or customer-side member.
create or replace function public.is_project_customer(p_project uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.projects p
    where p.id = p_project and (
      p.owner_user_id = auth.uid()
      or exists (select 1 from public.project_members pm
                 where pm.project_id = p.id and pm.user_id = auth.uid() and pm.side = 'customer')
    )
  );
$$;

create or replace function public.can_view_project(p_project uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_view_project_internal(p_project) or public.is_project_customer(p_project) or public.is_platform_admin();
$$;

-- Contractor permission evaluated against the project's organization, limited to visible projects.
create or replace function public.has_project_permission(p_project uuid, p_permission text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.projects p
    where p.id = p_project and p.organization_id is not null
      and public.can_view_project_internal(p.id)
      and (public.has_org_permission(p.organization_id, p_permission)
           or exists (select 1 from public.project_members pm
                      join public.role_permissions rp on rp.role_key = pm.role_key
                      where pm.project_id = p.id and pm.user_id = auth.uid()
                        and pm.side = 'contractor' and rp.permission_key = p_permission))
  );
$$;

create or replace function public.project_org(p_project uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select organization_id from public.projects where id = p_project;
$$;

grant execute on function public.can_view_project_internal, public.is_project_customer, public.can_view_project,
  public.has_project_permission, public.project_org to authenticated;
