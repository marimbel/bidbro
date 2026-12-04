-- Phase 2: schedule history + notifications, field-controlled issue updates, schedule conflicts,
-- hashed customer portal invitations.

-- ---------------------------------------------------------------------------
-- Assignment history (written by trigger so every write path is recorded)
-- ---------------------------------------------------------------------------
create table public.assignment_events (
  id bigint generated always as identity primary key,
  assignment_id uuid not null references public.crew_assignments(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references public.users(id) on delete set null,
  action text not null check (action in ('created', 'moved', 'reassigned', 'cancelled', 'updated')),
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
create index assignment_events_assignment_idx on public.assignment_events(assignment_id, created_at desc);
alter table public.assignment_events enable row level security;
alter table public.assignment_events force row level security;
create policy assignment_events_read on public.assignment_events for select to authenticated using (
  public.has_org_permission(organization_id, 'schedule.manage') or public.has_org_permission(organization_id, 'projects.view_all')
  or exists (select 1 from public.crew_assignments ca where ca.id = assignment_id and ca.user_id = auth.uid())
);

-- People affected by an assignment: the assigned user, or every member of the assigned crew.
create or replace function public.assignment_people(p_user uuid, p_crew uuid) returns setof uuid
language sql stable security definer set search_path = public as $$
  select p_user where p_user is not null
  union select user_id from public.crew_members where crew_id = p_crew and p_crew is not null;
$$;

create or replace function public.track_assignment() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_action text; v_title text; v_when text; u uuid;
begin
  if tg_op = 'INSERT' then v_action := 'created';
  elsif new.status = 'cancelled' and old.status <> 'cancelled' then v_action := 'cancelled';
  elsif new.user_id is distinct from old.user_id or new.crew_id is distinct from old.crew_id then v_action := 'reassigned';
  elsif new.starts_at <> old.starts_at or new.ends_at <> old.ends_at then v_action := 'moved';
  else v_action := 'updated';
  end if;
  insert into public.assignment_events(assignment_id, organization_id, actor_id, action, before, after)
  values (new.id, new.organization_id, auth.uid(), v_action,
          case when tg_op = 'UPDATE' then jsonb_build_object('user_id', old.user_id, 'crew_id', old.crew_id, 'starts_at', old.starts_at, 'ends_at', old.ends_at, 'status', old.status) end,
          jsonb_build_object('user_id', new.user_id, 'crew_id', new.crew_id, 'starts_at', new.starts_at, 'ends_at', new.ends_at, 'status', new.status));
  v_when := to_char(new.starts_at, 'Dy Mon DD HH12:MI AM');
  v_title := case v_action when 'created' then 'New schedule assignment' when 'cancelled' then 'Assignment cancelled' else 'Your schedule changed' end;
  -- Notify everyone affected now, plus whoever was assigned before a reassignment.
  for u in select * from public.assignment_people(new.user_id, new.crew_id)
           union select * from public.assignment_people(case when tg_op = 'UPDATE' then old.user_id end, case when tg_op = 'UPDATE' then old.crew_id end) loop
    if auth.uid() is not null and u is distinct from auth.uid() then -- system/seed writes don't notify
      insert into public.notifications(user_id, organization_id, project_id, kind, title, body, link)
      values (u, new.organization_id, new.project_id, 'schedule', v_title, v_when, '/crew/more');
    end if;
  end loop;
  return new;
end $$;
create trigger crew_assignments_track after insert or update on public.crew_assignments
  for each row execute function public.track_assignment();

-- ---------------------------------------------------------------------------
-- Schedule conflicts (same rules as src/lib/domain/scheduling.ts)
-- ---------------------------------------------------------------------------
create or replace function public.schedule_conflicts(p_org uuid, p_from timestamptz, p_to timestamptz)
returns table (assignment_a uuid, assignment_b uuid, user_id uuid, reason text)
language sql stable security definer set search_path = public as $$
  with blocks as (
    select ca.id, p.person, ca.project_id, ca.starts_at, ca.ends_at, ca.kind
    from public.crew_assignments ca
    cross join lateral public.assignment_people(ca.user_id, ca.crew_id) as p(person)
    where ca.organization_id = p_org and ca.status <> 'cancelled' and ca.starts_at < p_to and ca.ends_at > p_from
  )
  select a.id, b.id, a.person, case when a.kind = 'time_off' or b.kind = 'time_off' then 'time_off' else 'double_booked' end
  from blocks a join blocks b on a.person = b.person and a.id < b.id
   and a.starts_at < b.ends_at and b.starts_at < a.ends_at
   and (a.kind = 'time_off' or b.kind = 'time_off' or a.project_id is distinct from b.project_id)
  where public.has_org_permission(p_org, 'schedule.manage') or public.has_org_permission(p_org, 'projects.view_all');
$$;

create or replace function public.move_assignment(p_assignment uuid, p_user uuid, p_day_delta integer)
returns public.crew_assignments language plpgsql security definer set search_path = public as $$
declare a public.crew_assignments;
begin
  select * into a from public.crew_assignments where id = p_assignment for update;
  if not found or not public.has_org_permission(a.organization_id, 'schedule.manage') then raise exception 'not permitted' using errcode = '42501'; end if;
  if a.kind = 'time_off' then raise exception 'time off cannot be moved here'; end if;
  if p_user is not null and not exists (select 1 from public.organization_members where organization_id = a.organization_id and user_id = p_user and status in ('active', 'invited')) then
    raise exception 'person is not in this organization' using errcode = '42501';
  end if;
  update public.crew_assignments set
    user_id = coalesce(p_user, user_id), crew_id = case when p_user is not null then null else crew_id end,
    starts_at = starts_at + make_interval(days => p_day_delta), ends_at = ends_at + make_interval(days => p_day_delta)
  where id = a.id returning * into a;
  return a;
end $$;

-- ---------------------------------------------------------------------------
-- Field-controlled issue updates. Managers edit triage fields; an assignee may only move status
-- and add resolution notes. Replaces the broad assignee update policy from Phase 1.
-- ---------------------------------------------------------------------------
drop policy issues_update on public.issues;
create policy issues_update on public.issues for update to authenticated
  using (public.has_project_permission(project_id, 'issues.manage'))
  with check (public.has_project_permission(project_id, 'issues.manage'));

create or replace function public.update_issue(p_issue uuid, p_patch jsonb) returns public.issues
language plpgsql security definer set search_path = public as $$
declare i public.issues; v_manager boolean; v_allowed text[]; k text;
begin
  select * into i from public.issues where id = p_issue for update;
  if not found or not public.can_view_project_internal(i.project_id) then raise exception 'not permitted' using errcode = '42501'; end if;
  v_manager := public.has_project_permission(i.project_id, 'issues.manage');
  if not v_manager and i.assignee_id is distinct from auth.uid() then raise exception 'not permitted' using errcode = '42501'; end if;
  v_allowed := case when v_manager
    then array['status','assignee_id','severity','priority','category','customer_visible','cost_impact_cents','schedule_impact_days','resolution_notes','location','title','description']
    else array['status','resolution_notes'] end;
  for k in select jsonb_object_keys(p_patch) loop
    if not k = any(v_allowed) then raise exception 'field % cannot be changed by your role', k using errcode = '42501'; end if;
  end loop;
  if not v_manager and (p_patch->>'status') in ('closed') then raise exception 'only managers can close issues' using errcode = '42501'; end if;
  if p_patch ? 'assignee_id' and nullif(p_patch->>'assignee_id', '') is not null and not exists (
       select 1 from public.organization_members where organization_id = i.organization_id and user_id = (p_patch->>'assignee_id')::uuid and status = 'active') then
    raise exception 'assignee must be an active member of the organization';
  end if;
  update public.issues set
    status = coalesce(p_patch->>'status', status),
    assignee_id = case when p_patch ? 'assignee_id' then nullif(p_patch->>'assignee_id', '')::uuid else assignee_id end,
    severity = coalesce(p_patch->>'severity', severity),
    priority = coalesce(p_patch->>'priority', priority),
    category = coalesce(p_patch->>'category', category),
    customer_visible = coalesce((p_patch->>'customer_visible')::boolean, customer_visible),
    cost_impact_cents = coalesce((p_patch->>'cost_impact_cents')::bigint, cost_impact_cents),
    schedule_impact_days = coalesce((p_patch->>'schedule_impact_days')::integer, schedule_impact_days),
    resolution_notes = coalesce(p_patch->>'resolution_notes', resolution_notes),
    location = coalesce(p_patch->>'location', location),
    title = coalesce(p_patch->>'title', title),
    description = coalesce(p_patch->>'description', description)
  where id = i.id returning * into i;
  if p_patch ? 'assignee_id' and i.assignee_id is not null and i.assignee_id is distinct from auth.uid() then
    insert into public.notifications(user_id, organization_id, project_id, kind, title, body, link)
    values (i.assignee_id, i.organization_id, i.project_id, 'issue', 'Issue BB-' || i.number || ' assigned to you', i.title, '/pro/issues');
  end if;
  return i;
end $$;

-- ---------------------------------------------------------------------------
-- Customer portal invitations: the raw token is returned once; only its SHA-256 hash is stored.
-- ---------------------------------------------------------------------------
create or replace function public.create_customer_invite(p_customer uuid, p_days integer default 7) returns text
language plpgsql security definer set search_path = public as $$
declare c public.customers; v_token text;
begin
  select * into c from public.customers where id = p_customer for update;
  if not found or not public.has_org_permission(c.organization_id, 'crm.manage') then raise exception 'not permitted' using errcode = '42501'; end if;
  if c.user_id is not null then raise exception 'customer already has portal access'; end if;
  if c.email is null then raise exception 'customer needs an email address'; end if;
  v_token := translate(encode(gen_random_bytes(24), 'base64'), '+/=', '-_');
  update public.customers set invite_token_hash = encode(digest(v_token, 'sha256'), 'hex'),
    invite_expires_at = now() + make_interval(days => least(greatest(p_days, 1), 30)) where id = c.id;
  perform public.write_audit(c.organization_id, null, 'customer.invited', 'customer', c.id);
  return v_token;
end $$;

create or replace function public.accept_customer_invite(p_token text) returns uuid
language plpgsql security definer set search_path = public as $$
declare c public.customers;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '28000'; end if;
  select * into c from public.customers where invite_token_hash = encode(digest(p_token, 'sha256'), 'hex') for update;
  if not found or c.invite_expires_at < now() then raise exception 'invitation is invalid or expired' using errcode = '42501'; end if;
  update public.customers set user_id = auth.uid(), invite_token_hash = null, invite_expires_at = null where id = c.id;
  -- Give the customer access to their existing projects with this contractor.
  insert into public.project_members(project_id, user_id, side, role_key)
  select p.id, auth.uid(), 'customer', 'homeowner' from public.projects p where p.customer_id = c.id
  on conflict (project_id, user_id) do nothing;
  perform public.write_audit(c.organization_id, null, 'customer.invite_accepted', 'customer', c.id);
  return c.id;
end $$;

-- Customers' own rows must not expose other customers' invite hashes; the read policy already limits rows,
-- and the hash is useless without the raw token.

grant execute on function public.schedule_conflicts, public.move_assignment, public.update_issue,
  public.create_customer_invite, public.accept_customer_invite to authenticated;
revoke all on function public.assignment_people, public.track_assignment from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.crew_assignments, public.assignment_events;
  end if;
end $$;
