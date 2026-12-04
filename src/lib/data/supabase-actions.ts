"use client";
/**
 * Connected-mode adapter: maps each demo-store Action onto the Supabase RPC or table write that performs it
 * under RLS. The demo dataset uses the same UUIDs as supabase/seed.sql, so seeded records line up.
 *
 * Status: typed and compiled; not exercised end-to-end until a Supabase project is configured (see ROADMAP).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Action } from "@/lib/demo/state";

export type RemoteContext = { db: SupabaseClient; organizationId: string; userId: string };
export class UnsupportedRemoteAction extends Error {}

async function ok<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data;
}

/** Offline replays pass the outbox id as client_ref so a retried request is applied at most once. */
export async function remoteDispatch(ctx: RemoteContext, a: Action, clientRef: string = crypto.randomUUID()): Promise<unknown> {
  const { db } = ctx;
  switch (a.type) {
    case "clock":
      return a.action === "clock_in"
        ? ok(db.rpc("clock_in", { p_project: a.projectId, p_task: a.taskId ?? null, p_client_ref: clientRef, p_client_time: a.at ?? null }))
        : ok(db.rpc("transition_shift", { p_action: a.action, p_client_ref: clientRef }));
    case "task_status":
      return ok(db.rpc("set_task_status", { p_task: a.taskId, p_status: a.status }));
    case "report_issue":
      return ok(db.from("issues").insert({ organization_id: ctx.organizationId, project_id: a.projectId, reporter_id: ctx.userId, ...a.issue }).select().single());
    case "issue_status":
      return ok(db.rpc("update_issue", { p_issue: a.issueId, p_patch: { status: a.status } }));
    case "update_issue": {
      const p = a.patch;
      return ok(db.rpc("update_issue", { p_issue: a.issueId, p_patch: {
        ...(p.assigneeId !== undefined && { assignee_id: p.assigneeId ?? "" }), ...(p.severity && { severity: p.severity }), ...(p.priority && { priority: p.priority }),
        ...(p.customerVisible !== undefined && { customer_visible: p.customerVisible }), ...(p.costImpactCents !== undefined && { cost_impact_cents: p.costImpactCents }),
        ...(p.scheduleImpactDays !== undefined && { schedule_impact_days: p.scheduleImpactDays }) } }));
    }
    case "propose_co_from_issue": {
      const { data: issue } = await db.from("issues").select("project_id").eq("id", a.issueId).single();
      return ok(db.rpc("propose_change_order", { p_project: issue?.project_id, p_title: a.title, p_description: a.description, p_amount_cents: a.amountCents, p_schedule_days: a.days, p_issue: a.issueId }));
    }
    case "decide_co":
      return ok(db.rpc("decide_change_order", { p_change_order: a.id, p_approve: a.approve }));
    case "decide_decision":
      return ok(db.rpc("decide_decision", { p_decision: a.id, p_approve: a.approve }));
    case "message":
      return ok(db.from("messages").insert({ conversation_id: a.conversationId, sender_id: ctx.userId, body: a.body }));
    case "create_customer": {
      const c = await ok(db.from("customers").insert({ organization_id: ctx.organizationId, created_by: ctx.userId, full_name: a.customer.fullName, email: a.customer.email,
        phone: a.customer.phone, address_line1: a.customer.address, city: a.customer.city, source: a.customer.source }).select("id").single());
      const token = a.invite && a.customer.email ? await ok(db.rpc("create_customer_invite", { p_customer: (c as { id: string }).id })) : null;
      return { id: (c as { id: string }).id, inviteLink: token ? `${a.origin}/home/?invite=${token}` : null }; // token is shown once, never stored
    }
    case "resend_invite":
      return ok(db.rpc("create_customer_invite", { p_customer: a.customerId }));
    case "create_project": {
      const p = a.project;
      return ok(db.from("projects").insert({ organization_id: ctx.organizationId, customer_id: p.customerId, title: p.title, category: p.category, address_line1: p.address, city: p.city,
        start_date: p.startDate, target_completion_date: p.targetDate, description: p.description, status: "scheduled", created_by: ctx.userId }).select().single());
    }
    case "create_task":
      return ok(db.from("tasks").insert({ organization_id: ctx.organizationId, project_id: a.task.projectId, title: a.task.title, phase: a.task.phase, assigned_to: a.task.assignedTo ?? null,
        scheduled_date: a.task.date, estimated_hours: a.task.hours, customer_visible: a.task.customerVisible, instructions: a.task.instructions }).select().single());
    case "update_task":
      return ok(db.from("tasks").update({
        ...(a.patch.assignedTo !== undefined && { assigned_to: a.patch.assignedTo ?? null }), ...(a.patch.date && { scheduled_date: a.patch.date }),
        ...(a.patch.hours !== undefined && { estimated_hours: a.patch.hours }), ...(a.patch.customerVisible !== undefined && { customer_visible: a.patch.customerVisible }),
        ...(a.patch.instructions !== undefined && { instructions: a.patch.instructions }), ...(a.patch.title && { title: a.patch.title }) }).eq("id", a.taskId));
    case "create_assignment":
      return ok(db.from("crew_assignments").insert({ organization_id: ctx.organizationId, project_id: a.assignment.projectId, user_id: a.assignment.personId,
        starts_at: a.assignment.start, ends_at: a.assignment.end, kind: a.assignment.kind, notes: a.assignment.notes, created_by: ctx.userId }).select().single());
    case "move_assignment":
      return ok(db.rpc("move_assignment", { p_assignment: a.id, p_user: a.personId, p_day_delta: a.dayDelta }));
    case "cancel_assignment":
      return ok(db.from("crew_assignments").update({ status: "cancelled" }).eq("id", a.id));
    case "create_lead":
      return ok(db.from("leads").insert({ organization_id: ctx.organizationId, title: a.lead.title, source: a.lead.source, estimated_value_cents: a.lead.valueCents,
        probability_pct: a.lead.probability, next_action: a.lead.next, city: a.lead.city, assigned_to: ctx.userId }));
    case "move_lead":
      return ok(db.from("leads").update({ stage: a.stage }).eq("id", a.id));
    case "decide_correction":
      return ok(db.rpc("decide_time_correction", { p_correction: a.id, p_approve: a.approve }));
    case "decide_timesheet": {
      const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      return ok(db.rpc("approve_timesheet", { p_user: a.userId, p_week_start: d.toISOString().slice(0, 10), p_approve: a.approve }));
    }
    case "notifications_read":
      return ok(db.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", ctx.userId).is("read_at", null));
    case "request_correction":
    case "invite_employee":
    case "photo":
      // request_correction needs the specific time_entry id; invites need a server-side auth invite (service role);
      // photos upload to Storage via a signed URL first. These land with the Phase 2b server routes.
      throw new UnsupportedRemoteAction(`${a.type} requires a server route in connected mode`);
    default:
      // Local-only UI actions (persona, workflow, outbox bookkeeping, reset) have no remote effect.
      return null;
  }
}
