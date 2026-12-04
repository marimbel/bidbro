"use client";
import { useState } from "react";
import { Badge, Card, CardBody, CardHeader, Button, Input, Label, Select } from "@/components/ui/primitives";
import * as D from "@/lib/demo/dataset";
import { projectById } from "@/lib/demo/selectors";
import { useDemo } from "@/lib/demo/store";
import { formatTime } from "@/lib/utils";

const SAFETY = ["PPE on: eye protection, gloves, boots", "Work area clear of trip hazards", "Dust extraction connected", "Electrical circuits verified de-energized before work", "First-aid kit location confirmed"];
const QUALITY = ["Cabinets level and plumb within 1/16\"", "Reveals consistent between doors", "Screws into studs, not drywall only", "Finished surfaces protected"];

function Checklist({ id, title, items }: { id: string; title: string; items: string[] }) {
  const [done, setDone] = useState<boolean[]>(items.map(() => false));
  const [submitted, setSubmitted] = useState(false);
  return (
    <Card id={id}><CardHeader title={title} description={submitted ? "Submitted — attached to today's daily report" : `${done.filter(Boolean).length}/${items.length} checked`} />
      <CardBody className="space-y-1">
        {items.map((it, i) => (
          <label key={it} className="flex min-h-12 items-center gap-3 text-sm"><input type="checkbox" className="size-6 accent-[var(--bb-primary)]" checked={done[i]} disabled={submitted}
            onChange={(e) => setDone((d) => d.map((x, j) => (j === i ? e.target.checked : x)))} />{it}</label>))}
        <Button size="lg" className="mt-2 w-full" disabled={submitted || !done.every(Boolean)} onClick={() => setSubmitted(true)}>Submit checklist</Button>
        <p className="text-[11px] text-muted">Checklists record that steps were confirmed by staff. They are not code-compliance or inspection certifications.</p>
      </CardBody>
    </Card>
  );
}

export default function CrewMore() {
  const { state } = useDemo();
  const [requested, setRequested] = useState<string | null>(null);
  const { dispatch } = useDemo();
  const horizon = Date.now() + 7 * 86_400_000, dayStart = new Date().setHours(0, 0, 0, 0);
  const mine = state.assignments.filter((a) => a.personId === state.crewUserId && a.status !== "cancelled" && Date.parse(a.start) >= dayStart && Date.parse(a.start) < horizon)
    .sort((a, b) => a.start.localeCompare(b.start));
  const myCorrections = state.corrections.filter((c) => c.userId === state.crewUserId);
  const [corrSent, setCorrSent] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <Card><CardHeader title="My schedule" description="Next 7 days" />
        <ul className="divide-y divide-line">{!mine.length && <li className="px-4 py-3 text-sm text-muted">Nothing scheduled in the next 7 days.</li>}{mine.map((a) => { const s = new Date(a.start); return (
          <li key={a.id} className="flex items-center justify-between px-4 py-3 text-sm"><div><p className="font-medium">{s.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p><p className="text-xs text-muted">{a.kind === "time_off" ? "Time off" : projectById(a.projectId ?? undefined)?.title}{a.notes ? ` · ${a.notes}` : ""}</p></div>
            <span className="tabular text-muted">{formatTime(a.start)}–{formatTime(a.end)}</span></li>); })}</ul></Card>
      <Card id="corrections"><CardHeader title="Fix a time entry" description="Forgot to clock out? Your manager reviews every change; original times are kept." /><CardBody className="space-y-3">
        {corrSent ? <p role="status" className="text-sm text-success">{corrSent}</p> : (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget);
            const err = dispatch({ type: "request_correction", userId: state.crewUserId, reason: String(f.get("reason")), original: String(f.get("original")), revised: String(f.get("revised")) });
            setCorrSent(err ?? "Sent to your manager for approval."); }}>
            <div className="grid grid-cols-2 gap-2"><div className="grid gap-1"><Label htmlFor="orig">Recorded</Label><Input id="orig" name="original" className="h-12" defaultValue="Yesterday 3:30 PM → (no clock-out)" /></div>
              <div className="grid gap-1"><Label htmlFor="rev">Should be</Label><Input id="rev" name="revised" className="h-12" defaultValue="Clock-out 3:30 PM" /></div></div>
            <div className="grid gap-1"><Label htmlFor="why">Reason</Label><Input id="why" name="reason" required minLength={3} className="h-12" placeholder="e.g. Phone died at end of shift" /></div>
            <Button size="lg" className="w-full" type="submit">Request correction</Button>
          </form>)}
        {myCorrections.map((c) => <p key={c.id} className="flex items-center justify-between text-sm"><span>{c.revised}</span><Badge tone={c.status === "approved" ? "success" : c.status === "rejected" ? "danger" : "warning"}>{c.status}</Badge></p>)}
      </CardBody></Card>
      <Checklist id="checklists" title="Daily safety checklist" items={SAFETY} />
      <Checklist id="quality" title="Cabinet install quality checklist" items={QUALITY} />
      <Card><CardHeader title="Request materials" /><CardBody>
        {requested ? <p role="status" className="text-sm text-success">Request sent to {D.U.luis.fullName}: {requested}</p> : (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); setRequested(`${f.get("qty")} × ${f.get("item")}`); }}>
            <div className="grid gap-1"><Label htmlFor="item">Item</Label><Select id="item" name="item" className="h-12"><option>Cabinet screws 2-1/2&quot;</option><option>Shims (bundle)</option><option>3/4&quot; T&amp;G plywood sheet</option><option>Construction adhesive</option></Select></div>
            <div className="grid gap-1"><Label htmlFor="qty">Quantity</Label><Input id="qty" name="qty" type="number" min={1} defaultValue={1} className="h-12" /></div>
            <Button size="lg" className="w-full" type="submit">Send request</Button>
          </form>)}
      </CardBody></Card>
    </div>
  );
}
