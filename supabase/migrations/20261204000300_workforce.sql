-- Crews, scheduling, tasks, shifts and time tracking.

create table public.crews (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  trade text,
  color text not null default '#64849D',
  created_at timestamptz not null default now(),
  unique (organization_id, name)
);

create table public.crew_members (
  crew_id uuid not null references public.crews(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  is_lead boolean not null default false,
  primary key (crew_id, user_id)
);
create index crew_members_user_idx on public.crew_members(user_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  job_site_id uuid references public.job_sites(id) on delete set null,
  title text not null,
  description text,
  instructions text,
  phase text not null default 'general',
  trade text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'blocked', 'done', 'cancelled')),
  assigned_to uuid references public.users(id) on delete set null,
  crew_id uuid references public.crews(id) on delete set null,
  scheduled_date date,
  estimated_hours numeric(6,2) check (estimated_hours >= 0),
  sort_order integer not null default 0,
  customer_visible boolean not null default false,
  completed_at timestamptz,
  completed_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tasks_project_idx on public.tasks(project_id, status);
create index tasks_assignee_idx on public.tasks(assigned_to, scheduled_date);
create trigger tasks_updated before update on public.tasks
  for each row execute function public.set_updated_at();

create table public.task_events (
  id bigint generated always as identity primary key,
  task_id uuid not null references public.tasks(id) on delete cascade,
  actor_id uuid references public.users(id) on delete set null,
  event text not null check (event in ('created', 'status_changed', 'assigned', 'commented', 'checklist_completed')),
  from_status text,
  to_status text,
  note text,
  created_at timestamptz not null default now()
);
create index task_events_task_idx on public.task_events(task_id, created_at);

-- Schedule blocks: a person or a whole crew on a project/job site for a time window.
create table public.crew_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  job_site_id uuid references public.job_sites(id) on delete set null,
  crew_id uuid references public.crews(id) on delete cascade,
  user_id uuid references public.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  kind text not null default 'work' check (kind in ('work', 'inspection', 'delivery', 'time_off')),
  status text not null default 'scheduled' check (status in ('scheduled', 'confirmed', 'cancelled', 'completed')),
  notes text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (crew_id is not null or user_id is not null)
);
create index crew_assignments_org_time_idx on public.crew_assignments(organization_id, starts_at);
create index crew_assignments_user_idx on public.crew_assignments(user_id, starts_at);
create trigger crew_assignments_updated before update on public.crew_assignments
  for each row execute function public.set_updated_at();

-- A shift is one continuous on-the-clock period. Exactly one active shift per user.
create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'completed', 'voided')),
  started_at timestamptz not null default now(),       -- authoritative server time
  ended_at timestamptz,
  client_started_at timestamptz,                       -- device time, informational only
  client_ref uuid not null unique,                     -- offline idempotency key
  location_verified boolean,
  created_at timestamptz not null default now(),
  check (ended_at is null or ended_at >= started_at),
  check ((status = 'active') = (ended_at is null) or status = 'voided')
);
create unique index shifts_one_active_per_user on public.shifts(user_id) where status = 'active';
create index shifts_org_started_idx on public.shifts(organization_id, started_at desc);

-- Segments within a shift: work on a project/task, or a break. Job switching closes one segment and opens another.
create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  shift_id uuid not null references public.shifts(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  job_site_id uuid references public.job_sites(id) on delete set null,
  task_id uuid references public.tasks(id) on delete set null,
  kind text not null check (kind in ('work', 'break')),
  started_at timestamptz not null,
  ended_at timestamptz,
  source text not null default 'live' check (source in ('live', 'offline_sync', 'manual_correction')),
  client_ref uuid unique,
  created_at timestamptz not null default now(),
  check (ended_at is null or ended_at >= started_at),
  check (kind = 'break' or project_id is not null)
);
create unique index time_entries_one_open_per_shift on public.time_entries(shift_id) where ended_at is null;
create index time_entries_user_time_idx on public.time_entries(user_id, started_at);
create index time_entries_project_idx on public.time_entries(project_id, started_at);

-- Corrections never edit entries in place without a record. Approved corrections are applied by RPC.
create table public.time_entry_corrections (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  time_entry_id uuid references public.time_entries(id) on delete set null,
  user_id uuid not null references public.users(id) on delete cascade,       -- whose time
  requested_by uuid not null references public.users(id) on delete set null,
  reason text not null check (length(reason) >= 3),
  original_values jsonb,
  revised_values jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  decided_by uuid references public.users(id) on delete set null,
  decided_at timestamptz,
  decision_note text,
  created_at timestamptz not null default now()
);
create index time_entry_corrections_org_idx on public.time_entry_corrections(organization_id, status);

create table public.timesheet_approvals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'reopened')),
  total_minutes integer not null default 0 check (total_minutes >= 0),
  overtime_minutes integer not null default 0 check (overtime_minutes >= 0),
  decided_by uuid references public.users(id) on delete set null,
  decided_at timestamptz,
  notes text,
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (organization_id, user_id, week_start)
);
