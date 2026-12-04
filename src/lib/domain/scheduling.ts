// Schedule conflict detection — deterministic, shared by the UI and mirrored by the schedule RPCs.

export type ScheduleBlock = { id: string; personId: string; projectId: string | null; start: string | Date; end: string | Date; kind: "work" | "inspection" | "delivery" | "time_off"; status?: string };
export type Conflict = { a: string; b: string; personId: string; reason: "double_booked" | "time_off" };

const t = (d: string | Date) => (typeof d === "string" ? Date.parse(d) : d.getTime());

export function overlaps(a: ScheduleBlock, b: ScheduleBlock) {
  return t(a.start) < t(b.end) && t(b.start) < t(a.end);
}

/**
 * Same person, overlapping windows, and either a different project or one of them is time off.
 * Overlap within the same project (e.g. a delivery during a work block) is allowed.
 */
export function findConflicts(blocks: ScheduleBlock[]): Conflict[] {
  const live = blocks.filter((b) => b.status !== "cancelled").sort((x, y) => t(x.start) - t(y.start));
  const out: Conflict[] = [];
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      if (t(b.start) >= t(a.end)) continue;
      if (a.personId !== b.personId || !overlaps(a, b)) continue;
      const timeOff = a.kind === "time_off" || b.kind === "time_off";
      if (timeOff || a.projectId !== b.projectId) out.push({ a: a.id, b: b.id, personId: a.personId, reason: timeOff ? "time_off" : "double_booked" });
    }
  }
  return out;
}

export const conflictIds = (c: Conflict[]) => new Set(c.flatMap((x) => [x.a, x.b]));

/** Shift a block by whole days (keeps clock times), optionally reassigning it. */
export function moveBlock<B extends ScheduleBlock>(b: B, dayDelta: number, personId = b.personId): B {
  const ms = dayDelta * 86_400_000;
  return { ...b, personId, start: new Date(t(b.start) + ms).toISOString(), end: new Date(t(b.end) + ms).toISOString() };
}

export function validateWindow(start: string, end: string) {
  if (!(t(end) > t(start))) throw new Error("End time must be after start time");
  if (t(end) - t(start) > 16 * 3_600_000) throw new Error("Assignments longer than 16 hours aren't allowed");
}
