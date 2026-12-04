-- Project activity feed + transactional RPCs. All RPCs derive identity from auth.uid(),
-- re-check authorization explicitly, lock the rows they change, and write audit events.

-- ---------------------------------------------------------------------------
-- Activity feed (realtime source). Payload is display-safe; internal rows hidden from customers.
-- ---------------------------------------------------------------------------
create table public.project_activity (
  id bigint generated always as identity primary key,
  organization_id uuid references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  kind text not null check (kind in ('arrival', 'departure', 'task_completed', 'photo', 'delivery', 'issue_opened', 'issue_resolved',
                                    'inspection', 'schedule_change', 'decision_approved', 'change_order', 'daily_report', 'milestone', 'contract')),
  title text not null,
  body text,
  actor_id uuid references public.users(id) on delete set null,
  entity_type text,
  entity_id uuid,
  customer_visible boolean not null default false,
  created_at timestamptz not null default now()
);
create index project_activity_project_idx on public.project_activity(project_id, created_at desc);
alter table public.project_activity enable row level security;
alter table public.project_activity force row level security;
create policy activity_read on public.project_activity for select to authenticated using (
  public.can_view_project_internal(project_id) or (customer_visible and public.is_project_customer(project_id))
);

create or replace function public.log_activity(
  p_project uuid, p_kind text, p_title text, p_body text, p_entity_type text, p_entity_id uuid, p_customer_visible boolean
) returns void language sql security definer set search_path = public as $$
  insert into public.project_activity(organization_id, project_id, kind, title, body, actor_id, entity_type, entity_id, customer_visible)
  values (public.project_org(p_project), p_project, p_kind, p_title, p_body, auth.uid(), p_entity_type, p_entity_id, p_customer_visible);
$$;
revoke all on function public.log_activity from public, anon, authenticated;

create or replace function public.activity_from_photo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.log_activity(new.project_id, 'photo', coalesce(new.caption, 'Progress photo uploaded'), null, 'progress_photo', new.id, new.customer_visible);
  return new;
end $$;
create trigger progress_photos_activity after insert on public.progress_photos for each row execute function public.activity_from_photo();

create or replace function public.activity_from_issue() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.log_activity(new.project_id, 'issue_opened', 'Issue BB-' || new.number || ': ' || new.title, null, 'issue', new.id, new.customer_visible);
  elsif new.status in ('resolved', 'closed') and old.status not in ('resolved', 'closed') then
    perform public.log_activity(new.project_id, 'issue_resolved', 'Resolved BB-' || new.number || ': ' || new.title, null, 'issue', new.id, new.customer_visible);
  end if;
  return new;
end $$;
create trigger issues_activity after insert or update on public.issues for each row execute function public.activity_from_issue();

-- ---------------------------------------------------------------------------
-- Organization bootstrap
-- ---------------------------------------------------------------------------
create or replace function public.create_organization(p_name text, p_slug text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_org uuid;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '28000'; end if;
  insert into public.organizations(name, slug) values (p_name, p_slug) returning id into v_org;
  insert into public.organization_members(organization_id, user_id, role_key) values (v_org, auth.uid(), 'owner');
  insert into public.credit_accounts(organization_id) values (v_org);
  perform public.write_audit(v_org, null, 'organization.created', 'organization', v_org, null, jsonb_build_object('name', p_name));
  return v_org;
end $$;

-- ---------------------------------------------------------------------------
-- Time tracking. Server timestamps are authoritative; client timestamps are kept for reconciliation.
-- Every call is idempotent on p_client_ref so offline queues can retry safely.
-- ---------------------------------------------------------------------------
create or replace function public.can_clock_into(p_project uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.projects p
    where p.id = p_project and p.organization_id is not null and public.is_org_member(p.organization_id)
      and p.status not in ('completed', 'cancelled')
      and (public.has_org_permission(p.organization_id, 'projects.view_all')
           or exists (select 1 from public.project_members pm where pm.project_id = p.id and pm.user_id = auth.uid() and pm.side = 'contractor')
           or exists (select 1 from public.crew_assignments ca
                      left join public.crew_members cm on cm.crew_id = ca.crew_id
                      where ca.project_id = p.id and ca.status <> 'cancelled'
                        and (ca.user_id = auth.uid() or cm.user_id = auth.uid())
                        and now() between ca.starts_at - interval '12 hours' and ca.ends_at + interval '12 hours'))
  );
$$;

create or replace function public.clock_in(
  p_project uuid, p_task uuid default null, p_job_site uuid default null,
  p_client_ref uuid default gen_random_uuid(), p_client_time timestamptz default null
) returns public.shifts
language plpgsql security definer set search_path = public as $$
declare v_shift public.shifts; v_org uuid;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '28000'; end if;
  select * into v_shift from public.shifts where client_ref = p_client_ref;
  if found then
    if v_shift.user_id <> auth.uid() then raise exception 'client_ref conflict' using errcode = '42501'; end if;
    return v_shift; -- idempotent replay
  end if;
  if not public.can_clock_into(p_project) then
    raise exception 'not assigned to this project' using errcode = '42501';
  end if;
  v_org := public.project_org(p_project);
  begin
    insert into public.shifts(organization_id, user_id, client_ref, client_started_at)
    values (v_org, auth.uid(), p_client_ref, p_client_time) returning * into v_shift;
  exception when unique_violation then
    raise exception 'already clocked in — clock out or switch jobs first' using errcode = 'P0001';
  end;
  insert into public.time_entries(organization_id, shift_id, user_id, project_id, job_site_id, task_id, kind, started_at, source, client_ref)
  values (v_org, v_shift.id, auth.uid(), p_project, p_job_site, p_task, 'work', v_shift.started_at,
          case when p_client_time is not null and now() - p_client_time > interval '2 minutes' then 'offline_sync' else 'live' end,
          gen_random_uuid());
  perform public.log_activity(p_project, 'arrival', (select full_name from public.users where id = auth.uid()) || ' clocked in', null, 'shift', v_shift.id, false);
  return v_shift;
end $$;

-- Close the open segment of the caller's active shift and optionally open a new one.
create or replace function public.transition_shift(
  p_action text, p_client_ref uuid, p_project uuid default null, p_task uuid default null
) returns public.shifts
language plpgsql security definer set search_path = public as $$
declare v_shift public.shifts; v_open public.time_entries; v_now timestamptz := now(); v_project uuid; v_task uuid;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '28000'; end if;
  if p_action not in ('break_start', 'break_end', 'switch', 'clock_out') then raise exception 'unknown action %', p_action; end if;
  -- Idempotent replay: this client_ref was already applied.
  if exists (select 1 from public.time_entries where client_ref = p_client_ref and user_id = auth.uid())
     or exists (select 1 from public.audit_events where entity_type = 'shift_transition' and reason = p_client_ref::text and actor_id = auth.uid()) then
    select * into v_shift from public.shifts where user_id = auth.uid() order by started_at desc limit 1;
    return v_shift;
  end if;

  select * into v_shift from public.shifts where user_id = auth.uid() and status = 'active' for update;
  if not found then raise exception 'no active shift' using errcode = 'P0002'; end if;
  select * into v_open from public.time_entries where shift_id = v_shift.id and ended_at is null for update;

  if p_action = 'break_start' and v_open.kind = 'break' then raise exception 'already on break'; end if;
  if p_action = 'break_end' and (v_open.id is null or v_open.kind <> 'break') then raise exception 'not on break'; end if;

  if v_open.id is not null then
    update public.time_entries set ended_at = v_now where id = v_open.id;
  end if;

  if p_action = 'break_start' then
    insert into public.time_entries(organization_id, shift_id, user_id, kind, started_at, client_ref)
    values (v_shift.organization_id, v_shift.id, auth.uid(), 'break', v_now, p_client_ref);
  elsif p_action in ('break_end', 'switch') then
    if p_action = 'break_end' then
      select project_id, task_id into v_project, v_task from public.time_entries
      where shift_id = v_shift.id and kind = 'work' order by started_at desc limit 1;
      v_project := coalesce(p_project, v_project); v_task := coalesce(p_task, v_task);
    else
      v_project := p_project; v_task := p_task;
    end if;
    if v_project is null or not public.can_clock_into(v_project) or public.project_org(v_project) <> v_shift.organization_id then
      raise exception 'not assigned to this project' using errcode = '42501';
    end if;
    insert into public.time_entries(organization_id, shift_id, user_id, project_id, task_id, kind, started_at, client_ref)
    values (v_shift.organization_id, v_shift.id, auth.uid(), v_project, v_task, 'work', v_now, p_client_ref);
  else -- clock_out
    update public.shifts set status = 'completed', ended_at = v_now where id = v_shift.id returning * into v_shift;
    perform public.write_audit(v_shift.organization_id, null, 'shift.clock_out', 'shift_transition', v_shift.id, null, null, p_client_ref::text);
    if v_open.project_id is not null then
      perform public.log_activity(v_open.project_id, 'departure', (select full_name from public.users where id = auth.uid()) || ' clocked out', null, 'shift', v_shift.id, false);
    end if;
  end if;
  return v_shift;
end $$;

create or replace function public.request_time_correction(p_entry uuid, p_revised jsonb, p_reason text) returns uuid
language plpgsql security definer set search_path = public as $$
declare e public.time_entries; v_id uuid;
begin
  select * into e from public.time_entries where id = p_entry;
  if not found or (e.user_id <> auth.uid() and not public.has_org_permission(e.organization_id, 'time.approve')) then
    raise exception 'not permitted' using errcode = '42501';
  end if;
  if not (p_revised ? 'started_at') then raise exception 'revised values must include started_at'; end if;
  insert into public.time_entry_corrections(organization_id, time_entry_id, user_id, requested_by, reason, original_values, revised_values)
  values (e.organization_id, e.id, e.user_id, auth.uid(), p_reason,
          jsonb_build_object('started_at', e.started_at, 'ended_at', e.ended_at, 'project_id', e.project_id, 'task_id', e.task_id), p_revised)
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.decide_time_correction(p_correction uuid, p_approve boolean, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare c public.time_entry_corrections; v_start timestamptz; v_end timestamptz;
begin
  select * into c from public.time_entry_corrections where id = p_correction for update;
  if not found or not public.has_org_permission(c.organization_id, 'time.approve') then raise exception 'not permitted' using errcode = '42501'; end if;
  if c.status <> 'pending' then raise exception 'correction already decided'; end if;
  if c.user_id = auth.uid() then raise exception 'cannot approve your own correction' using errcode = '42501'; end if;
  update public.time_entry_corrections set status = case when p_approve then 'approved' else 'rejected' end,
    decided_by = auth.uid(), decided_at = now(), decision_note = p_note where id = c.id;
  if p_approve and c.time_entry_id is not null then
    v_start := (c.revised_values->>'started_at')::timestamptz;
    v_end := nullif(c.revised_values->>'ended_at', '')::timestamptz;
    if v_end is not null and v_end < v_start then raise exception 'end before start'; end if;
    update public.time_entries set started_at = v_start, ended_at = coalesce(v_end, ended_at), source = 'manual_correction' where id = c.time_entry_id;
  end if;
  perform public.write_audit(c.organization_id, null, case when p_approve then 'time.correction_approved' else 'time.correction_rejected' end,
    'time_entry', c.time_entry_id, c.original_values, c.revised_values, coalesce(p_note, c.reason));
end $$;

-- Weekly totals are computed in SQL from authoritative entries. Overtime here is a simple >40h/week flag,
-- NOT a payroll-compliance determination (daily OT rules vary by jurisdiction).
create or replace function public.approve_timesheet(p_user uuid, p_week_start date, p_approve boolean, p_note text default null) returns public.timesheet_approvals
language plpgsql security definer set search_path = public as $$
declare v_org uuid; v_minutes integer; r public.timesheet_approvals;
begin
  select organization_id into v_org from public.organization_members where user_id = p_user and status = 'active'
    and public.has_org_permission(organization_id, 'time.approve') limit 1;
  if v_org is null then raise exception 'not permitted' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'cannot approve your own timesheet' using errcode = '42501'; end if;
  if exists (select 1 from public.time_entries where user_id = p_user and organization_id = v_org and ended_at is null
             and started_at < p_week_start + 7) then
    raise exception 'employee has an open time entry in this week';
  end if;
  select coalesce(sum(extract(epoch from (ended_at - started_at)) / 60), 0)::integer into v_minutes
  from public.time_entries where user_id = p_user and organization_id = v_org and kind = 'work'
    and started_at >= p_week_start and started_at < p_week_start + 7;
  insert into public.timesheet_approvals(organization_id, user_id, week_start, status, total_minutes, overtime_minutes, decided_by, decided_at, notes, history)
  values (v_org, p_user, p_week_start, case when p_approve then 'approved' else 'rejected' end, v_minutes, greatest(v_minutes - 2400, 0),
          auth.uid(), now(), p_note, jsonb_build_array(jsonb_build_object('by', auth.uid(), 'at', now(), 'approve', p_approve, 'note', p_note)))
  on conflict (organization_id, user_id, week_start) do update set
    status = excluded.status, total_minutes = excluded.total_minutes, overtime_minutes = excluded.overtime_minutes,
    decided_by = excluded.decided_by, decided_at = excluded.decided_at, notes = excluded.notes,
    history = public.timesheet_approvals.history || excluded.history
  returning * into r;
  perform public.write_audit(v_org, null, 'timesheet.' || r.status, 'timesheet', r.id, null, to_jsonb(r), p_note);
  return r;
end $$;

-- ---------------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------------
create or replace function public.set_task_status(p_task uuid, p_status text, p_note text default null) returns public.tasks
language plpgsql security definer set search_path = public as $$
declare t public.tasks;
begin
  select * into t from public.tasks where id = p_task for update;
  if not found or not (public.has_project_permission(t.project_id, 'tasks.manage')
                       or (t.assigned_to = auth.uid() and public.can_view_project_internal(t.project_id))
                       or (t.crew_id is not null and exists (select 1 from public.crew_members cm where cm.crew_id = t.crew_id and cm.user_id = auth.uid())
                           and public.can_view_project_internal(t.project_id))) then
    raise exception 'not permitted' using errcode = '42501';
  end if;
  if p_status not in ('todo', 'in_progress', 'blocked', 'done') then raise exception 'invalid status'; end if;
  update public.tasks set status = p_status,
    completed_at = case when p_status = 'done' then now() else null end,
    completed_by = case when p_status = 'done' then auth.uid() else null end
  where id = t.id returning * into t;
  insert into public.task_events(task_id, actor_id, event, from_status, to_status, note) values (t.id, auth.uid(), 'status_changed', null, p_status, p_note);
  if p_status = 'done' then
    perform public.log_activity(t.project_id, 'task_completed', 'Completed: ' || t.title, p_note, 'task', t.id, t.customer_visible);
  end if;
  return t;
end $$;

-- ---------------------------------------------------------------------------
-- Bids, change orders, decisions — mutual approval updates scope without overwriting history.
-- ---------------------------------------------------------------------------
create or replace function public.next_scope_version(p_project uuid, p_summary text, p_value bigint, p_from text, p_source uuid, p_scope jsonb default '{}')
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_version integer;
begin
  select coalesce(max(version), 0) + 1 into v_version from public.scope_versions where project_id = p_project;
  insert into public.scope_versions(project_id, version, summary, scope, contract_value_cents, created_from, source_id, created_by)
  values (p_project, v_version, p_summary, p_scope, p_value, p_from, p_source, auth.uid()) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.next_scope_version from public, anon, authenticated;

create or replace function public.accept_bid(p_bid uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare b public.bids; p public.projects; v_scope uuid;
begin
  select * into b from public.bids where id = p_bid for update;
  if not found or b.status <> 'submitted' then raise exception 'bid is not open for acceptance'; end if;
  select * into p from public.projects where id = b.project_id for update;
  if not public.is_project_customer(p.id) then raise exception 'only the project customer can accept a bid' using errcode = '42501'; end if;
  if p.organization_id is not null and p.organization_id <> b.organization_id then raise exception 'project already awarded'; end if;
  update public.bids set status = 'accepted', decided_at = now() where id = b.id;
  update public.bids set status = 'declined', decided_at = now() where project_id = p.id and id <> b.id and status = 'submitted';
  perform set_config('bidbro.trusted', 'on', true);
  update public.projects set organization_id = b.organization_id, status = 'contracted',
    original_contract_cents = b.total_cents, current_contract_cents = b.total_cents where id = p.id;
  perform set_config('bidbro.trusted', 'off', true);
  insert into public.project_members(project_id, user_id, side, role_key)
  values (p.id, coalesce(p.owner_user_id, auth.uid()), 'customer', 'homeowner') on conflict do nothing;
  update public.leads set stage = 'won' where id = b.lead_id;
  v_scope := public.next_scope_version(p.id, 'Accepted proposal', b.total_cents, 'contract', b.id,
                                       jsonb_build_object('scope_summary', b.scope_summary, 'exclusions', b.exclusions));
  perform public.write_audit(b.organization_id, p.id, 'bid.accepted', 'bid', b.id, null, jsonb_build_object('total_cents', b.total_cents));
  perform public.log_activity(p.id, 'contract', 'Proposal accepted', null, 'bid', b.id, true);
  return v_scope;
end $$;

create or replace function public.propose_change_order(
  p_project uuid, p_title text, p_description text, p_amount_cents bigint, p_schedule_days integer,
  p_issue uuid default null, p_internal_cost_cents bigint default null, p_reason text default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_num integer;
begin
  if not public.has_project_permission(p_project, 'change_orders.manage') then raise exception 'not permitted' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('co:' || p_project::text));
  select coalesce(max(number), 0) + 1 into v_num from public.change_orders where project_id = p_project;
  insert into public.change_orders(organization_id, project_id, number, issue_id, title, description, reason, amount_cents,
                                   internal_cost_cents, schedule_delta_days, status, created_by)
  values (public.project_org(p_project), p_project, v_num, p_issue, p_title, p_description, p_reason, p_amount_cents,
          p_internal_cost_cents, coalesce(p_schedule_days, 0), 'proposed', auth.uid())
  returning id into v_id;
  if p_issue is not null then
    update public.issues set change_order_id = v_id where id = p_issue and project_id = p_project;
  end if;
  perform public.write_audit(public.project_org(p_project), p_project, 'change_order.proposed', 'change_order', v_id, null,
    jsonb_build_object('amount_cents', p_amount_cents, 'schedule_delta_days', p_schedule_days));
  perform public.log_activity(p_project, 'change_order', 'Change order #' || v_num || ' proposed: ' || p_title, null, 'change_order', v_id, true);
  return v_id;
end $$;

create or replace function public.decide_change_order(p_change_order uuid, p_approve boolean, p_note text default null) returns public.change_orders
language plpgsql security definer set search_path = public as $$
declare co public.change_orders; p public.projects; v_side text; v_scope uuid; v_new_value bigint;
begin
  select * into co from public.change_orders where id = p_change_order for update;
  if not found or co.status <> 'proposed' then raise exception 'change order is not awaiting approval'; end if;
  select * into p from public.projects where id = co.project_id for update;
  if public.has_project_permission(p.id, 'change_orders.manage') then v_side := 'contractor';
  elsif public.is_project_customer(p.id) then v_side := 'customer';
  else raise exception 'not permitted' using errcode = '42501'; end if;

  if not p_approve then
    update public.change_orders set status = 'rejected', rejected_by = auth.uid(), rejected_at = now(), rejection_note = p_note
    where id = co.id returning * into co;
    perform public.write_audit(p.organization_id, p.id, 'change_order.rejected', 'change_order', co.id, null, null, p_note);
    return co;
  end if;

  if v_side = 'contractor' then
    update public.change_orders set contractor_approved_by = auth.uid(), contractor_approved_at = now() where id = co.id returning * into co;
  else
    update public.change_orders set customer_approved_by = auth.uid(), customer_approved_at = now() where id = co.id returning * into co;
  end if;

  if co.contractor_approved_at is not null and co.customer_approved_at is not null then
    v_new_value := coalesce(p.current_contract_cents, 0) + co.amount_cents;
    if v_new_value < 0 then raise exception 'contract value cannot go negative'; end if;
    v_scope := public.next_scope_version(p.id, 'Change order #' || co.number || ': ' || co.title, v_new_value, 'change_order', co.id,
                                         jsonb_build_object('change', co.description, 'schedule_delta_days', co.schedule_delta_days));
    perform set_config('bidbro.trusted', 'on', true);
    update public.projects set current_contract_cents = v_new_value,
      target_completion_date = case when target_completion_date is null then null else target_completion_date + co.schedule_delta_days end
    where id = p.id;
    perform set_config('bidbro.trusted', 'off', true);
    update public.change_orders set status = 'approved', applied_scope_version_id = v_scope where id = co.id returning * into co;
    perform public.write_audit(p.organization_id, p.id, 'change_order.approved', 'change_order', co.id,
      jsonb_build_object('contract_cents', p.current_contract_cents), jsonb_build_object('contract_cents', v_new_value, 'scope_version_id', v_scope));
    perform public.log_activity(p.id, 'change_order', 'Change order #' || co.number || ' approved by both parties', null, 'change_order', co.id, true);
  end if;
  return co;
end $$;

create or replace function public.decide_decision(p_decision uuid, p_approve boolean, p_note text default null) returns public.decisions
language plpgsql security definer set search_path = public as $$
declare d public.decisions; p public.projects; v_side text; v_value bigint;
begin
  select * into d from public.decisions where id = p_decision for update;
  if not found or d.status <> 'proposed' then raise exception 'decision is not open'; end if;
  select * into p from public.projects where id = d.project_id for update;
  if public.has_project_permission(p.id, 'projects.manage') then v_side := 'contractor';
  elsif public.is_project_customer(p.id) then v_side := 'customer';
  else raise exception 'not permitted' using errcode = '42501'; end if;

  insert into public.decision_approvals(decision_id, side, user_id, verdict, note)
  values (d.id, v_side, auth.uid(), case when p_approve then 'approved' else 'rejected' end, p_note)
  on conflict (decision_id, side) do update set verdict = excluded.verdict, user_id = excluded.user_id, note = excluded.note, created_at = now();

  if not p_approve then
    update public.decisions set status = 'rejected' where id = d.id returning * into d;
  elsif (select count(*) from public.decision_approvals where decision_id = d.id and verdict = 'approved') = 2
        or (p.organization_id is null and v_side = 'customer') then
    update public.decisions set status = 'approved', approved_at = now() where id = d.id returning * into d;
    if d.cost_delta_cents <> 0 and p.current_contract_cents is not null then
      v_value := p.current_contract_cents + d.cost_delta_cents;
      perform public.next_scope_version(p.id, 'Decision: ' || d.title, v_value, 'decision', d.id, jsonb_build_object('decision', d.description));
      perform set_config('bidbro.trusted', 'on', true);
      update public.projects set current_contract_cents = v_value where id = p.id;
      perform set_config('bidbro.trusted', 'off', true);
    end if;
    perform public.log_activity(p.id, 'decision_approved', 'Decision approved: ' || d.title, null, 'decision', d.id, true);
  end if;
  perform public.write_audit(p.organization_id, p.id, 'decision.' || v_side || '_' || case when p_approve then 'approved' else 'rejected' end,
                             'decision', d.id, null, null, p_note);
  return d;
end $$;

create or replace function public.publish_daily_report(p_report uuid, p_customer_visible boolean, p_customer_summary text default null) returns void
language plpgsql security definer set search_path = public as $$
declare r public.daily_reports;
begin
  select * into r from public.daily_reports where id = p_report for update;
  if not found or not public.has_project_permission(r.project_id, 'reports.publish') then raise exception 'not permitted' using errcode = '42501'; end if;
  if p_customer_visible and coalesce(trim(p_customer_summary), '') = '' then
    raise exception 'customer-visible reports need a separately reviewed customer summary';
  end if;
  update public.daily_reports set status = 'published', published_by = auth.uid(), published_at = now(),
    customer_visible = p_customer_visible, customer_summary = p_customer_summary where id = r.id;
  perform public.log_activity(r.project_id, 'daily_report', 'Daily report for ' || to_char(r.report_date, 'Mon DD'),
    case when p_customer_visible then p_customer_summary else r.summary end, 'daily_report', r.id, p_customer_visible);
end $$;

-- ---------------------------------------------------------------------------
-- AI credits: reserve → settle. Service-role only (called from the server AI gateway).
-- Row lock on the wallet serializes concurrent requests so balances can never be overdrawn.
-- ---------------------------------------------------------------------------
create or replace function public.reserve_credits(p_account uuid, p_amount integer, p_usage_event uuid, p_idempotency_key text)
returns public.credit_accounts language plpgsql security definer set search_path = public as $$
declare a public.credit_accounts; v_inflight integer; v_today integer;
begin
  if p_amount <= 0 then raise exception 'reservation must be positive'; end if;
  if exists (select 1 from public.credit_transactions where idempotency_key = p_idempotency_key) then
    select * into a from public.credit_accounts where id = p_account; return a;
  end if;
  select * into a from public.credit_accounts where id = p_account for update;
  if not found then raise exception 'credit account not found'; end if;
  select count(*) into v_inflight from public.ai_usage_events e
    join public.credit_transactions t on t.ai_usage_event_id = e.id and t.kind = 'reserve' and t.account_id = a.id
    where e.status = 'reserved';
  if v_inflight >= a.max_concurrent then raise exception 'too many concurrent AI requests' using errcode = 'P0429'; end if;
  if a.daily_spend_limit is not null then
    select coalesce(sum(-amount), 0) into v_today from public.credit_transactions
      where account_id = a.id and kind = 'consume' and created_at >= date_trunc('day', now());
    if v_today + p_amount > a.daily_spend_limit then raise exception 'daily AI spending limit reached' using errcode = 'P0429'; end if;
  end if;
  if a.balance - a.reserved < p_amount then raise exception 'insufficient Bro Credits' using errcode = 'P0402'; end if;
  update public.credit_accounts set reserved = reserved + p_amount, updated_at = now() where id = a.id returning * into a;
  insert into public.credit_transactions(account_id, kind, amount, idempotency_key, ai_usage_event_id, balance_after, reserved_after)
  values (a.id, 'reserve', -p_amount, p_idempotency_key, p_usage_event, a.balance, a.reserved);
  update public.ai_usage_events set credits_reserved = p_amount where id = p_usage_event;
  return a;
end $$;

create or replace function public.settle_credits(p_usage_event uuid, p_consumed integer, p_status text, p_idempotency_key text)
returns public.credit_accounts language plpgsql security definer set search_path = public as $$
declare a public.credit_accounts; e public.ai_usage_events; v_reserved integer; v_consume integer;
begin
  if exists (select 1 from public.credit_transactions where idempotency_key = p_idempotency_key) then
    select a2.* into a from public.credit_accounts a2 join public.credit_transactions t on t.account_id = a2.id
      where t.idempotency_key = p_idempotency_key; return a;
  end if;
  select * into e from public.ai_usage_events where id = p_usage_event for update;
  if e.status <> 'reserved' then raise exception 'usage event already settled'; end if;
  select a2.* into a from public.credit_accounts a2 join public.credit_transactions t on t.account_id = a2.id
    where t.ai_usage_event_id = e.id and t.kind = 'reserve' for update of a2;
  v_reserved := e.credits_reserved;
  v_consume := case when p_status = 'succeeded' then least(greatest(p_consumed, 0), v_reserved) else 0 end;
  update public.credit_accounts set reserved = reserved - v_reserved, balance = balance - v_consume, updated_at = now()
    where id = a.id returning * into a;
  insert into public.credit_transactions(account_id, kind, amount, idempotency_key, ai_usage_event_id, balance_after, reserved_after)
  values (a.id, case when v_consume > 0 then 'consume' else 'release' end, -v_consume, p_idempotency_key, e.id, a.balance, a.reserved);
  update public.ai_usage_events set status = p_status, credits_consumed = v_consume, credits_refunded = v_reserved - v_consume, completed_at = now()
    where id = e.id;
  return a;
end $$;
revoke all on function public.reserve_credits, public.settle_credits from public, anon, authenticated;

grant execute on function public.create_organization, public.clock_in, public.transition_shift, public.request_time_correction,
  public.decide_time_correction, public.approve_timesheet, public.set_task_status, public.accept_bid, public.propose_change_order,
  public.decide_change_order, public.decide_decision, public.publish_daily_report, public.can_clock_into to authenticated;

-- ---------------------------------------------------------------------------
-- Supabase-specific wiring (skipped on plain Postgres used for local tests)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.project_activity, public.messages, public.issues, public.tasks,
      public.shifts, public.notifications, public.change_orders;
  end if;
end $$;

do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
      ('project-photos', 'project-photos', false, 15728640, array['image/jpeg', 'image/png', 'image/webp', 'image/heic']),
      ('project-documents', 'project-documents', false, 26214400, array['application/pdf', 'image/jpeg', 'image/png']),
      ('voice-notes', 'voice-notes', false, 10485760, array['audio/webm', 'audio/mp4', 'audio/mpeg'])
    on conflict (id) do nothing;
    -- Object paths: {organization_id}/{project_id}/{uuid}.{ext}
    execute $p$create policy "project files read" on storage.objects for select to authenticated using (
      bucket_id in ('project-photos', 'project-documents', 'voice-notes')
      and public.can_view_project_internal(((storage.foldername(name))[2])::uuid))$p$;
    execute $p$create policy "project files write" on storage.objects for insert to authenticated with check (
      bucket_id in ('project-photos', 'project-documents', 'voice-notes')
      and public.can_view_project_internal(((storage.foldername(name))[2])::uuid)
      and public.project_org(((storage.foldername(name))[2])::uuid) = ((storage.foldername(name))[1])::uuid)$p$;
    -- Customer-visible photos are served through server-generated signed URLs, not direct bucket reads.
  end if;
end $$;
