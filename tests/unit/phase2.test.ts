import { describe, expect, it } from "vitest";
import { findConflicts, moveBlock, validateWindow, type ScheduleBlock } from "@/lib/domain/scheduling";
import { initialState, reducer, scheduleConflicts, type DemoState } from "@/lib/demo/state";
import { U, IDS } from "@/lib/demo/dataset";

const block = (id: string, personId: string, projectId: string | null, s: string, e: string, kind: ScheduleBlock["kind"] = "work"): ScheduleBlock =>
  ({ id, personId, projectId, start: `2026-12-07T${s}:00Z`, end: `2026-12-07T${e}:00Z`, kind });

describe("schedule conflicts", () => {
  it("flags double-booking across projects and work during time off", () => {
    const c = findConflicts([block("a", "p", "x", "08:00", "12:00"), block("b", "p", "y", "11:00", "15:00"), block("c", "q", null, "07:00", "16:00", "time_off"), block("d", "q", "x", "09:00", "10:00")]);
    expect(c.map((x) => x.reason).sort()).toEqual(["double_booked", "time_off"]);
  });
  it("allows overlap on the same project and back-to-back blocks", () => {
    expect(findConflicts([block("a", "p", "x", "08:00", "12:00"), block("b", "p", "x", "09:00", "10:00", "delivery"), block("c", "p", "y", "12:00", "15:00")])).toEqual([]);
  });
  it("moves blocks by whole days and validates windows", () => {
    const m = moveBlock(block("a", "p", "x", "08:00", "12:00"), 2, "q");
    expect([m.personId, m.start]).toEqual(["q", "2026-12-09T08:00:00.000Z"]);
    expect(() => validateWindow("2026-12-07T10:00:00Z", "2026-12-07T09:00:00Z")).toThrow();
  });
});

describe("phase 2 reducer", () => {
  const s0 = () => initialState();
  it("moving an assignment logs history, notifies both people and detects new conflicts", () => {
    const s = s0();
    const tyrellToday = s.assignments.find((a) => a.personId === U.tyrell.id && new Date(a.start).toDateString() === new Date().toDateString())!;
    const anaDay = Math.round((new Date(s.assignments.find((a) => a.id === "pto-ana")!.start).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
    const n = reducer(s, { type: "move_assignment", id: tyrellToday.id, personId: U.ana.id, dayDelta: anaDay, actorId: U.priya.id });
    expect(n.assignmentEvents).toHaveLength(1);
    expect(n.notifications.filter((x) => x.title === "Your schedule changed").map((x) => x.userId).sort()).toEqual([U.tyrell.id, U.ana.id].sort());
    expect(scheduleConflicts(n).some((c) => c.reason === "time_off")).toBe(true);
  });
  it("projects require an existing customer; duplicate employee emails are rejected", () => {
    expect(() => reducer(s0(), { type: "create_project", actorId: U.priya.id, project: { customerId: "nope", title: "X", category: "other", address: "1 A St", city: "Hayward", startDate: "2026-12-10", targetDate: "2026-12-20" } })).toThrow(/customer/);
    expect(() => reducer(s0(), { type: "invite_employee", person: { fullName: "Dup", email: U.sam.email.toUpperCase(), role: "employee", title: "x", trades: [] } })).toThrow(/already/);
  });
  it("creates customers with expiring invitation links", () => {
    const n = reducer(s0(), { type: "create_customer", customer: { fullName: "Lee Park", email: "lee@example.test", source: "referral" }, invite: true, origin: "https://x.test/bidbro" });
    expect(n.customers[0].invite?.link).toMatch(/^https:\/\/x\.test\/bidbro\/home\/\?invite=[\w-]{20,}$/);
    expect(Date.parse(n.customers[0].invite!.expiresAt)).toBeGreaterThan(Date.now() + 6 * 86_400_000);
  });
  it("blocks self-approval and approving someone who is still on the clock", () => {
    let s = reducer(s0(), { type: "request_correction", userId: U.priya.id, reason: "forgot", original: "a", revised: "b" });
    expect(() => reducer(s, { type: "decide_correction", id: s.corrections[0].id, approve: true, actorId: U.priya.id })).toThrow(/own/);
    s = s0();
    expect(() => reducer(s, { type: "decide_timesheet", userId: U.luis.id, approve: true, actorId: U.priya.id })).toThrow(/on the clock/);
    const ok = reducer(s, { type: "decide_timesheet", userId: U.tyrell.id, approve: true, actorId: U.priya.id });
    expect(Object.values(ok.timesheets)[0].status).toBe("approved");
  });
  it("replays offline clock-ins with the device time and turns stale actions into conflicts", () => {
    const at = new Date(Date.now() - 20 * 60_000).toISOString();
    let s: DemoState = reducer(s0(), { type: "outbox_add", item: { id: "r1", label: "Clock in", recordedAt: at, status: "queued", action: { type: "clock", action: "clock_in", userId: U.tyrell.id, projectId: IDS.project, offline: true, at } } });
    s = reducer(s, { type: "outbox_add", item: { id: "r2", label: "Clock in", recordedAt: at, status: "queued", action: { type: "clock", action: "clock_in", userId: U.tyrell.id, projectId: IDS.project, offline: true, at } } });
    s = reducer(s, { type: "outbox_replay" });
    const shift = s.shifts.find((x) => x.userId === U.tyrell.id && !x.end)!;
    expect(shift.start).toBe(at);
    expect(s.timeEntries.find((e) => e.shiftId === shift.id)!.source).toBe("offline_sync");
    expect(s.outbox).toHaveLength(1);
    expect(s.outbox[0]).toMatchObject({ id: "r2", status: "conflict" });
    expect(s.outbox[0].error).toMatch(/clock in while working/);
  });
});
