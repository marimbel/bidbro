-- BidBro core tenancy: organizations, users, roles, permissions, membership, audit.
-- Targets Supabase Postgres (auth.users, auth.uid()). Money is always integer cents.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Utility
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Demo sessions isolate public demo users from production rows.
create table public.demo_sessions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  ai_credit_quota integer not null default 25 check (ai_credit_quota >= 0),
  image_quota integer not null default 0 check (image_quota >= 0),
  reset_count integer not null default 0
);

-- ---------------------------------------------------------------------------
-- Organizations & users
-- ---------------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,64}$'),
  kind text not null default 'contractor' check (kind in ('contractor', 'platform')),
  phone text,
  email text,
  address_line1 text,
  city text,
  region text,
  postal_code text,
  country text not null default 'US',
  license_number text,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'pending', 'verified', 'rejected')),
  trades text[] not null default '{}',
  is_demo boolean not null default false,
  demo_session_id uuid references public.demo_sessions(id) on delete cascade,
  disabled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger organizations_updated before update on public.organizations
  for each row execute function public.set_updated_at();

-- Public profile row per auth user.
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text,
  avatar_path text,
  locale text not null default 'en-US',
  timezone text not null default 'America/Los_Angeles',
  account_type text not null default 'homeowner' check (account_type in ('homeowner', 'contractor', 'platform')),
  is_platform_admin boolean not null default false,
  is_demo boolean not null default false,
  demo_session_id uuid references public.demo_sessions(id) on delete cascade,
  disabled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger users_updated before update on public.users
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Roles & permissions (data, not code, so admins can tune without deploys)
-- ---------------------------------------------------------------------------
create table public.roles (
  key text primary key,
  name text not null,
  scope text not null check (scope in ('organization', 'project', 'platform')),
  description text not null default '',
  rank integer not null default 0
);

create table public.permissions (
  key text primary key,
  description text not null
);

create table public.role_permissions (
  role_key text not null references public.roles(key) on delete cascade,
  permission_key text not null references public.permissions(key) on delete cascade,
  primary key (role_key, permission_key)
);

create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  role_key text not null references public.roles(key),
  title text,
  trades text[] not null default '{}',
  status text not null default 'active' check (status in ('invited', 'active', 'suspended', 'removed')),
  location_verification_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);
create index organization_members_user_idx on public.organization_members(user_id) where status = 'active';
create trigger organization_members_updated before update on public.organization_members
  for each row execute function public.set_updated_at();

-- Compensation kept in its own table so RLS can restrict it independently of membership.
create table public.member_pay_rates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  member_id uuid not null references public.organization_members(id) on delete cascade,
  hourly_rate_cents integer not null check (hourly_rate_cents >= 0),
  burden_pct numeric(5,2) not null default 0 check (burden_pct between 0 and 200),
  billable_rate_cents integer check (billable_rate_cents >= 0),
  effective_from date not null default current_date,
  created_at timestamptz not null default now(),
  unique (member_id, effective_from)
);

-- ---------------------------------------------------------------------------
-- Audit log (append-only; written by triggers and SECURITY DEFINER functions)
-- ---------------------------------------------------------------------------
create table public.audit_events (
  id bigint generated always as identity primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  project_id uuid,
  actor_id uuid references public.users(id) on delete set null,
  actor_kind text not null default 'user' check (actor_kind in ('user', 'system', 'ai', 'webhook', 'platform_admin')),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  reason text,
  created_at timestamptz not null default now()
);
create index audit_events_org_idx on public.audit_events(organization_id, created_at desc);
create index audit_events_entity_idx on public.audit_events(entity_type, entity_id);

create or replace function public.prevent_mutation() returns trigger
language plpgsql as $$
begin
  raise exception '% is append-only', tg_table_name using errcode = '42501';
end $$;
create trigger audit_events_immutable before update or delete on public.audit_events
  for each row execute function public.prevent_mutation();

create or replace function public.write_audit(
  p_org uuid, p_project uuid, p_action text, p_entity_type text, p_entity_id uuid,
  p_before jsonb default null, p_after jsonb default null, p_reason text default null,
  p_actor_kind text default 'user'
) returns void
language sql security definer set search_path = public as $$
  insert into public.audit_events(organization_id, project_id, actor_id, actor_kind, action, entity_type, entity_id, before, after, reason)
  values (p_org, p_project, auth.uid(), p_actor_kind, p_action, p_entity_type, p_entity_id, p_before, p_after, p_reason);
$$;
revoke all on function public.write_audit from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Authorization helpers. SECURITY DEFINER so policies can call them without
-- recursive RLS evaluation. All read auth.uid(); none trust client input.
-- ---------------------------------------------------------------------------
create or replace function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_platform_admin and disabled_at is null from public.users where id = auth.uid()), false);
$$;

create or replace function public.is_org_member(p_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    where m.organization_id = p_org and m.user_id = auth.uid()
      and m.status = 'active' and o.disabled_at is null
  );
$$;

create or replace function public.has_org_permission(p_org uuid, p_permission text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    join public.role_permissions rp on rp.role_key = m.role_key
    where m.organization_id = p_org and m.user_id = auth.uid()
      and m.status = 'active' and o.disabled_at is null
      and rp.permission_key = p_permission
  );
$$;

create or replace function public.current_org_role(p_org uuid) returns text
language sql stable security definer set search_path = public as $$
  select role_key from public.organization_members
  where organization_id = p_org and user_id = auth.uid() and status = 'active';
$$;

grant execute on function public.is_platform_admin, public.is_org_member, public.has_org_permission, public.current_org_role
  to authenticated;
