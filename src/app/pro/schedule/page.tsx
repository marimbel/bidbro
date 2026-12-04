"use client";
import { useMemo, useState } from "react";
import { AlertTriangle, GripVertical } from "lucide-react";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui/primitives";
import * as D from "@/lib/demo/dataset";
import { projectById } from "@/lib/demo/selectors";
import { relToDate } from "@/lib/demo/time";
import { cn, formatTime } from "@/lib/utils";

type Block = { id: string; personId: string; projectId: string; day: number; start: Date; end: Date; kind: string; notes?: string };

const people = D.users.filter((u) => u.orgId === D.IDS.org && ["foreman", "employee", "subcontractor"].includes(u.role!));
const KIND_STYLE: Record<string, string> = { work: "bg-lightblue text-primary border-secondary/40", inspection: "bg-info-soft text-info border-info/30", delivery: "bg-gold/25 text-gold-ink border-gold/50", time_off: "bg-bg text-muted border-line" };

function expand(): Block[] {
  const crew = D.crews[0];
  return D.assignments.flatMap((a): Block[] => {
    const ids = a.crewId ? crew.members : [a.userId!];
    return ids.map((pid) => ({ id: `${a.id}:${pid}`, personId: pid, projectId: a.projectId, day: a.start.d, start: relToDate(a.start), end: relToDate(a.end), kind: a.kind, notes: a.notes }));
  }).concat([{ id: "pto-ana", personId: D.U.ana.id, projectId: "", day: 4, start: relToDate({ d: 4, h: 7 }), end: relToDate({ d: 4, h: 16 }), kind: "time_off", notes: "Approved time off" }])
    .filter((b) => b.day >= 0 && b.day < 7);
}

/** Two blocks conflict if the same person is booked in overlapping windows on different projects. */
function findConflicts(blocks: Block[]) {
  const out = new Set<string>();
  for (const a of blocks) for (const b of blocks) {
    if (a.id >= b.id || a.personId !== b.personId) continue;
    if (a.start < b.end && b.start < a.end && (a.projectId !== b.projectId || a.kind === "time_off" || b.kind === "time_off")) { out.add(a.id); out.add(b.id); }
  }
  return out;
}

export default function Schedule() {
  const [blocks, setBlocks] = useState<Block[]>(expand);
  const [history, setHistory] = useState<string[]>([]);
  const [drag, setDrag] = useState<string | null>(null);
  const conflicts = useMemo(() => findConflicts(blocks), [blocks]);
  const days = Array.from({ length: 7 }, (_, d) => relToDate({ d }));

  function move(blockId: string, personId: string, day: number) {
    setBlocks((bs) => bs.map((b) => {
      if (b.id !== blockId) return b;
      const shift = (day - b.day) * 86400000;
      const who = people.find((p) => p.id === personId)?.fullName;
      setHistory((h) => [`${new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} — moved ${projectById(b.projectId)?.code ?? "block"} to ${who}, ${days[day].toLocaleDateString("en-US", { weekday: "short" })} (employee notified)`, ...h]);
      return { ...b, personId, day, start: new Date(+b.start + shift), end: new Date(+b.end + shift) };
    }));
  }

  return (
    <>
      <PageHeader title="Schedule" description="Drag assignments between people and days. Conflicts (double-booking, time off) are flagged instantly."
        actions={<>{conflicts.size > 0 ? <Badge tone="danger"><AlertTriangle className="size-3" /> {conflicts.size / 2} conflict(s)</Badge> : <Badge tone="success">No conflicts</Badge>}<Badge>Week view</Badge></>} />
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[960px] table-fixed text-sm">
          <caption className="sr-only">Weekly crew schedule</caption>
          <thead><tr className="border-b border-line text-left text-xs text-muted"><th scope="col" className="w-44 px-3 py-2 font-medium">Person</th>
            {days.map((d, i) => <th key={i} scope="col" className={cn("px-2 py-2 font-medium", i === 0 && "text-primary")}>{d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</th>)}</tr></thead>
          <tbody>
            {people.map((p) => (
              <tr key={p.id} className="border-b border-line last:border-0 align-top">
                <th scope="row" className="px-3 py-2 text-left font-normal"><p className="font-medium">{p.fullName}</p><p className="text-xs text-muted">{p.trades?.join(", ")}</p></th>
                {days.map((_, day) => (
                  <td key={day} className={cn("h-20 px-1.5 py-1.5", drag && "bg-bg/60")} onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); if (id) move(id, p.id, day); setDrag(null); }}>
                    <div className="space-y-1">
                      {blocks.filter((b) => b.personId === p.id && b.day === day).map((b) => (
                        <div key={b.id} draggable={b.kind !== "time_off"} onDragStart={(e) => { e.dataTransfer.setData("text/plain", b.id); setDrag(b.id); }} onDragEnd={() => setDrag(null)}
                          className={cn("group cursor-grab rounded-[5px] border px-1.5 py-1 text-[11px] leading-tight active:cursor-grabbing", KIND_STYLE[b.kind], conflicts.has(b.id) && "border-danger ring-1 ring-danger")}
                          title={b.notes}>
                          <div className="flex items-center gap-1"><GripVertical className="size-3 opacity-40" aria-hidden /><span className="font-semibold">{b.kind === "time_off" ? "Time off" : projectById(b.projectId)?.code}</span>
                            {conflicts.has(b.id) && <AlertTriangle className="ml-auto size-3 text-danger" aria-label="Conflict" />}</div>
                          <div className="opacity-80">{formatTime(b.start.toISOString())}–{formatTime(b.end.toISOString())}</div>
                          {b.kind !== "work" && b.kind !== "time_off" && <div className="truncate opacity-80">{b.kind}</div>}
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
        <Card><CardHeader title="Assignment history" description="Changes notify affected employees in BidBro Crew" />
          <ul className="space-y-1 p-4 text-sm">{history.length ? history.map((h, i) => <li key={i} className="text-muted">{h}</li>) : <li className="text-muted">No changes this session. Try dragging a block.</li>}</ul></Card>
        <Card><CardHeader title="Legend" /><div className="flex flex-wrap gap-2 p-4 text-xs">
          {Object.entries({ work: "Job work", inspection: "Inspection", delivery: "Delivery", time_off: "Time off" }).map(([k, l]) => <span key={k} className={cn("rounded border px-2 py-0.5", KIND_STYLE[k])}>{l}</span>)}
        </div><p className="px-4 pb-4 text-xs text-muted">Demo: schedule edits live in this page only; persistence to crew_assignments (with history) ships in Phase 2.</p></Card>
      </div>
    </>
  );
}
