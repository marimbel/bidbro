-- Row-level security. Default deny: every table has RLS enabled; access is granted only by policy.
-- State-changing workflows with financial or contractual effect (clock in/out, approvals, signatures,
-- credit reservations) have NO direct write policy and must go through SECURITY DEFINER RPCs (next migration).

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
  end loop;
end $$;

-- Extra helper: is the caller a member (with a permission) of ANY contractor org? Used for marketplace leads.
create or replace function public.has_any_org_permission(p_permission text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.organization_members m
    join public.organizations o on o.id = m.organization_id and o.kind = 'contractor' and o.disabled_at is null
    join public.role_permissions rp on rp.role_key = m.role_key and rp.permission_key = p_permission
    where m.user_id = auth.uid() and m.status = 'active'
  );
$$;
grant execute on function public.has_any_org_permission to authenticated;

-- ---------------------------------------------------------------------------
-- Reference / configuration data
-- ---------------------------------------------------------------------------
create policy roles_read on public.roles for select to authenticated using (true);
create policy permissions_read on public.permissions for select to authenticated using (true);
create policy role_permissions_read on public.role_permissions for select to authenticated using (true);

create policy plans_read on public.subscription_plans for select to anon, authenticated using (is_active or public.is_platform_admin());
create policy plans_admin on public.subscription_plans for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy entitlements_read on public.feature_entitlements for select to anon, authenticated using (true);
create policy entitlements_admin on public.feature_entitlements for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy promotions_read on public.promotions for select to anon, authenticated using (is_active or public.is_platform_admin());
create policy promotions_admin on public.promotions for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy ai_pricing_read on public.ai_model_pricing for select to authenticated using (public.is_platform_admin());
create policy ai_pricing_admin on public.ai_model_pricing for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy usage_limits_read on public.usage_limits for select to authenticated using (true);
create policy usage_limits_admin on public.usage_limits for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy pricing_sources_read on public.pricing_sources for select to authenticated using (true);
create policy pricing_sources_admin on public.pricing_sources for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
-- demo_sessions, stripe_webhook_events: no client policies (service role only).

-- ---------------------------------------------------------------------------
-- Organizations, users, membership
-- ---------------------------------------------------------------------------
create policy orgs_read on public.organizations for select to authenticated
  using (public.is_org_member(id) or public.is_platform_admin()
         or (kind = 'contractor' and verification_status = 'verified' and disabled_at is null));
create policy orgs_update on public.organizations for update to authenticated
  using (public.has_org_permission(id, 'org.manage')) with check (public.has_org_permission(id, 'org.manage'));
create policy orgs_admin on public.organizations for update to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

create policy users_read on public.users for select to authenticated using (
  id = auth.uid() or public.is_platform_admin()
  or exists (select 1 from public.organization_members a
             join public.organization_members b on b.organization_id = a.organization_id
             where a.user_id = auth.uid() and a.status = 'active' and b.user_id = users.id)
  or exists (select 1 from public.project_members pm where pm.user_id = users.id and public.can_view_project(pm.project_id))
);
create policy users_update_self on public.users for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Privileged profile columns can only be changed by platform admins or trusted RPCs.
create or replace function public.protect_user_privileges() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.is_platform_admin is distinct from old.is_platform_admin
      or new.disabled_at is distinct from old.disabled_at
      or new.is_demo is distinct from old.is_demo
      or new.demo_session_id is distinct from old.demo_session_id)
     and auth.uid() is not null and not public.is_platform_admin() then
    raise exception 'insufficient privilege to change account flags' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger users_protect before update on public.users for each row execute function public.protect_user_privileges();

create policy members_read on public.organization_members for select to authenticated
  using (user_id = auth.uid() or public.is_org_member(organization_id) or public.is_platform_admin());
create policy members_write on public.organization_members for all to authenticated
  using (public.has_org_permission(organization_id, 'members.manage'))
  with check (public.has_org_permission(organization_id, 'members.manage'));

-- Only owners may grant or revoke owner/admin; nobody may edit their own role.
create or replace function public.protect_member_roles() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_actor_role text;
begin
  if auth.uid() is null then return coalesce(new, old); end if; -- service role / migrations
  v_actor_role := public.current_org_role(coalesce(new.organization_id, old.organization_id));
  if tg_op in ('UPDATE', 'DELETE') and old.user_id = auth.uid() and v_actor_role <> 'owner' then
    raise exception 'members cannot change their own role' using errcode = '42501';
  end if;
  if (tg_op in ('INSERT', 'UPDATE') and new.role_key in ('owner', 'admin'))
     or (tg_op in ('UPDATE', 'DELETE') and old.role_key in ('owner', 'admin')) then
    if v_actor_role is distinct from 'owner' then
      raise exception 'only owners can manage owner/admin roles' using errcode = '42501';
    end if;
  end if;
  if tg_op in ('INSERT', 'UPDATE') and (select scope from public.roles where key = new.role_key) <> 'organization' then
    raise exception 'role % is not an organization role', new.role_key;
  end if;
  return coalesce(new, old);
end $$;
create trigger organization_members_protect before insert or update or delete on public.organization_members
  for each row execute function public.protect_member_roles();

create policy pay_rates_all on public.member_pay_rates for all to authenticated
  using (public.has_org_permission(organization_id, 'pay_rates.view'))
  with check (public.has_org_permission(organization_id, 'pay_rates.view'));

create policy audit_read on public.audit_events for select to authenticated
  using ((organization_id is not null and public.has_org_permission(organization_id, 'audit.view')) or public.is_platform_admin());

-- ---------------------------------------------------------------------------
-- CRM & projects
-- ---------------------------------------------------------------------------
create policy customers_read on public.customers for select to authenticated
  using (user_id = auth.uid() or public.has_org_permission(organization_id, 'crm.manage')
         or public.has_org_permission(organization_id, 'projects.view_all'));
create policy customers_write on public.customers for all to authenticated
  using (public.has_org_permission(organization_id, 'crm.manage'))
  with check (public.has_org_permission(organization_id, 'crm.manage'));

create policy leads_read on public.leads for select to authenticated using (
  (organization_id is not null and (public.has_org_permission(organization_id, 'crm.manage') or assigned_to = auth.uid()))
  or (organization_id is null and public.has_any_org_permission('crm.manage'))
);
create policy leads_write on public.leads for all to authenticated
  using (organization_id is not null and public.has_org_permission(organization_id, 'crm.manage'))
  with check (organization_id is not null and public.has_org_permission(organization_id, 'crm.manage'));

-- Direct owner predicate first: lets INSERT ... RETURNING work (helpers can't see the row mid-statement) and short-circuits.
create policy projects_read on public.projects for select to authenticated
  using (owner_user_id = auth.uid() or public.can_view_project(id));
create policy projects_insert_homeowner on public.projects for insert to authenticated
  with check (organization_id is null and owner_user_id = auth.uid());
create policy projects_insert_contractor on public.projects for insert to authenticated
  with check (organization_id is not null and public.has_org_permission(organization_id, 'projects.manage'));
create policy projects_update on public.projects for update to authenticated
  using (public.has_project_permission(id, 'projects.manage') or (organization_id is null and owner_user_id = auth.uid()))
  with check (public.has_project_permission(id, 'projects.manage') or (organization_id is null and owner_user_id = auth.uid()));

-- Contract values and ownership move only through approval RPCs (which set bidbro.trusted).
create or replace function public.protect_project_financials() returns trigger
language plpgsql as $$
begin
  if coalesce(current_setting('bidbro.trusted', true), '') <> 'on' and auth.uid() is not null and (
       new.original_contract_cents is distinct from old.original_contract_cents
    or new.current_contract_cents is distinct from old.current_contract_cents
    or new.organization_id is distinct from old.organization_id
    or new.owner_user_id is distinct from old.owner_user_id) then
    raise exception 'contract value and ownership change only through approval workflows' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger projects_protect before update on public.projects for each row execute function public.protect_project_financials();

create policy project_members_read on public.project_members for select to authenticated using (public.can_view_project(project_id));
create policy project_members_write on public.project_members for all to authenticated
  using (public.has_project_permission(project_id, 'projects.manage'))
  with check (public.has_project_permission(project_id, 'projects.manage'));

-- A contractor-side project member must belong to the project's organization.
create or replace function public.check_project_member_side() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.side = 'contractor' and not exists (
      select 1 from public.organization_members m join public.projects p on p.organization_id = m.organization_id
      where p.id = new.project_id and m.user_id = new.user_id and m.status = 'active') then
    raise exception 'contractor-side members must belong to the project organization' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger project_members_side before insert or update on public.project_members
  for each row execute function public.check_project_member_side();

create policy job_sites_read on public.job_sites for select to authenticated using (public.can_view_project(project_id));
create policy job_sites_write on public.job_sites for all to authenticated
  using (public.has_project_permission(project_id, 'projects.manage'))
  with check (public.has_project_permission(project_id, 'projects.manage'));

-- ---------------------------------------------------------------------------
-- Workforce
-- ---------------------------------------------------------------------------
create policy crews_read on public.crews for select to authenticated using (public.is_org_member(organization_id));
create policy crews_write on public.crews for all to authenticated
  using (public.has_org_permission(organization_id, 'schedule.manage'))
  with check (public.has_org_permission(organization_id, 'schedule.manage'));
create policy crew_members_read on public.crew_members for select to authenticated
  using (exists (select 1 from public.crews c where c.id = crew_id and public.is_org_member(c.organization_id)));
create policy crew_members_write on public.crew_members for all to authenticated
  using (exists (select 1 from public.crews c where c.id = crew_id and public.has_org_permission(c.organization_id, 'schedule.manage')))
  with check (exists (select 1 from public.crews c where c.id = crew_id and public.has_org_permission(c.organization_id, 'schedule.manage')));

create policy tasks_read on public.tasks for select to authenticated using (
  public.can_view_project_internal(project_id) or (customer_visible and public.is_project_customer(project_id))
);
create policy tasks_write on public.tasks for all to authenticated
  using (public.has_project_permission(project_id, 'tasks.manage'))
  with check (public.has_project_permission(project_id, 'tasks.manage'));
create policy task_events_read on public.task_events for select to authenticated
  using (exists (select 1 from public.tasks t where t.id = task_id and public.can_view_project_internal(t.project_id)));

create policy assignments_read on public.crew_assignments for select to authenticated using (
  public.has_org_permission(organization_id, 'schedule.manage')
  or public.has_org_permission(organization_id, 'projects.view_all')
  or user_id = auth.uid()
  or exists (select 1 from public.crew_members cm where cm.crew_id = crew_assignments.crew_id and cm.user_id = auth.uid())
);
create policy assignments_write on public.crew_assignments for all to authenticated
  using (public.has_org_permission(organization_id, 'schedule.manage'))
  with check (public.has_org_permission(organization_id, 'schedule.manage'));

create policy shifts_read on public.shifts for select to authenticated using (
  user_id = auth.uid() or public.has_org_permission(organization_id, 'time.view_all')
  or exists (select 1 from public.time_entries te where te.shift_id = shifts.id and te.project_id is not null
             and public.has_project_permission(te.project_id, 'time.view_assigned'))
);
create policy time_entries_read on public.time_entries for select to authenticated using (
  user_id = auth.uid() or public.has_org_permission(organization_id, 'time.view_all')
  or (project_id is not null and public.has_project_permission(project_id, 'time.view_assigned'))
);
create policy corrections_read on public.time_entry_corrections for select to authenticated
  using (user_id = auth.uid() or requested_by = auth.uid() or public.has_org_permission(organization_id, 'time.approve'));
create policy timesheets_read on public.timesheet_approvals for select to authenticated
  using (user_id = auth.uid() or public.has_org_permission(organization_id, 'time.approve'));

-- ---------------------------------------------------------------------------
-- Field operations
-- ---------------------------------------------------------------------------
create policy daily_reports_read on public.daily_reports for select to authenticated
  using (public.can_view_project_internal(project_id));
create policy daily_reports_insert on public.daily_reports for insert to authenticated
  with check (public.can_view_project_internal(project_id) and author_id = auth.uid() and status <> 'published');
create policy daily_reports_update_draft on public.daily_reports for update to authenticated
  using (public.can_view_project_internal(project_id) and status <> 'published' and (author_id = auth.uid() or public.has_project_permission(project_id, 'reports.publish')))
  with check (status <> 'published' or public.has_project_permission(project_id, 'reports.publish'));

create policy issues_read on public.issues for select to authenticated using (public.can_view_project_internal(project_id));
create policy issues_insert on public.issues for insert to authenticated
  with check (public.can_view_project_internal(project_id) and reporter_id = auth.uid());
create policy issues_update on public.issues for update to authenticated
  using (public.has_project_permission(project_id, 'issues.manage') or (assignee_id = auth.uid() and public.can_view_project_internal(project_id)))
  with check (public.has_project_permission(project_id, 'issues.manage') or (assignee_id = auth.uid() and public.can_view_project_internal(project_id)));
create policy issue_events_read on public.issue_events for select to authenticated
  using (exists (select 1 from public.issues i where i.id = issue_id and public.can_view_project_internal(i.project_id)));
create policy issue_events_comment on public.issue_events for insert to authenticated
  with check (kind in ('comment', 'attachment') and actor_id = auth.uid()
              and exists (select 1 from public.issues i where i.id = issue_id and public.can_view_project_internal(i.project_id)));

create policy photos_read on public.progress_photos for select to authenticated using (
  public.can_view_project_internal(project_id) or (customer_visible and public.is_project_customer(project_id))
);
create policy photos_insert on public.progress_photos for insert to authenticated
  with check (public.can_view_project_internal(project_id) and uploaded_by = auth.uid());
create policy photos_update on public.progress_photos for update to authenticated
  using (uploaded_by = auth.uid() or public.has_project_permission(project_id, 'projects.manage'))
  with check (public.can_view_project_internal(project_id));

-- ---------------------------------------------------------------------------
-- Messaging
-- ---------------------------------------------------------------------------
create policy conversations_read on public.conversations for select to authenticated using (public.can_access_conversation(id));
create policy conversations_insert on public.conversations for insert to authenticated with check (
  created_by = auth.uid() and (
    (kind = 'org_channel' and public.has_org_permission(organization_id, 'messaging.org'))
    or (kind = 'crew_channel' and public.has_org_permission(organization_id, 'schedule.manage'))
    or (kind = 'direct' and public.is_org_member(organization_id))
    or (kind = 'project_channel' and public.has_project_permission(project_id, 'projects.manage'))
    or (kind = 'customer' and (public.has_project_permission(project_id, 'projects.manage') or public.is_project_customer(project_id)))
  )
);
create policy conversation_members_read on public.conversation_members for select to authenticated
  using (user_id = auth.uid() or public.can_access_conversation(conversation_id));
create policy conversation_members_insert on public.conversation_members for insert to authenticated
  with check (exists (select 1 from public.conversations c where c.id = conversation_id and c.created_by = auth.uid())
              or exists (select 1 from public.conversations c where c.id = conversation_id and c.project_id is not null
                         and public.has_project_permission(c.project_id, 'projects.manage')));
create policy conversation_members_update_self on public.conversation_members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Hard boundary: nobody outside the organization can ever be added to an internal conversation.
create or replace function public.check_conversation_member() returns trigger
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select * into c from public.conversations where id = new.conversation_id;
  if c.is_internal and not exists (
      select 1 from public.organization_members m
      where m.organization_id = c.organization_id and m.user_id = new.user_id and m.status = 'active') then
    raise exception 'only organization members may join internal conversations' using errcode = '42501';
  end if;
  if c.kind = 'customer' and not exists (
      select 1 from public.projects p where p.id = c.project_id and (
        p.owner_user_id = new.user_id
        or exists (select 1 from public.project_members pm where pm.project_id = p.id and pm.user_id = new.user_id)
        or exists (select 1 from public.organization_members m where m.organization_id = p.organization_id and m.user_id = new.user_id and m.status = 'active'))) then
    raise exception 'customer conversations are limited to project participants' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger conversation_members_check before insert or update on public.conversation_members
  for each row execute function public.check_conversation_member();

create policy messages_read on public.messages for select to authenticated using (public.can_access_conversation(conversation_id));
create policy messages_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and kind <> 'system' and public.can_access_conversation(conversation_id));
create policy messages_update_own on public.messages for update to authenticated
  using (sender_id = auth.uid()) with check (sender_id = auth.uid());

create policy notifications_own on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_mark_read on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Estimating, materials, bids
-- ---------------------------------------------------------------------------
create policy materials_read on public.materials for select to authenticated
  using (organization_id is null or public.is_org_member(organization_id));
create policy materials_write on public.materials for all to authenticated
  using (organization_id is not null and public.has_org_permission(organization_id, 'estimates.manage'))
  with check (organization_id is not null and public.has_org_permission(organization_id, 'estimates.manage'));

create policy price_books_all on public.price_books for all to authenticated
  using (public.has_org_permission(organization_id, 'estimates.manage'))
  with check (public.has_org_permission(organization_id, 'estimates.manage'));
create policy price_book_items_all on public.price_book_items for all to authenticated
  using (exists (select 1 from public.price_books b where b.id = price_book_id and public.has_org_permission(b.organization_id, 'estimates.manage')))
  with check (exists (select 1 from public.price_books b where b.id = price_book_id and public.has_org_permission(b.organization_id, 'estimates.manage')));

create policy selections_read on public.material_selections for select to authenticated using (public.can_view_project(project_id));
create policy selections_write on public.material_selections for all to authenticated
  using (public.is_project_customer(project_id) or public.has_project_permission(project_id, 'projects.manage'))
  with check (public.is_project_customer(project_id) or public.has_project_permission(project_id, 'projects.manage'));

create policy estimates_read on public.estimates for select to authenticated using (
  (organization_id is null and public.can_view_project(project_id))
  or (organization_id is not null and public.has_org_permission(organization_id, 'estimates.manage'))
);
create policy estimates_write_engine on public.estimates for all to authenticated
  using (organization_id is null and public.is_project_customer(project_id))
  with check (organization_id is null and public.is_project_customer(project_id));
create policy estimates_write_contractor on public.estimates for all to authenticated
  using (organization_id is not null and public.has_org_permission(organization_id, 'estimates.manage'))
  with check (organization_id is not null and public.has_org_permission(organization_id, 'estimates.manage'));

create policy estimate_items_read on public.estimate_items for select to authenticated
  using (exists (select 1 from public.estimates e where e.id = estimate_id));  -- inherits estimates_read
create policy estimate_items_write on public.estimate_items for all to authenticated
  using (exists (select 1 from public.estimates e where e.id = estimate_id and (
           (e.organization_id is null and public.is_project_customer(e.project_id))
           or (e.organization_id is not null and public.has_org_permission(e.organization_id, 'estimates.manage')))))
  with check (exists (select 1 from public.estimates e where e.id = estimate_id and (
           (e.organization_id is null and public.is_project_customer(e.project_id))
           or (e.organization_id is not null and public.has_org_permission(e.organization_id, 'estimates.manage')))));

create policy bids_read on public.bids for select to authenticated using (
  public.has_org_permission(organization_id, 'estimates.manage') or public.has_org_permission(organization_id, 'crm.manage')
  or (status <> 'draft' and public.is_project_customer(project_id))
);
create policy bids_write on public.bids for all to authenticated
  using (public.has_org_permission(organization_id, 'estimates.manage') and status in ('draft', 'submitted', 'withdrawn'))
  with check (public.has_org_permission(organization_id, 'estimates.manage') and status in ('draft', 'submitted', 'withdrawn'));
create policy bid_items_read on public.bid_items for select to authenticated
  using (exists (select 1 from public.bids b where b.id = bid_id));
create policy bid_items_write on public.bid_items for all to authenticated
  using (exists (select 1 from public.bids b where b.id = bid_id and b.status = 'draft' and public.has_org_permission(b.organization_id, 'estimates.manage')))
  with check (exists (select 1 from public.bids b where b.id = bid_id and b.status = 'draft' and public.has_org_permission(b.organization_id, 'estimates.manage')));

create policy purchase_orders_read on public.purchase_orders for select to authenticated using (public.can_view_project_internal(project_id));
create policy purchase_orders_write on public.purchase_orders for all to authenticated
  using (public.has_project_permission(project_id, 'projects.manage'))
  with check (public.has_project_permission(project_id, 'projects.manage'));

-- ---------------------------------------------------------------------------
-- Agreements (reads only; transitions via RPC)
-- ---------------------------------------------------------------------------
create policy decisions_read on public.decisions for select to authenticated using (public.can_view_project(project_id));
create policy decisions_propose on public.decisions for insert to authenticated
  with check (public.can_view_project(project_id) and proposed_by = auth.uid() and status = 'proposed');
create policy decision_approvals_read on public.decision_approvals for select to authenticated
  using (exists (select 1 from public.decisions d where d.id = decision_id and public.can_view_project(d.project_id)));
create policy scope_versions_read on public.scope_versions for select to authenticated using (public.can_view_project(project_id));

create policy contracts_read on public.contracts for select to authenticated using (
  public.can_view_project_internal(project_id) or (status <> 'draft' and public.is_project_customer(project_id))
);
create policy contracts_write on public.contracts for all to authenticated
  using (public.has_project_permission(project_id, 'contracts.manage') and status in ('draft', 'sent'))
  with check (public.has_project_permission(project_id, 'contracts.manage') and status in ('draft', 'sent'));
create policy contract_versions_read on public.contract_versions for select to authenticated
  using (exists (select 1 from public.contracts c where c.id = contract_id));
create policy contract_versions_write on public.contract_versions for insert to authenticated
  with check (exists (select 1 from public.contracts c where c.id = contract_id and public.has_project_permission(c.project_id, 'contracts.manage')));

create policy change_orders_read on public.change_orders for select to authenticated using (public.can_view_project_internal(project_id));
create policy change_orders_write on public.change_orders for all to authenticated
  using (public.has_project_permission(project_id, 'change_orders.manage') and status in ('draft', 'proposed'))
  with check (public.has_project_permission(project_id, 'change_orders.manage') and status in ('draft', 'proposed'));

-- ---------------------------------------------------------------------------
-- Finance & equipment
-- ---------------------------------------------------------------------------
create policy invoices_read on public.invoices for select to authenticated using (
  public.has_org_permission(organization_id, 'invoices.manage') or public.has_org_permission(organization_id, 'finance.view')
  or (status <> 'draft' and public.is_project_customer(project_id))
);
create policy invoices_write on public.invoices for all to authenticated
  using (public.has_org_permission(organization_id, 'invoices.manage'))
  with check (public.has_org_permission(organization_id, 'invoices.manage'));
create policy expenses_read on public.expenses for select to authenticated
  using (public.has_org_permission(organization_id, 'finance.view') or public.has_org_permission(organization_id, 'expenses.manage'));
create policy expenses_write on public.expenses for all to authenticated
  using (public.has_org_permission(organization_id, 'expenses.manage'))
  with check (public.has_org_permission(organization_id, 'expenses.manage'));
create policy budgets_read on public.project_budgets for select to authenticated using (public.has_org_permission(organization_id, 'finance.view'));
create policy budgets_write on public.project_budgets for all to authenticated
  using (public.has_org_permission(organization_id, 'finance.view') and public.has_project_permission(project_id, 'projects.manage'))
  with check (public.has_org_permission(organization_id, 'finance.view') and public.has_project_permission(project_id, 'projects.manage'));

create policy equipment_read on public.equipment for select to authenticated using (public.is_org_member(organization_id));
create policy equipment_write on public.equipment for all to authenticated
  using (public.has_org_permission(organization_id, 'equipment.manage'))
  with check (public.has_org_permission(organization_id, 'equipment.manage'));
create policy equipment_assign_read on public.equipment_assignments for select to authenticated using (public.is_org_member(organization_id));
create policy equipment_assign_write on public.equipment_assignments for all to authenticated
  using (public.has_org_permission(organization_id, 'equipment.manage'))
  with check (public.has_org_permission(organization_id, 'equipment.manage'));

-- ---------------------------------------------------------------------------
-- Billing & AI metering (reads only; writes by service role / RPC)
-- ---------------------------------------------------------------------------
create policy subscriptions_read on public.subscriptions for select to authenticated using (
  user_id = auth.uid() or (organization_id is not null and public.has_org_permission(organization_id, 'billing.manage'))
  or public.is_platform_admin()
);
create policy ai_usage_read on public.ai_usage_events for select to authenticated using (
  user_id = auth.uid() or (organization_id is not null and public.has_org_permission(organization_id, 'billing.manage'))
  or public.is_platform_admin()
);
create policy credit_accounts_read on public.credit_accounts for select to authenticated using (
  user_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id)) or public.is_platform_admin()
);
create policy credit_tx_read on public.credit_transactions for select to authenticated
  using (exists (select 1 from public.credit_accounts a where a.id = account_id));
create policy image_allowances_read on public.image_allowances for select to authenticated
  using (exists (select 1 from public.credit_accounts a where a.id = account_id));

-- ---------------------------------------------------------------------------
-- Customer projections: safe column subsets for homeowners. Views run with owner rights, so each
-- one filters explicitly by is_project_customer() and customer visibility.
-- ---------------------------------------------------------------------------
create view public.customer_daily_reports with (security_barrier) as
  select id, project_id, report_date, customer_summary as summary, published_at
  from public.daily_reports
  where status = 'published' and customer_visible and public.is_project_customer(project_id);

create view public.customer_issues with (security_barrier) as
  select id, project_id, number, title, category, severity, status, change_order_id, created_at, resolved_at
  from public.issues
  where customer_visible and public.is_project_customer(project_id);

create view public.customer_change_orders with (security_barrier) as
  select id, project_id, number, title, description, reason, amount_cents, schedule_delta_days, status,
         contractor_approved_at, customer_approved_at, applied_scope_version_id, created_at
  from public.change_orders
  where status <> 'draft' and public.is_project_customer(project_id);

create view public.customer_estimate_items with (security_barrier) as
  select i.id, i.estimate_id, i.category, i.description, i.quantity, i.unit, i.unit_cost_cents, i.waste_pct, i.total_cents, i.confidence, i.sort_order
  from public.estimate_items i join public.estimates e on e.id = i.estimate_id
  where not i.internal_only and e.organization_id is null and public.is_project_customer(e.project_id);

revoke all on public.customer_daily_reports, public.customer_issues, public.customer_change_orders, public.customer_estimate_items from anon;
grant select on public.customer_daily_reports, public.customer_issues, public.customer_change_orders, public.customer_estimate_items to authenticated;
