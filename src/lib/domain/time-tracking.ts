// Deterministic time-tracking calculations. The database is authoritative for timestamps;
// these functions only aggregate entries that already exist.
import { type Cents } from "./money";

export type TimeSegment = { userId: string; projectId: string | null; kind: "work" | "break"; startedAt: Date; endedAt?: Date | null };

export const OVERTIME_WEEKLY_THRESHOLD_MIN = 40 * 60;

export function segmentMinutes(s: TimeSegment, now: Date = new Date()): number {
  const end = s.endedAt ?? now;
  const ms = end.getTime() - s.startedAt.getTime();
  if (ms < 0) throw new Error("segment ends before it starts");
  return Math.floor(ms / 60000);
}

export function summarize(segments: TimeSegment[], now: Date = new Date()) {
  let workMinutes = 0, breakMinutes = 0;
  const byProject = new Map<string, number>();
  for (const s of segments) {
    const m = segmentMinutes(s, now);
    if (s.kind === "break") breakMinutes += m;
    else {
      workMinutes += m;
      if (s.projectId) byProject.set(s.projectId, (byProject.get(s.projectId) ?? 0) + m);
    }
  }
  return { workMinutes, breakMinutes, byProject };
}

/**
 * Weekly overtime flag (> 40h). This is an informational indicator only — it is NOT a payroll
 * compliance determination; daily/7th-day rules differ by jurisdiction and must be validated.
 */
export function weeklyOvertimeMinutes(workMinutes: number): number {
  return Math.max(0, workMinutes - OVERTIME_WEEKLY_THRESHOLD_MIN);
}

/** Burdened labor cost in cents: minutes × hourly rate × (1 + burden%). Rounded once at the end. */
export function laborCostCents(minutes: number, hourlyRateCents: Cents, burdenPct: number): Cents {
  if (!Number.isInteger(minutes) || minutes < 0) throw new Error("minutes must be a non-negative integer");
  const burdenBp = Math.round(burdenPct * 100);
  // minutes * rate * (10000 + bp) / (60 * 10000)
  return Math.round((minutes * hourlyRateCents * (10000 + burdenBp)) / 600000);
}

export type ClockState = "off" | "working" | "on_break";

export function clockState(open: TimeSegment | undefined): ClockState {
  if (!open) return "off";
  return open.kind === "break" ? "on_break" : "working";
}

/** Validates a requested transition the same way the transition_shift RPC does. */
export function assertTransition(state: ClockState, action: "clock_in" | "break_start" | "break_end" | "switch" | "clock_out") {
  const ok =
    (action === "clock_in" && state === "off") ||
    (action === "break_start" && state === "working") ||
    (action === "break_end" && state === "on_break") ||
    (action === "switch" && state === "working") ||
    (action === "clock_out" && state !== "off");
  if (!ok) throw new Error(`cannot ${action.replace("_", " ")} while ${state.replace("_", " ")}`);
}

export const formatMinutes = (m: number) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
