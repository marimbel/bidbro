-- Reference/configuration data required by the application (not demo data).
-- Plans, entitlements and AI pricing are editable by platform admins at runtime.

insert into public.permissions(key, description) values
  ('org.manage', 'Edit company profile and settings'),
  ('members.manage', 'Invite, remove and change roles of employees'),
  ('billing.manage', 'Manage subscription, credits and AI spending'),
  ('audit.view', 'View the audit log'),
  ('projects.view_all', 'See every company project (otherwise only assigned)'),
  ('projects.manage', 'Create and edit projects, sites and project membership'),
  ('tasks.manage', 'Create, assign and edit tasks'),
  ('crm.manage', 'Manage customers, leads and the sales pipeline'),
  ('estimates.manage', 'Create estimates, proposals and price books'),
  ('schedule.manage', 'Create and change crew schedules'),
  ('time.view_all', 'See all employee time entries'),
  ('time.view_assigned', 'See time entries on assigned projects'),
  ('time.approve', 'Approve timesheets and corrections'),
  ('pay_rates.view', 'View and edit employee pay rates'),
  ('finance.view', 'View job costing, margins and profitability'),
  ('expenses.manage', 'Record expenses'),
  ('invoices.manage', 'Create and send invoices'),
  ('issues.manage', 'Triage, assign and close issues'),
  ('reports.publish', 'Review and publish daily reports'),
  ('contracts.manage', 'Draft and send contracts'),
  ('change_orders.manage', 'Prepare and approve change orders for the company'),
  ('equipment.manage', 'Manage equipment and inventory'),
  ('messaging.org', 'Use organization-wide channels'),
  ('ai.use', 'Use Ask Bro AI features');

insert into public.roles(key, name, scope, description, rank) values
  ('owner', 'Organization owner', 'organization', 'Full control including billing and roles', 100),
  ('admin', 'Administrator', 'organization', 'Full operational control', 90),
  ('project_manager', 'Project manager', 'organization', 'Runs projects, schedules, approvals and job costing', 70),
  ('estimator', 'Estimator', 'organization', 'Leads, estimates and proposals', 60),
  ('office_admin', 'Office administrator', 'organization', 'Customers, invoicing, payroll preparation', 60),
  ('foreman', 'Foreman', 'organization', 'Leads crews on assigned projects', 50),
  ('employee', 'Employee', 'organization', 'Field employee: assigned jobs only', 20),
  ('subcontractor', 'Subcontractor', 'organization', 'External trade partner: assigned jobs only', 10),
  ('homeowner', 'Homeowner', 'project', 'Customer-side project participant', 0),
  ('platform_admin', 'Platform administrator', 'platform', 'BidBro staff', 1000);

insert into public.role_permissions(role_key, permission_key)
select 'owner', key from public.permissions
union all select 'admin', key from public.permissions where key <> 'billing.manage'
union all select 'project_manager', unnest(array['projects.view_all','projects.manage','tasks.manage','crm.manage','estimates.manage',
  'schedule.manage','time.view_all','time.approve','finance.view','expenses.manage','issues.manage','reports.publish',
  'contracts.manage','change_orders.manage','equipment.manage','messaging.org','ai.use'])
union all select 'estimator', unnest(array['projects.view_all','crm.manage','estimates.manage','messaging.org','ai.use'])
union all select 'office_admin', unnest(array['projects.view_all','crm.manage','invoices.manage','expenses.manage','time.view_all',
  'pay_rates.view','schedule.manage','members.manage','messaging.org','ai.use'])
union all select 'foreman', unnest(array['tasks.manage','issues.manage','reports.publish','time.view_assigned','messaging.org','ai.use'])
union all select 'employee', unnest(array['messaging.org','ai.use'])
union all select 'subcontractor', unnest(array['ai.use']);

-- Plans (prices in cents). Stripe price ids are filled in per environment.
insert into public.subscription_plans(key, audience, name, price_cents, billing_interval, seats, active_projects, monthly_credits, monthly_images, pass_days, sort_order) values
  ('home_free', 'home', 'Home Free', 0, 'month', 1, 1, 0, 3, null, 10),
  ('home_plus', 'home', 'Home Plus', 1499, 'month', 1, 5, 100, 30, null, 20),
  ('home_project_pass', 'home', 'Home Project Pass', 3900, 'one_time', 1, 1, 200, 60, 90, 30),
  ('contractor_starter', 'contractor', 'Contractor Starter', 2900, 'month', 3, 5, 150, 10, null, 40),
  ('contractor_professional', 'contractor', 'Contractor Professional', 7900, 'month', 10, 25, 500, 40, null, 50),
  ('contractor_business', 'contractor', 'Contractor Business', 17900, 'month', 30, 100, 1500, 100, null, 60);

insert into public.feature_entitlements(plan_id, feature_key)
select p.id, f from public.subscription_plans p, unnest(case p.key
  when 'home_free' then array['estimates.basic','contractor_discovery','messaging']
  when 'home_plus' then array['estimates.basic','estimates.advanced','material_comparison','budget_optimization','bid_comparison','contractor_discovery','messaging']
  when 'home_project_pass' then array['estimates.basic','estimates.advanced','material_comparison','budget_optimization','bid_comparison','contractor_discovery','messaging']
  when 'contractor_starter' then array['time_tracking','estimates','project_documentation','issue_tracking','messaging']
  when 'contractor_professional' then array['time_tracking','estimates','project_documentation','issue_tracking','messaging','crew_scheduling','advanced_reporting','job_costing','change_orders','customer_portal']
  when 'contractor_business' then array['time_tracking','estimates','project_documentation','issue_tracking','messaging','crew_scheduling','advanced_reporting','job_costing','change_orders','customer_portal','advanced_permissions','equipment','business_analytics','accounting_integrations']
end) as f;

insert into public.promotions(key, plan_id, name, price_cents, eligibility, expires_at, max_redemptions)
select 'founding_contractor', id, 'Founding Contractor — Professional', 3900,
       '{"new_organizations_only": true, "requires_verification": true}'::jsonb, '2027-06-30T23:59:59Z', 250
from public.subscription_plans where key = 'contractor_professional';

-- AI pricing placeholders. VERIFY against provider pricing pages before launch; model ids come from env vars,
-- these rows are keyed by the logical model name configured there.
insert into public.ai_model_pricing(provider, model, input_usd_per_mtok, output_usd_per_mtok, usd_per_image, source_note) values
  ('gemini', 'flash-lite', 0.25, 1.50, null, 'Placeholder from public Gemini API pricing (Dec 2026) — verify'),
  ('gemini', 'flash', 0.75, 3.75, null, 'Placeholder; introductory Flash pricing ends 2026-12-31 — verify'),
  ('gemini', 'pro', 2.00, 12.00, null, 'Placeholder for <=200K-token prompts — verify'),
  ('gemini', 'image', 0.50, 3.00, 0.067, 'Placeholder per ~1K image — verify current Nano Banana image pricing'),
  ('anthropic', 'claude', 3.00, 15.00, null, 'Optional provider placeholder — verify'),
  ('mock', 'mock', 0, 0, 0, 'Local mock provider; no external cost');

insert into public.usage_limits(key, value, description) values
  ('demo.session_credit_quota', 25, 'Bro Credits per public demo session'),
  ('demo.session_live_images', 0, 'Live image generations per public demo session (pre-generated images are free)'),
  ('ai.user_requests_per_minute', 10, 'Per-user AI request rate limit'),
  ('ai.org_requests_per_minute', 60, 'Per-organization AI request rate limit'),
  ('ai.max_concurrent_images', 2, 'Concurrent image generations per account'),
  ('ai.platform_daily_usd_cap', 50, 'Platform-wide daily provider spend cap (USD) — hard stop');

insert into public.pricing_sources(name, kind, provider_key, geographic_coverage, updated_on, confidence, is_demo, notes) values
  ('BidBro demonstration cost data', 'demo_seed', 'demo', 'US-CA (illustrative only)', '2026-12-01', 'low', true,
   'Fictional seeded figures for demonstration. Not current market prices.');
