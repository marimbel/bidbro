// Pure demo-state model + reducer. Mirrors the database RPC rules so the in-browser demo behaves like
// the real backend (one active shift, mutual change-order approval, append-only scope versions).
import * as D from "./dataset";
import { relToDateString, relToIso, type Rel } from "./time";
import { assertTransition, clockState } from "../domain/time-tracking";

export type Persona = "homeowner" | "contractor" | "crew";

export type Task = Omit<D.DemoTask, "date"> & { date: string; completedAt?: string };
export type Shift = { id: string; userId: string; start: string; end?: string };
export type TimeEntry = { id: string; userId: string; shiftId: string; projectId: string | null; taskId?: string; kind: "work" | "break"; start: string; end?: string; source?: "live" | "offline_sync" };
export type Issue = Omit<D.DemoIssue, "created" | "resolved"> & { created: string; resolved?: string };
export type ChangeOrder = Omit<(typeof D.changeOrders)[number], "contractorApproved" | "customerApproved"> & { contractorApproved?: string; customerApproved?: string };
export type Decision = { id: string; projectId: string; title: string; kind: string; costDeltaCents: number; status: "proposed" | "approved" | "rejected"; created: string; approvedBy: ("contractor" | "customer")[] };
export type Message = { id: string; conversationId: string; senderId: string; body: string; at: string };
export type Activity = { id: string; kind: string; title: string; actor: string; at: string; customerVisible: boolean };
export type Photo = { id: string; projectId: string; src: string; caption: string; kind: string; phase: string; at: string; by: string; customerVisible: boolean; issueId?: string; pending?: boolean };
export type ScopeVersion = { version: number; summary: string; valueCents: number; from: string; created: string };

export type DemoState = {
  version: 1;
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
    version: 1,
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
  };
}

export type Action =
  | { type: "persona"; persona: Persona; crewUserId?: string }
  | { type: "clock"; action: "clock_in" | "break_start" | "break_end" | "clock_out"; userId: string; projectId?: string; taskId?: string; offline?: boolean }
  | { type: "task_status"; taskId: string; status: Task["status"]; actorId: string }
  | { type: "report_issue"; issue: Pick<Issue, "title" | "description" | "category" | "severity" | "location">; projectId: string; reporterId: string; photoId?: string }
  | { type: "issue_status"; issueId: string; status: Issue["status"] }
  | { type: "propose_co_from_issue"; issueId: string; amountCents: number; days: number; title: string; description: string; actorId: string }
  | { type: "decide_co"; id: string; side: "contractor" | "customer"; approve: boolean; actorId: string }
  | { type: "decide_decision"; id: string; side: "contractor" | "customer"; approve: boolean; actorId: string }
  | { type: "message"; conversationId: string; senderId: string; body: string }
  | { type: "photo"; photo: Omit<Photo, "id" | "at">; actorId: string }
  | { type: "sync_photos" }
  | { type: "ai_credit"; amount: number }
  | { type: "workflow"; key: string }
  | { type: "reset" };

const nowIso = () => new Date().toISOString();
const userName = (id: string) => D.users.find((u) => u.id === id)?.fullName ?? "Someone";
const log = (s: DemoState, a: Omit<Activity, "id" | "at">): DemoState => ({ ...s, activity: [{ ...a, id: newId("act"), at: nowIso() }, ...s.activity] });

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
      const t = nowIso();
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
      const next = log({ ...s, issues: [issue, ...s.issues] }, { kind: "issue_opened", title: `Issue BB-${number}: ${issue.title}`, actor: a.reporterId, customerVisible: false });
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
      const next = log({ ...s, changeOrders: [...s.changeOrders, co], issues: s.issues.map((i) => (i.id === issue.id ? { ...i, changeOrderId: co.id, customerVisible: true, status: "awaiting_review" } : i)) },
        { kind: "change_order", title: `Change order #${number} proposed: ${a.title}`, actor: a.actorId, customerVisible: true });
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
    case "sync_photos":
      return { ...s, photos: s.photos.map((p) => ({ ...p, pending: false })) };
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
