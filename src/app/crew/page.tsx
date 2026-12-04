"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, Camera, Check, ClipboardCheck, Coffee, LogIn, LogOut, MapPin, Mic, Phone, X } from "lucide-react";
import { Badge, Button, Card, Select } from "@/components/ui/primitives";
import { PhotoCapture } from "@/components/crew/photo-capture";
import { OutboxPanel } from "@/components/crew/outbox-panel";
import { useDemo } from "@/lib/demo/store";
import { openSegment } from "@/lib/demo/state";
import * as D from "@/lib/demo/dataset";
import { projectById, userById } from "@/lib/demo/selectors";
import { cn, formatTime } from "@/lib/utils";

function useTick(ms = 15000) {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set((x) => x + 1), ms); return () => clearInterval(t); }, [ms]);
}

export default function CrewToday() {
  useTick();
  const { state, dispatch } = useDemo();
  const me = state.crewUserId;
  const [err, setErr] = useState<string | null>(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [project, setProject] = useState<string>(D.IDS.project);
  const shift = state.shifts.find((s) => s.userId === me && !s.end);
  const seg = openSegment(state, me);
  const status = !shift ? "off" : seg?.kind === "break" ? "break" : "working";
  const job = projectById(seg?.projectId ?? project) ?? projectById(D.IDS.project)!;
  const site = D.jobSites.find((s) => s.projectId === job.id);
  const supervisor = userById(D.U.luis.id)!;
  const shiftMin = shift ? Math.floor((Date.now() - +new Date(shift.start)) / 60000) : 0;
  const breakMin = shift ? state.timeEntries.filter((e) => e.shiftId === shift.id && e.kind === "break").reduce((a, e) => a + Math.floor(((e.end ? +new Date(e.end) : Date.now()) - +new Date(e.start)) / 60000), 0) : 0;
  const today = new Date().toISOString().slice(0, 10);
  const myTasks = state.tasks.filter((t) => t.assignedTo === me && t.date === today);
  const myProjects = D.projectMembers.filter((m) => m.userId === me && m.side === "contractor").map((m) => projectById(m.projectId)!);

  const act = (action: "clock_in" | "break_start" | "break_end" | "clock_out") =>
    setErr(dispatch({ type: "clock", action, userId: me, projectId: project }));
  const queuedClock = state.outbox.filter((o) => o.status === "queued" && o.action.type === "clock").at(-1);

  return (
    <div className="space-y-4">
      <OutboxPanel />
      <Card className="p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">Today&apos;s job</p>
        <h1 className="mt-1 text-lg font-semibold">{job.title}</h1>
        <a href={`https://maps.google.com/?q=${encodeURIComponent(site?.address ?? job.address)}`} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1.5 text-sm text-primary underline-offset-2 hover:underline"><MapPin className="size-4" />{site?.address ?? job.address}</a>
        {site?.access && <p className="mt-1 text-xs text-muted">{site.access}</p>}
        <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm">
          <span className="text-muted">Supervisor</span>
          <a href="tel:5550100000" className="inline-flex items-center gap-1.5 font-medium"><Phone className="size-4" />{supervisor.fullName}</a>
        </div>
      </Card>

      <Card className={cn("p-4 text-center", status === "working" && "border-success/40 bg-success-soft", status === "break" && "border-warning/40 bg-warning-soft")}>
        <p className={cn("text-sm font-semibold", status === "working" ? "text-success" : status === "break" ? "text-warning" : "text-muted")}>
          {status === "off" ? "Not clocked in" : status === "break" ? "On break" : "On the clock"}</p>
        {shift && <p className="mt-1 text-4xl font-semibold tabular tracking-tight">{Math.floor(shiftMin / 60)}h {String(shiftMin % 60).padStart(2, "0")}m</p>}
        {shift && <p className="text-xs text-muted">Since {formatTime(shift.start)} · breaks {breakMin}m{seg?.source === "offline_sync" ? " · recorded offline, synced" : ""}</p>}
        {status === "off" && myProjects.length > 1 && (
          <div className="mx-auto mt-3 max-w-xs text-left"><label htmlFor="job" className="text-xs font-medium text-muted">Job</label>
            <Select id="job" className="h-12 text-base" value={project} onChange={(e) => setProject(e.target.value)}>{myProjects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</Select></div>
        )}
        <div className="mt-4 grid gap-2">
          {status === "off" && <Button size="xl" className="w-full bg-success hover:bg-success/90" onClick={() => act("clock_in")}><LogIn className="!size-6" /> Clock in</Button>}
          {status === "working" && <div className="grid grid-cols-2 gap-2">
            <Button size="xl" variant="secondary" onClick={() => act("break_start")}><Coffee className="!size-6" /> Break</Button>
            <Button size="xl" variant="danger" onClick={() => act("clock_out")}><LogOut className="!size-6" /> Clock out</Button></div>}
          {status === "break" && <Button size="xl" className="w-full" onClick={() => act("break_end")}>End break</Button>}
        </div>
        {queuedClock && <p role="status" className="mt-2 text-sm text-warning">{queuedClock.label} recorded at {formatTime(queuedClock.recordedAt)} — not synced yet</p>}
        {err && <p role="alert" className="mt-2 text-sm text-danger">{err}</p>}
        <p className="mt-3 text-[11px] text-muted">Times are recorded by the server. Location isn&apos;t collected for this company.</p>
      </Card>

      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => setPhotoOpen(true)} className="flex h-24 flex-col items-center justify-center gap-2 rounded-bb border border-line bg-surface text-sm font-medium"><Camera className="size-7 text-secondary-ink" />Progress photo</button>
        <Link href="/crew/report" className="flex h-24 flex-col items-center justify-center gap-2 rounded-bb border border-line bg-surface text-sm font-medium"><AlertTriangle className="size-7 text-danger" />Report issue</Link>
        <Link href="/crew/report?mode=voice" className="flex h-24 flex-col items-center justify-center gap-2 rounded-bb border border-line bg-surface text-sm font-medium"><Mic className="size-7 text-secondary-ink" />Voice report</Link>
        <Link href="/crew/more#checklists" className="flex h-24 flex-col items-center justify-center gap-2 rounded-bb border border-line bg-surface text-sm font-medium"><ClipboardCheck className="size-7 text-secondary-ink" />Checklists</Link>
      </div>

      <section aria-labelledby="tasks-h">
        <h2 id="tasks-h" className="mb-2 text-sm font-semibold">My tasks today</h2>
        <ul className="space-y-2">
          {myTasks.map((t) => (
            <li key={t.id}>
              <Card className="flex items-center gap-3 p-3">
                <button aria-label={t.status === "done" ? `Mark ${t.title} not done` : `Complete ${t.title}`} onClick={() => dispatch({ type: "task_status", taskId: t.id, status: t.status === "done" ? "in_progress" : "done", actorId: me })}
                  className={cn("flex size-11 shrink-0 items-center justify-center rounded-full border-2", t.status === "done" ? "border-success bg-success text-white" : "border-line")}>{t.status === "done" && <Check className="size-6" />}</button>
                <Link href="/crew/tasks" className="min-w-0 flex-1"><p className={cn("font-medium", t.status === "done" && "text-muted line-through")}>{t.title}</p><p className="text-xs text-muted">{t.phase} · {t.hours}h est.</p></Link>
                {t.status === "in_progress" && <Badge tone="info">Now</Badge>}
              </Card>
            </li>
          ))}
          {!myTasks.length && <p className="text-sm text-muted">No tasks assigned for today.</p>}
        </ul>
      </section>

      <Dialog.Root open={photoOpen} onOpenChange={setPhotoOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40" />
          <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-md rounded-t-2xl bg-surface p-5">
            <Dialog.Title className="mb-1 text-base font-semibold">Progress photo</Dialog.Title>
            <Dialog.Description className="mb-4 text-xs text-muted">{job.title}</Dialog.Description>
            <Dialog.Close className="absolute right-4 top-4 rounded p-1" aria-label="Close"><X className="size-5" /></Dialog.Close>
            <PhotoCapture onDone={() => setTimeout(() => setPhotoOpen(false), 800)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
