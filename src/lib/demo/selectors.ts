// Derived views over demo state. All financial figures are computed deterministically here.
import * as D from "./dataset";
import { initialState, type DemoState } from "./state";
import { computeJobCost } from "../domain/job-costing";
import { laborCostCents, summarize, weeklyOvertimeMinutes } from "../domain/time-tracking";
import { weekStart } from "./time";

// The store registers its current state here so lookups include records created during the session.
let live: DemoState | null = null;
export const setLiveState = (s: DemoState) => { live = s; };
export const userById = (id?: string) => live?.people.find((u) => u.id === id) ?? D.users.find((u) => u.id === id);
export const projectById = (id?: string) => live?.projects.find((p) => p.id === id) ?? D.projects.find((p) => p.id === id);
export const customerById = (id?: string) => live?.customers.find((c) => c.id === id) ?? D.customers.find((c) => c.id === id);

export function laborActuals(state: DemoState, projectId: string, now = new Date()) {
  let minutes = 0, cents = 0;
  const byUser = new Map<string, { minutes: number; cents: number }>();
  for (const e of state.timeEntries) {
    if (e.kind !== "work" || e.projectId !== projectId) continue;
    const u = userById(e.userId);
    const { workMinutes } = summarize([{ userId: e.userId, projectId: e.projectId, kind: "work", startedAt: new Date(e.start), endedAt: e.end ? new Date(e.end) : null }], now);
    const c = u?.hourlyRateCents ? laborCostCents(workMinutes, u.hourlyRateCents, u.burdenPct ?? 0) : 0;
    minutes += workMinutes; cents += c;
    const prev = byUser.get(e.userId) ?? { minutes: 0, cents: 0 };
    byUser.set(e.userId, { minutes: prev.minutes + workMinutes, cents: prev.cents + c });
  }
  return { minutes, cents, byUser };
}

export function buildWhitfieldJobCost(opts: { coApproved?: boolean; state?: DemoState; now?: Date } = {}) {
  const state = opts.state ?? initialState(opts.now);
  const approvedCOs = state.changeOrders.filter((c) => c.status === "approved" || (opts.coApproved && c.id === D.IDS.changeOrder));
  const approvedDecisions = state.decisions.filter((d) => d.status === "approved").reduce((a, d) => a + d.costDeltaCents, 0);
  const approvedCents = approvedCOs.reduce((a, c) => a + c.amountCents, 0) + approvedDecisions;
  const coCost = approvedCOs.reduce((a, c) => a + c.internalCostCents, 0);
  const actual: Record<string, number> = {};
  for (const e of D.expenses.filter((x) => x.projectId === D.IDS.project)) actual[e.category] = (actual[e.category] ?? 0) + e.amountCents;
  const labor = laborActuals(state, D.IDS.project, opts.now);
  actual.labor = labor.cents;
  return computeJobCost({
    originalContractCents: D.projects[0].originalContractCents!,
    approvedChangeOrdersCents: approvedCents,
    budget: { ...D.projectBudgets, other: coCost },
    actual,
    // Labor forecast = remaining budgeted hours × the burdened rate actually being paid; material = PM forecast.
    projectedRemaining: {
      labor: labor.minutes ? Math.round(Math.max(0, D.estimatedLaborMinutes - labor.minutes) * (labor.cents / labor.minutes)) : undefined,
      material: D.materialRemainingForecastCents,
    } as Record<string, number>,
    estimatedLaborMinutes: D.estimatedLaborMinutes,
    actualLaborMinutes: labor.minutes,
  });
}

export function weekTimesheets(state: DemoState, now = new Date()) {
  const ws = weekStart(now).getTime();
  const wsKey = weekStart(now).toISOString().slice(0, 10);
  const rows = state.people.filter((u) => u.hourlyRateCents && u.orgId === D.IDS.org).map((u) => {
    const segs = state.timeEntries
      .filter((e) => e.userId === u.id && new Date(e.start).getTime() >= ws)
      .map((e) => ({ userId: e.userId, projectId: e.projectId, kind: e.kind, startedAt: new Date(e.start), endedAt: e.end ? new Date(e.end) : null }));
    const s = summarize(segs, now);
    const open = state.shifts.find((x) => x.userId === u.id && !x.end);
    return { user: u, workMinutes: s.workMinutes, breakMinutes: s.breakMinutes, overtimeMinutes: weeklyOvertimeMinutes(s.workMinutes),
      laborCents: laborCostCents(s.workMinutes, u.hourlyRateCents!, u.burdenPct ?? 0), clockedIn: !!open, openSince: open?.start,
      decision: state.timesheets[`${u.id}:${wsKey}`] };
  });
  return rows;
}

export function clockedIn(state: DemoState) {
  return state.shifts.filter((s) => !s.end).map((s) => {
    const seg = state.timeEntries.find((e) => e.shiftId === s.id && !e.end);
    return { shift: s, user: userById(s.userId)!, segment: seg, project: projectById(seg?.projectId ?? undefined) };
  });
}

export const openIssues = (state: DemoState) => state.issues.filter((i) => !["resolved", "closed"].includes(i.status));
export const pendingCOs = (state: DemoState) => state.changeOrders.filter((c) => c.status === "proposed");
