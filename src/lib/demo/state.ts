// Pure demo-state model + reducer. Mirrors the database RPC rules so the in-browser demo behaves like
// the real backend (one active shift, mutual change-order approval, append-only scope versions).
import * as D from "./dataset";
import { relToDateString, relToIso, type Rel } from "./time";
import { assertTransition, clockState } from "../domain/time-tracking";
import { conflictIds, findConflicts, moveBlock, validateWindow } from "../domain/scheduling";
import { weekStart } from "./time";

export type Persona = "homeowner" | "contractor" | "crew";

export type Task = Omit<D.DemoTask, "date"> & { date: string; completedAt?: string };
export type Shift = { id: string; userId: string; start: string; end?: string };
export type TimeEntry = { id: string; userId: string; shiftId: string; projectId: string | null; taskId?: string; kind: "work" | "break"; start: string; end?: string; source?: "live" | "offline_sync" };
export type Issue = Omit<D.DemoIssue, "created" | "resolved"> & { created: string; resolved?: string };
export type ChangeOrder = Omit<(typeof D.changeOrders)[number], "contractorApproved" | "customerApproved"> & { contractorApproved?: string; customerApproved?: string };
export type Decision = { id: string; projectId: string; title: string; kind: string; costDeltaCents: number; status: "proposed" | "approved" | "rejected"; created: string; approvedBy: ("contractor" | "customer")[] };
export type Message = { id: string; conversationId: string; senderId: string; body: string; at: string };
export type Activity = { id: string; kind: string; title: string; actor: string; at: string; customerVisible: boolean };
export type Photo = { id: string; projectId: string; src: string; caption: string; kind: string; phase: string; at: string; by: string; customerVisible: boolean; issueId?: string; };
export type ScopeVersion = { version: number; summary: string; valueCents: number; from: string; created: string };
export type Customer = { id: string; fullName: string; email?: string; phone?: string; address?: string; city?: string; source: string; userId?: string;
  invite?: { status: "sent" | "accepted" | "expired"; link: string; expiresAt: string }; createdAt?: string };
export type Person = D.DemoUser & { status?: "active" | "invited" };
export type Assignment = { id: string; projectId: string | null; personId: string; start: string; end: string; kind: "work" | "inspection" | "delivery" | "time_off"; notes?: string; status: "scheduled" | "cancelled" };
export type AssignmentEvent = { id: string; assignmentId: string; actorId: string; at: string; summary: string };
export type Lead = Omit<(typeof D.leads)[number], "nextAt"> & { nextAt?: Rel };
export type Correction = { id: string; userId: string; requestedBy: string; reason: string; original: string; revised: string; status: "pending" | "approved" | "rejected"; decidedBy?: string; at: string };
export type TimesheetDecision = { status: "approved" | "rejected"; by: string; at: string };
export type OutboxItem = { id: string; action: Action; label: string; recordedAt: string; status: "queued" | "conflict"; error?: string };
export type Notification = { id: string; userId: string; title: string; body?: string; link?: string; at: string; read?: boolean };

export type DemoState = {
  version: 2;
  createdAt: string;
  persona: Persona;
  crewUserId: string;
  tasks: Task[];
  shifts: Shift[];
  timeEntries: TimeEntry[];
  issues: Issue[];
  changeOrders: ChangeOrder[];
  decisions: Decision[];
  scopeVersions: ScopeVersion[];
  currentContractCents: number;
  messages: Message[];
  activity: Activity[];
  photos: Photo[];
  aiCreditsUsed: number;
  workflow: Record<string, boolean>; // connected-demo checklist
  // Phase 2 — editable business records
  customers: Customer[];
  projects: D.DemoProject[];
  people: Person[];
  assignments: Assignment[];
  assignmentEvents: AssignmentEvent[];
  leads: Lead[];
  corrections: Correction[];
  timesheets: Record<string, TimesheetDecision>; // key: `${userId}:${weekStartDate}`
  notifications: Notification[];
  outbox: OutboxItem[]; // offline crew actions awaiting sync (client_ref = id)
};

let seq = 0;
export const newId = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

/**
 * Today's seeded events (06:30–10:30) are compressed toward "now" when the demo is opened early in the day,
 * so nothing appears to have happened in the future.
 */
function demoClock(now: Date) {
  const start = 6.5 * 60, latest = 10.5 * 60;
  const nowMin = now.getHours() * 60 + now.getMinutes() - 5;
  const k = nowMin >= latest ? 1 : Math.max(0.15, (nowMin - start) / (latest - start));
  return (r: Rel): Rel => {
    if (r.d !== 0 || k === 1) return r;
    const m = (r.h ?? 0) * 60 + (r.m ?? 0);
    return m <= start ? r : { d: 0, h: 0, m: Math.round(start + (m - start) * k) };
  };
}

export function initialState(now = new Date()): DemoState {
  const clock = demoClock(now);
  const iso = (r: Rel) => relToIso(clock(r), now);
  return {
    version: 2,
    createdAt: now.toISOString(),
    persona: "contractor",
    crewUserId: D.U.tyrell.id,
    tasks: D.tasks.map((t) => ({ ...t, date: relToDateString(t.date, now) })),
    shifts: D.shifts.map((s) => ({ id: s.id, userId: s.userId, start: iso(s.start), end: s.end && iso(s.end) })),
    timeEntries: D.timeEntries.map((e) => ({ ...e, start: iso(e.start), end: e.end && iso(e.end) })),
    issues: D.issues.map((i) => ({ ...i, created: iso(i.created), resolved: i.resolved && iso(i.resolved) })),
    changeOrders: D.changeOrders.map((c) => ({ ...c, contractorApproved: c.contractorApproved && iso(c.contractorApproved), customerApproved: c.customerApproved && iso(c.customerApproved) })),
    decisions: D.decisions.map((d) => ({ ...d, status: d.status as Decision["status"], approvedBy: [...d.approvedBy], created: iso(d.created) })),
    scopeVersions: D.scopeVersions.map((s) => ({ ...s, created: iso(s.created) })),
    currentContractCents: D.projects[0].currentContractCents!,
    messages: D.messages.map((m) => ({ ...m, at: iso(m.at) })),
    activity: D.activitySeed.map((a, i) => ({ id: `seed-${i}`, kind: a.kind, title: a.title, actor: a.actor, at: iso(a.at), customerVisible: a.customerVisible })),
    photos: D.photos.map((p) => ({ ...p, at: iso(p.at) })),
    aiCreditsUsed: 0,
    workflow: { homeownerProject: true, design: true, estimate: true, lead: true, proposal: true, accepted: true, scheduled: true },
    customers: D.customers.filter((c) => c.orgId === D.IDS.org).map((c) => ({ ...c, invite: "userId" in c ? { status: "accepted" as const, link: "", expiresAt: "" } : undefined })),
    projects: D.projects.filter((p) => p.orgId === D.IDS.org).map((p) => ({ ...p })),
    people: D.users.map((u) => ({ ...u, status: "active" as const })),
    assignments: seedAssignments(iso),
    assignmentEvents: [],
    leads: D.leads.map((l) => ({ ...l })),
    corrections: D.pendingCorrections.map((c) => ({ id: c.id, userId: c.userId, requestedBy: c.requestedBy, reason: c.reason, original: c.original, revised: c.revised, status: "pending" as const, at: iso({ d: -1, h: 17 }) })),
    timesheets: {},
    outbox: [],
    notifications: [
      { id: "seed-n1", userId: D.U.dana.id, title: "Change order #1 needs your approval", body: "Replace water-damaged subfloor · +$1,850", link: "/home/agreements", at: iso({ d: -1, h: 15, m: 12 }) },
      { id: "seed-n2", userId: D.U.priya.id, title: "Sam Patel requested a time correction", link: "/pro/time", at: iso({ d: -1, h: 17 }) },
      { id: "seed-n3", userId: D.U.tyrell.id, title: "You're on the Whitfield job all week", body: "Crew A · 7:00 AM", link: "/crew/more", at: iso({ d: -2, h: 16 }) },
    ],
  };
}

function seedAssignments(iso: (r: Rel) => string): Assignment[] {
  const crew = D.crews[0];
  const out: Assignment[] = D.assignments.flatMap((a) => (a.crewId ? crew.members : [a.userId!]).map((personId) => ({
    id: `${a.id}:${personId}`, projectId: a.projectId, personId, start: iso(a.start), end: iso(a.end), kind: a.kind, notes: a.notes, status: "scheduled" as const,
  })));
  out.push({ id: "pto-ana", projectId: null, personId: D.U.ana.id, start: iso({ d: 4, h: 7 }), end: iso({ d: 4, h: 16 }), kind: "time_off", notes: "Approved time off", status: "scheduled" });
  return out;
}

export type Action =
  | { type: "persona"; persona: Persona; crewUserId?: string }
  | { type: "clock"; action: "clock_in" | "break_start" | "break_end" | "clock_out"; userId: string; projectId?: string; taskId?: string; offline?: boolean; at?: string }
  | { type: "task_status"; taskId: string; status: Task["status"]; actorId: string }
  | { type: "report_issue"; issue: Pick<Issue, "title" | "description" | "category" | "severity" | "location">; projectId: string; reporterId: string; photoId?: string }
  | { type: "issue_status"; issueId: string; status: Issue["status"] }
  | { type: "propose_co_from_issue"; issueId: string; amountCents: number; days: number; title: string; description: string; actorId: string }
  | { type: "decide_co"; id: string; side: "contractor" | "customer"; approve: boolean; actorId: string }
  | { type: "decide_decision"; id: string; side: "contractor" | "customer"; approve: boolean; actorId: string }
  | { type: "message"; conversationId: string; senderId: string; body: string }
  | { type: "photo"; photo: Omit<Photo, "id" | "at">; actorId: string }
  | { type: "ai_credit"; amount: number }
  | { type: "workflow"; key: string }
  | { type: "create_customer"; customer: Pick<Customer, "fullName" | "email" | "phone" | "address" | "city" | "source">; invite: boolean; origin: string }
  | { type: "resend_invite"; customerId: string; origin: string }
  | { type: "create_project"; project: { customerId: string; title: string; category: string; address: string; city: string; startDate: string; targetDate: string; contractCents?: number; description?: string }; actorId: string }
  | { type: "create_task"; task: { projectId: string; title: string; phase: string; assignedTo?: string; date: string; hours: number; customerVisible: boolean; instructions?: string }; actorId: string }
  | { type: "update_task"; taskId: string; patch: Partial<Pick<Task, "assignedTo" | "date" | "hours" | "customerVisible" | "instructions" | "title">>; actorId: string }
  | { type: "invite_employee"; person: { fullName: string; email: string; role: string; title: string; trades: string[]; hourlyRateCents?: number } }
  | { type: "create_assignment"; assignment: Omit<Assignment, "id" | "status">; actorId: string }
  | { type: "move_assignment"; id: string; personId: string; dayDelta: number; actorId: string }
  | { type: "cancel_assignment"; id: string; actorId: string }
  | { type: "create_lead"; lead: { title: string; customer: string; city: string; source: string; valueCents: number; probability: number; next: string }; actorId: string }
  | { type: "move_lead"; id: string; stage: string }
  | { type: "update_issue"; issueId: string; patch: Partial<Pick<Issue, "assigneeId" | "severity" | "priority" | "customerVisible" | "costImpactCents" | "scheduleImpactDays">>; actorId: string }
  | { type: "request_correction"; userId: string; reason: string; original: string; revised: string }
  | { type: "decide_correction"; id: string; approve: boolean; actorId: string }
  | { type: "decide_timesheet"; userId: string; approve: boolean; actorId: string }
  | { type: "notifications_read"; userId: string }
  | { type: "outbox_add"; item: OutboxItem }
  | { type: "outbox_replay" }
  | { type: "outbox_discard"; id: string }
  | { type: "reset" };

const nowIso = () => new Date().toISOString();
const userName = (id: string) => D.users.find((u) => u.id === id)?.fullName ?? "Someone";
const log = (s: DemoState, a: Omit<Activity, "id" | "at">): DemoState => ({ ...s, activity: [{ ...a, id: newId("act"), at: nowIso() }, ...s.activity] });

const notify = (s: DemoState, n: Omit<Notification, "id" | "at">): DemoState => ({ ...s, notifications: [{ ...n, id: newId("ntf"), at: nowIso() }, ...s.notifications] });
const PM = D.U.priya.id, FOREMAN = D.U.luis.id;
const dayDiff = (date: string) => Math.round((Date.parse(date + "T12:00:00") - new Date(new Date().toDateString()).getTime() - 12 * 3_600_000) / 86_400_000);
const short = (iso: string) => new Date(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
function inviteLink(origin: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  const token = btoa(String.fromCharCode(...bytes)).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" })[c]!);
  // Production stores only a hash of the token (customers.invite_token_hash) and expires it after 7 days.
  return { status: "sent" as const, link: `${origin}/home/?invite=${token}`, expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString() };
}
export const scheduleConflicts = (s: DemoState) => findConflicts(s.assignments);
export const conflictSet = (s: DemoState) => conflictIds(scheduleConflicts(s));

export function openSegment(s: DemoState, userId: string): TimeEntry | undefined {
  const shift = s.shifts.find((x) => x.userId === userId && !x.end);
  return shift ? s.timeEntries.find((e) => e.shiftId === shift.id && !e.end) : undefined;
}

export function reducer(s: DemoState, a: Action): DemoState {
  switch (a.type) {
    case "reset":
      return { ...initialState(), persona: s.persona };
    case "persona":
      return { ...s, persona: a.persona, crewUserId: a.crewUserId ?? s.crewUserId };
    case "clock": {
      const open = openSegment(s, a.userId);
      const state = clockState(open && { userId: a.userId, projectId: open.projectId, kind: open.kind, startedAt: new Date(open.start) });
      assertTransition(state, a.action);
      // Replayed offline events keep the time they happened on the device (like clock_in's p_client_time).
      const t = a.at ?? nowIso();
      const source = a.offline ? "offline_sync" : "live";
      let shifts = s.shifts, entries = s.timeEntries.map((e) => (open && e.id === open.id ? { ...e, end: t } : e));
      let next = s;
      if (a.action === "clock_in") {
        const shiftId = newId("shift");
        shifts = [...shifts, { id: shiftId, userId: a.userId, start: t }];
        entries = [...entries, { id: newId("te"), userId: a.userId, shiftId, projectId: a.projectId ?? D.IDS.project, taskId: a.taskId, kind: "work", start: t, source }];
        next = log(s, { kind: "arrival", title: `${userName(a.userId)} clocked in`, actor: a.userId, customerVisible: false });
      } else if (a.action === "break_start") {
        entries = [...entries, { id: newId("te"), userId: a.userId, shiftId: open!.shiftId, projectId: null, kind: "break", start: t, source }];
      } else if (a.action === "break_end") {
        const last = [...s.timeEntries].reverse().find((e) => e.shiftId === open!.shiftId && e.kind === "work");
        entries = [...entries, { id: newId("te"), userId: a.userId, shiftId: open!.shiftId, projectId: last?.projectId ?? D.IDS.project, taskId: last?.taskId, kind: "work", start: t, source }];
      } else {
        shifts = shifts.map((x) => (x.id === open!.shiftId ? { ...x, end: t } : x));
        next = log(s, { kind: "departure", title: `${userName(a.userId)} clocked out`, actor: a.userId, customerVisible: false });
      }
      return { ...next, shifts, timeEntries: entries, workflow: a.action === "clock_in" ? { ...next.workflow, clockedIn: true } : next.workflow };
    }
    case "task_status": {
      const task = s.tasks.find((t) => t.id === a.taskId);
      if (!task) return s;
      let next: DemoState = { ...s, tasks: s.tasks.map((t) => (t.id === a.taskId ? { ...t, status: a.status, completedAt: a.status === "done" ? nowIso() : undefined } : t)) };
      if (a.status === "done") {
        next = log(next, { kind: "task_completed", title: `Completed: ${task.title}`, actor: a.actorId, customerVisible: task.customerVisible });
        next = { ...next, workflow: { ...next.workflow, taskDone: true } };
      }
      return next;
    }
    case "report_issue": {
      const number = Math.max(0, ...s.issues.filter((i) => i.projectId === a.projectId).map((i) => i.number)) + 1;
      const issue: Issue = {
        ...a.issue, id: newId("issue"), projectId: a.projectId, number, priority: a.issue.severity === "critical" || a.issue.severity === "high" ? "p1" : "p3",
        status: "open", reporterId: a.reporterId, costImpactCents: 0, scheduleImpactDays: 0, customerVisible: false, created: nowIso(),
      };
      let next = log({ ...s, issues: [issue, ...s.issues] }, { kind: "issue_opened", title: `Issue BB-${number}: ${issue.title}`, actor: a.reporterId, customerVisible: false });
      for (const u of [FOREMAN, PM]) next = notify(next, { userId: u, title: `New ${issue.severity} issue BB-${number}`, body: `${issue.title} — reported by ${userName(a.reporterId)}`, link: "/pro/issues" });
      return { ...next, workflow: { ...next.workflow, issueReported: true } };
    }
    case "issue_status": {
      return { ...s, issues: s.issues.map((i) => (i.id === a.issueId ? { ...i, status: a.status, resolved: ["resolved", "closed"].includes(a.status) ? nowIso() : i.resolved } : i)),
        workflow: { ...s.workflow, issueReviewed: true } };
    }
    case "propose_co_from_issue": {
      const issue = s.issues.find((i) => i.id === a.issueId)!;
      const number = Math.max(0, ...s.changeOrders.map((c) => c.number)) + 1;
      const co: ChangeOrder = { id: newId("co"), projectId: issue.projectId, number, issueId: issue.id, title: a.title, description: a.description, reason: `Issue BB-${issue.number}`,
        amountCents: a.amountCents, internalCostCents: Math.round(a.amountCents * 0.62), scheduleDays: a.days, status: "proposed", contractorApproved: nowIso() };
      let next = log({ ...s, changeOrders: [...s.changeOrders, co], issues: s.issues.map((i) => (i.id === issue.id ? { ...i, changeOrderId: co.id, customerVisible: true, status: "awaiting_review" } : i)) },
        { kind: "change_order", title: `Change order #${number} proposed: ${a.title}`, actor: a.actorId, customerVisible: true });
      next = notify(next, { userId: D.U.dana.id, title: `Change order #${number} needs your approval`, body: a.title, link: "/home/agreements" });
      return { ...next, workflow: { ...next.workflow, coProposed: true } };
    }
    case "decide_co": {
      const co = s.changeOrders.find((c) => c.id === a.id);
      if (!co || co.status !== "proposed") return s;
      if (!a.approve) return { ...s, changeOrders: s.changeOrders.map((c) => (c.id === a.id ? { ...c, status: "rejected" } : c)) };
      const updated: ChangeOrder = { ...co, [a.side === "contractor" ? "contractorApproved" : "customerApproved"]: nowIso() };
      let next: DemoState = { ...s, changeOrders: s.changeOrders.map((c) => (c.id === a.id ? updated : c)) };
      if (updated.contractorApproved && updated.customerApproved) {
        const value = s.currentContractCents + co.amountCents;
        next = {
          ...next,
          currentContractCents: value,
          changeOrders: next.changeOrders.map((c) => (c.id === a.id ? { ...c, status: "approved" } : c)),
          scopeVersions: [...s.scopeVersions, { version: s.scopeVersions.length + 1, summary: `Change order #${co.number}: ${co.title}`, valueCents: value, from: "change_order", created: nowIso() }],
          tasks: s.tasks.map((t) => (t.status === "blocked" && t.instructions?.includes(`CO #${co.number}`) ? { ...t, status: "todo", instructions: "Unblocked — CO approved by both parties." } : t)),
          issues: s.issues.map((i) => (i.changeOrderId === co.id ? { ...i, status: "in_progress" } : i)),
          workflow: { ...next.workflow, coApproved: true, scopeUpdated: true },
        };
        next = log(next, { kind: "change_order", title: `Change order #${co.number} approved by both parties`, actor: a.actorId, customerVisible: true });
        next = notify(next, { userId: a.side === "customer" ? PM : D.U.dana.id, title: `Change order #${co.number} approved by both parties`, body: `Contract is now $${(value / 100).toLocaleString("en-US")}`, link: a.side === "customer" ? "/pro/change-orders" : "/home/agreements" });
      }
      return next;
    }
    case "decide_decision": {
      const d = s.decisions.find((x) => x.id === a.id);
      if (!d || d.status !== "proposed") return s;
      if (!a.approve) return { ...s, decisions: s.decisions.map((x) => (x.id === a.id ? { ...x, status: "rejected" } : x)) };
      const approvedBy = Array.from(new Set([...d.approvedBy, a.side]));
      const done = approvedBy.length === 2;
      let next: DemoState = { ...s, decisions: s.decisions.map((x) => (x.id === a.id ? { ...x, approvedBy, status: done ? "approved" : "proposed" } : x)) };
      if (done && d.costDeltaCents) {
        const value = s.currentContractCents + d.costDeltaCents;
        next = { ...next, currentContractCents: value, scopeVersions: [...s.scopeVersions, { version: s.scopeVersions.length + 1, summary: `Decision: ${d.title}`, valueCents: value, from: "decision", created: nowIso() }] };
      }
      if (done) next = log(next, { kind: "decision_approved", title: `Decision approved: ${d.title}`, actor: a.actorId, customerVisible: true });
      return next;
    }
    case "message":
      return { ...s, messages: [...s.messages, { id: newId("msg"), conversationId: a.conversationId, senderId: a.senderId, body: a.body, at: nowIso() }] };
    case "photo": {
      const next = log({ ...s, photos: [{ ...a.photo, id: newId("photo"), at: nowIso() }, ...s.photos] },
        { kind: "photo", title: a.photo.caption || "Progress photo uploaded", actor: a.actorId, customerVisible: a.photo.customerVisible });
      return { ...next, workflow: { ...next.workflow, photoUploaded: true } };
    }
    case "create_customer": {
      const c: Customer = { ...a.customer, id: newId("cust"), createdAt: nowIso(), invite: a.invite && a.customer.email ? inviteLink(a.origin) : undefined };
      return { ...s, customers: [c, ...s.customers] };
    }
    case "resend_invite":
      return { ...s, customers: s.customers.map((c) => (c.id === a.customerId ? { ...c, invite: inviteLink(a.origin) } : c)) };
    case "create_project": {
      const p = a.project;
      if (!s.customers.some((c) => c.id === p.customerId)) throw new Error("Choose an existing customer");
      if (p.targetDate < p.startDate) throw new Error("Target date must be after the start date");
      const code = `OA-${2621 + s.projects.length - 4}`;
      const proj: D.DemoProject = { id: newId("proj"), orgId: D.IDS.org, customerId: p.customerId, code, title: p.title, category: p.category, status: "scheduled", health: "on_track",
        address: p.address, city: p.city, region: "CA", postal: "", originalContractCents: p.contractCents, currentContractCents: p.contractCents,
        start: { d: dayDiff(p.startDate) }, target: { d: dayDiff(p.targetDate) }, percentComplete: 0, description: p.description ?? "" };
      return { ...s, projects: [...s.projects, proj] };
    }
    case "create_task": {
      const t: Task = { id: newId("task"), status: "todo", ...a.task };
      let next: DemoState = { ...s, tasks: [...s.tasks, t] };
      if (t.assignedTo) next = notify(next, { userId: t.assignedTo, title: "New task assigned", body: `${t.title} · ${short(t.date + "T12:00:00")}`, link: "/crew/tasks" });
      return next;
    }
    case "update_task": {
      const before = s.tasks.find((t) => t.id === a.taskId);
      if (!before) return s;
      let next: DemoState = { ...s, tasks: s.tasks.map((t) => (t.id === a.taskId ? { ...t, ...a.patch } : t)) };
      if (a.patch.assignedTo && a.patch.assignedTo !== before.assignedTo) next = notify(next, { userId: a.patch.assignedTo, title: "Task assigned to you", body: before.title, link: "/crew/tasks" });
      return next;
    }
    case "invite_employee": {
      if (s.people.some((p) => p.email.toLowerCase() === a.person.email.toLowerCase())) throw new Error("Someone with that email is already on the team");
      const initials = a.person.fullName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
      const person: Person = { id: newId("user"), accountType: "contractor", orgId: D.IDS.org, burdenPct: 28, initials, status: "invited", ...a.person };
      return { ...s, people: [...s.people, person] };
    }
    case "create_assignment": {
      validateWindow(a.assignment.start, a.assignment.end);
      const asg: Assignment = { ...a.assignment, id: newId("asg"), status: "scheduled" };
      let next: DemoState = { ...s, assignments: [...s.assignments, asg],
        assignmentEvents: [{ id: newId("ae"), assignmentId: asg.id, actorId: a.actorId, at: nowIso(), summary: `Scheduled ${userName(asg.personId)} on ${short(asg.start)}` }, ...s.assignmentEvents] };
      next = notify(next, { userId: asg.personId, title: "New schedule assignment", body: `${short(asg.start)} · ${D.projects.find((p) => p.id === asg.projectId)?.title ?? asg.kind}`, link: "/crew/more" });
      return next;
    }
    case "move_assignment": {
      const asg = s.assignments.find((x) => x.id === a.id);
      if (!asg || (a.dayDelta === 0 && a.personId === asg.personId)) return s;
      if (asg.kind === "time_off") throw new Error("Time off can't be moved here");
      const moved = moveBlock(asg, a.dayDelta, a.personId);
      const summary = `Moved ${userName(asg.personId)} ${short(asg.start)} → ${userName(moved.personId)} ${short(moved.start)}`;
      let next: DemoState = { ...s, assignments: s.assignments.map((x) => (x.id === a.id ? moved : x)),
        assignmentEvents: [{ id: newId("ae"), assignmentId: a.id, actorId: a.actorId, at: nowIso(), summary }, ...s.assignmentEvents] };
      const affected = new Set([asg.personId, moved.personId]);
      for (const u of affected) next = notify(next, { userId: u, title: "Your schedule changed", body: summary, link: "/crew/more" });
      return next;
    }
    case "cancel_assignment": {
      const asg = s.assignments.find((x) => x.id === a.id);
      if (!asg) return s;
      let next: DemoState = { ...s, assignments: s.assignments.map((x) => (x.id === a.id ? { ...x, status: "cancelled" } : x)),
        assignmentEvents: [{ id: newId("ae"), assignmentId: a.id, actorId: a.actorId, at: nowIso(), summary: `Cancelled ${userName(asg.personId)} on ${short(asg.start)}` }, ...s.assignmentEvents] };
      next = notify(next, { userId: asg.personId, title: "Assignment cancelled", body: short(asg.start), link: "/crew/more" });
      return next;
    }
    case "create_lead": {
      const l: Lead = { id: newId("lead"), stage: "new_lead", assigned: a.actorId, ...a.lead };
      return { ...s, leads: [l, ...s.leads] };
    }
    case "move_lead":
      return { ...s, leads: s.leads.map((l) => (l.id === a.id ? { ...l, stage: a.stage, probability: a.stage === "won" ? 100 : a.stage === "lost" ? 0 : l.probability } : l)) };
    case "update_issue": {
      const before = s.issues.find((i) => i.id === a.issueId);
      if (!before) return s;
      let next: DemoState = { ...s, issues: s.issues.map((i) => (i.id === a.issueId ? { ...i, ...a.patch, status: a.patch.assigneeId && i.status === "open" ? "assigned" : i.status } : i)) };
      if (a.patch.assigneeId && a.patch.assigneeId !== before.assigneeId) next = notify(next, { userId: a.patch.assigneeId, title: `Issue BB-${before.number} assigned to you`, body: before.title, link: "/pro/issues" });
      return next;
    }
    case "request_correction": {
      if (a.reason.trim().length < 3) throw new Error("Please give a reason");
      const c: Correction = { id: newId("corr"), userId: a.userId, requestedBy: a.userId, reason: a.reason.trim(), original: a.original, revised: a.revised, status: "pending", at: nowIso() };
      return notify({ ...s, corrections: [c, ...s.corrections] }, { userId: PM, title: `${userName(a.userId)} requested a time correction`, body: a.reason, link: "/pro/time" });
    }
    case "decide_correction": {
      const c = s.corrections.find((x) => x.id === a.id);
      if (!c || c.status !== "pending") throw new Error("Correction already decided");
      if (c.userId === a.actorId) throw new Error("You can't approve your own correction");
      const status = a.approve ? "approved" : "rejected";
      const next: DemoState = { ...s, corrections: s.corrections.map((x) => (x.id === a.id ? { ...x, status, decidedBy: a.actorId } : x)) };
      return notify(next, { userId: c.userId, title: `Time correction ${status}`, body: `${c.original} → ${c.revised}`, link: "/crew/more" });
    }
    case "decide_timesheet": {
      if (a.userId === a.actorId) throw new Error("You can't approve your own timesheet");
      if (s.shifts.some((x) => x.userId === a.userId && !x.end)) throw new Error("Employee is still on the clock");
      const key = `${a.userId}:${weekStart(new Date()).toISOString().slice(0, 10)}`;
      const status = a.approve ? "approved" : "rejected";
      const next: DemoState = { ...s, timesheets: { ...s.timesheets, [key]: { status, by: a.actorId, at: nowIso() } } };
      return notify(next, { userId: a.userId, title: `Weekly timesheet ${status}`, link: "/crew/more" });
    }
    case "notifications_read":
      return { ...s, notifications: s.notifications.map((n) => (n.userId === a.userId ? { ...n, read: true } : n)) };
    case "outbox_add":
      return { ...s, outbox: [...s.outbox, a.item] };
    case "outbox_discard":
      return { ...s, outbox: s.outbox.filter((o) => o.id !== a.id) };
    case "outbox_replay": {
      // Replay queued actions in order. Anything that no longer applies becomes a visible conflict — never a silent overwrite.
      let next: DemoState = { ...s, outbox: [] };
      const remaining: OutboxItem[] = [];
      for (const item of s.outbox) {
        if (item.status === "conflict") { remaining.push(item); continue; }
        try { next = reducer(next, item.action); }
        catch (e) { remaining.push({ ...item, status: "conflict", error: e instanceof Error ? e.message : "Could not apply" }); }
      }
      return { ...next, outbox: remaining };
    }
    case "workflow":
      return s.workflow[a.key] ? s : { ...s, workflow: { ...s.workflow, [a.key]: true } };
    case "ai_credit":
      return { ...s, aiCreditsUsed: s.aiCreditsUsed + a.amount };
  }
}

export const WORKFLOW_STEPS: { key: string; label: string; persona: Persona }[] = [
  { key: "homeownerProject", label: "Homeowner creates a renovation project", persona: "homeowner" },
  { key: "design", label: "Homeowner selects a renovation design", persona: "homeowner" },
  { key: "estimate", label: "Homeowner reviews the estimate", persona: "homeowner" },
  { key: "lead", label: "Contractor receives the lead", persona: "contractor" },
  { key: "proposal", label: "Contractor creates a proposal", persona: "contractor" },
  { key: "accepted", label: "Homeowner accepts the proposal", persona: "homeowner" },
  { key: "scheduled", label: "Contractor schedules a crew", persona: "contractor" },
  { key: "clockedIn", label: "Employee clocks in", persona: "crew" },
  { key: "taskDone", label: "Employee completes a task", persona: "crew" },
  { key: "photoUploaded", label: "Employee uploads progress photos", persona: "crew" },
  { key: "issueReported", label: "Employee reports an issue", persona: "crew" },
  { key: "issueReviewed", label: "Contractor reviews the issue", persona: "contractor" },
  { key: "coProposed", label: "Contractor proposes a change order", persona: "contractor" },
  { key: "coApproved", label: "Homeowner approves the change", persona: "homeowner" },
  { key: "scopeUpdated", label: "Scope and financials update", persona: "contractor" },
  { key: "profitReviewed", label: "Contractor reviews job profitability", persona: "contractor" },
];
