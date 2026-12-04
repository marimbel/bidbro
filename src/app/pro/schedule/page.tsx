"use client";
import { useMemo, useState } from "react";
import { AlertTriangle, GripVertical, X } from "lucide-react";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui/primitives";
import { NewAssignmentDialog } from "@/components/pro/forms";
import { useDemo } from "@/lib/demo/store";
import { scheduleConflicts, type Assignment } from "@/lib/demo/state";
import * as D from "@/lib/demo/dataset";
import { projectById, userById } from "@/lib/demo/selectors";
import { relToDate } from "@/lib/demo/time";
import { conflictIds } from "@/lib/domain/scheduling";
import { cn, formatTime, timeAgo } from "@/lib/utils";

const KIND_STYLE: Record<string, string> = { work: "bg-lightblue text-primary border-secondary/40", inspection: "bg-info-soft text-info border-info/30", delivery: "bg-gold/25 text-gold-ink border-gold/50", time_off: "bg-bg text-muted border-line" };
const dayIndex = (iso: string, day0: Date) => Math.floor((new Date(iso).setHours(0, 0, 0, 0) - day0.getTime()) / 86_400_000);

export default function Schedule() {
  const { state, dispatch } = useDemo();
  const [drag, setDrag] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const day0 = relToDate({ d: weekOffset * 7 });
  const days = Array.from({ length: 7 }, (_, d) => relToDate({ d: d + weekOffset * 7 }));
  const people = state.people.filter((u) => u.orgId === D.IDS.org && ["foreman", "employee", "subcontractor"].includes(u.role ?? ""));
  const live = state.assignments.filter((a) => a.status !== "cancelled");
  const conflicts = useMemo(() => scheduleConflicts(state), [state]);
  const conflicted = conflictIds(conflicts);

  function drop(a: Assignment, personId: string, day: number) {
    const delta = day - dayIndex(a.start, day0);
    setError(dispatch({ type: "move_assignment", id: a.id, personId, dayDelta: delta, actorId: D.U.priya.id }));
  }

  return (
    <>
      <PageHeader title="Schedule" description="Drag assignments between people and days. Changes are saved, logged and sent to the affected employees."
        actions={<>
          {conflicts.length ? <Badge tone="danger"><AlertTriangle className="size-3" /> {conflicts.length} conflict{conflicts.length > 1 ? "s" : ""}</Badge> : <Badge tone="success">No conflicts</Badge>}
          <div className="flex rounded-bb border border-line">
            {([["← Prev", -1], ["This week", 0], ["Next →", 1]] as const).map(([l, d]) => (
              <button key={l} onClick={() => setWeekOffset((w) => (d === 0 ? 0 : w + d))} className={cn("px-2.5 py-1 text-xs", d === 0 && weekOffset === 0 && "bg-lightblue text-primary")}>{l}</button>))}
          </div>
          <NewAssignmentDialog />
        </>} />
      {error && <p role="alert" className="mb-3 rounded-bb bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[960px] table-fixed text-sm">
          <caption className="sr-only">Weekly crew schedule</caption>
          <thead><tr className="border-b border-line text-left text-xs text-muted"><th scope="col" className="w-44 px-3 py-2 font-medium">Person</th>
            {days.map((d, i) => <th key={i} scope="col" className={cn("px-2 py-2 font-medium", weekOffset === 0 && i === 0 && "text-primary")}>{d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</th>)}</tr></thead>
          <tbody>
            {people.map((p) => (
              <tr key={p.id} className="border-b border-line align-top last:border-0">
                <th scope="row" className="px-3 py-2 text-left font-normal"><p className="font-medium">{p.fullName}{p.status === "invited" && <span className="ml-1 text-xs text-muted">(invited)</span>}</p><p className="text-xs text-muted">{p.trades?.join(", ")}</p></th>
                {days.map((_, day) => (
                  <td key={day} className={cn("h-20 px-1.5 py-1.5", drag && "bg-bg/60")} onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); const a = live.find((x) => x.id === e.dataTransfer.getData("text/plain")); if (a) drop(a, p.id, day); setDrag(null); }}>
                    <div className="space-y-1">
                      {live.filter((b) => b.personId === p.id && dayIndex(b.start, day0) === day).map((b) => (
                        <div key={b.id} draggable={b.kind !== "time_off"} onDragStart={(e) => { e.dataTransfer.setData("text/plain", b.id); setDrag(b.id); }} onDragEnd={() => setDrag(null)}
                          data-testid="schedule-block"
                          className={cn("group relative rounded-[5px] border px-1.5 py-1 text-[11px] leading-tight", b.kind !== "time_off" && "cursor-grab active:cursor-grabbing", KIND_STYLE[b.kind], conflicted.has(b.id) && "border-danger ring-1 ring-danger")} title={b.notes}>
                          <div className="flex items-center gap-1"><GripVertical className="size-3 opacity-40" aria-hidden /><span className="font-semibold">{b.kind === "time_off" ? "Time off" : projectById(b.projectId ?? undefined)?.code}</span>
                            {conflicted.has(b.id) && <AlertTriangle className="size-3 text-danger" aria-label="Conflict" />}
                            <button className="ml-auto rounded p-0.5 opacity-0 hover:bg-white/70 focus:opacity-100 group-hover:opacity-100" aria-label={`Cancel ${userById(b.personId)?.fullName} ${formatTime(b.start)} assignment`}
                              onClick={() => dispatch({ type: "cancel_assignment", id: b.id, actorId: D.U.priya.id })}><X className="size-3" /></button></div>
                          <div>{formatTime(b.start)}–{formatTime(b.end)}</div>
                          {b.kind !== "work" && b.kind !== "time_off" && <div className="truncate">{b.kind}</div>}
                        </div>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card><CardHeader title="Conflicts" />
          <ul className="space-y-1.5 p-4 text-sm">{conflicts.length ? conflicts.map((c) => (
            <li key={c.a + c.b} className="flex items-start gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" />{userById(c.personId)?.fullName}: {c.reason === "time_off" ? "scheduled during approved time off" : "double-booked on two projects"}</li>))
            : <li className="text-muted">None — every person has one place to be.</li>}</ul></Card>
        <Card><CardHeader title="Assignment history" description="Saved with the session; affected employees are notified in BidBro Crew" />
          <ul className="max-h-64 space-y-1.5 overflow-y-auto p-4 text-sm">{state.assignmentEvents.length ? state.assignmentEvents.map((h) => (
            <li key={h.id} className="text-muted"><span className="text-ink">{h.summary}</span> · {userById(h.actorId)?.fullName} · {timeAgo(h.at)}</li>))
            : <li className="text-muted">No changes yet. Drag a block, cancel one, or add an assignment.</li>}</ul></Card>
      </div>
    </>
  );
}
