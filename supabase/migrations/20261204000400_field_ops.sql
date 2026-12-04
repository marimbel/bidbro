-- Daily reports, progress photos, issues.

create table public.daily_reports (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  report_date date not null,
  status text not null default 'draft' check (status in ('draft', 'in_review', 'published')),
  author_id uuid references public.users(id) on delete set null,
  ai_generated boolean not null default false,
  summary text,
  content jsonb not null default '{}'::jsonb,       -- structured sections (crew, hours, tasks, materials, weather, safety, delays, next steps)
  source_refs jsonb not null default '[]'::jsonb,   -- [{type:'time_entry'|'task'|'issue'|'photo', id}] backing every statement
  customer_visible boolean not null default false,
  customer_summary text,                            -- separately authored customer-facing text; never internal notes
  published_by uuid references public.users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or published_by is not null)
);
create index daily_reports_project_idx on public.daily_reports(project_id, report_date desc);
create trigger daily_reports_updated before update on public.daily_reports
  for each row execute function public.set_updated_at();

create table public.issues (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  number integer not null,
  job_site_id uuid references public.job_sites(id) on delete set null,
  location text,
  title text not null check (length(title) between 3 and 200),
  description text,
  category text not null default 'other'
    check (category in ('safety', 'quality', 'design', 'material', 'schedule', 'site_condition', 'damage', 'inspection', 'other')),
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high', 'critical')),
  priority text not null default 'p3' check (priority in ('p1', 'p2', 'p3', 'p4')),
  status text not null default 'open'
    check (status in ('open', 'assigned', 'in_progress', 'blocked', 'awaiting_review', 'resolved', 'closed')),
  reporter_id uuid references public.users(id) on delete set null,
  assignee_id uuid references public.users(id) on delete set null,
  cost_impact_cents bigint not null default 0,
  schedule_impact_days integer not null default 0,
  resolution_notes text,
  customer_visible boolean not null default false,
  change_order_id uuid,  -- FK added after change_orders exists
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (project_id, number)
);
create index issues_org_status_idx on public.issues(organization_id, status);
create trigger issues_updated before update on public.issues
  for each row execute function public.set_updated_at();

-- Per-project sequential issue numbers (BB-<n>).
create or replace function public.assign_issue_number() returns trigger
language plpgsql as $$
begin
  if new.number is null then
    perform pg_advisory_xact_lock(hashtext('issue:' || new.project_id::text));
    select coalesce(max(number), 0) + 1 into new.number from public.issues where project_id = new.project_id;
  end if;
  return new;
end $$;
create trigger issues_number before insert on public.issues
  for each row execute function public.assign_issue_number();

create table public.issue_events (
  id bigint generated always as identity primary key,
  issue_id uuid not null references public.issues(id) on delete cascade,
  actor_id uuid references public.users(id) on delete set null,
  kind text not null check (kind in ('created', 'comment', 'status_change', 'assignment', 'attachment', 'visibility_change', 'change_order_linked')),
  body text,
  mentions uuid[] not null default '{}',
  from_value text,
  to_value text,
  created_at timestamptz not null default now()
);
create index issue_events_issue_idx on public.issue_events(issue_id, created_at);

-- Status history is captured by trigger so it can't be skipped by any client path.
create or replace function public.log_issue_changes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.issue_events(issue_id, actor_id, kind, to_value) values (new.id, auth.uid(), 'created', new.status);
  else
    if new.status is distinct from old.status then
      insert into public.issue_events(issue_id, actor_id, kind, from_value, to_value) values (new.id, auth.uid(), 'status_change', old.status, new.status);
      if new.status in ('resolved', 'closed') and new.resolved_at is null then
        new.resolved_at := now();
      end if;
    end if;
    if new.assignee_id is distinct from old.assignee_id then
      insert into public.issue_events(issue_id, actor_id, kind, from_value, to_value) values (new.id, auth.uid(), 'assignment', old.assignee_id::text, new.assignee_id::text);
    end if;
    if new.customer_visible is distinct from old.customer_visible then
      insert into public.issue_events(issue_id, actor_id, kind, from_value, to_value) values (new.id, auth.uid(), 'visibility_change', old.customer_visible::text, new.customer_visible::text);
    end if;
  end if;
  return new;
end $$;
create trigger issues_history_ins after insert on public.issues for each row execute function public.log_issue_changes();
create trigger issues_history_upd before update on public.issues for each row execute function public.log_issue_changes();

create table public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  job_site_id uuid references public.job_sites(id) on delete set null,
  task_id uuid references public.tasks(id) on delete set null,
  issue_id uuid references public.issues(id) on delete set null,
  daily_report_id uuid references public.daily_reports(id) on delete set null,
  phase text,
  milestone text,
  kind text not null default 'progress' check (kind in ('progress', 'before', 'after', 'issue', 'inspection', 'delivery')),
  storage_path text not null,        -- private bucket, original (EXIF-stripped)
  display_path text,
  thumb_path text,
  width integer,
  height integer,
  caption text,
  annotations jsonb not null default '[]'::jsonb,
  ai_description text,               -- descriptive only; never a certification
  taken_at timestamptz,
  uploaded_by uuid references public.users(id) on delete set null,
  customer_visible boolean not null default false,
  client_ref uuid unique,            -- offline upload dedupe
  created_at timestamptz not null default now()
);
create index progress_photos_project_idx on public.progress_photos(project_id, created_at desc);
