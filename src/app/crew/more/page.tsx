"use client";
import { useState } from "react";
import { Card, CardBody, CardHeader, Button, Input, Label, Select } from "@/components/ui/primitives";
import * as D from "@/lib/demo/dataset";
import { relToDate } from "@/lib/demo/time";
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
  const mine = D.assignments.filter((a) => (a.userId === state.crewUserId || (a.crewId && D.crews[0].members.includes(state.crewUserId))) && a.start.d >= 0 && a.start.d < 7);
  return (
    <div className="space-y-4">
      <Card><CardHeader title="My schedule" description="Next 7 days" />
        <ul className="divide-y divide-line">{mine.map((a) => { const s = relToDate(a.start), e = relToDate(a.end); return (
          <li key={a.id} className="flex items-center justify-between px-4 py-3 text-sm"><div><p className="font-medium">{s.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p><p className="text-xs text-muted">{projectById(a.projectId)?.title}{a.notes ? ` · ${a.notes}` : ""}</p></div>
            <span className="tabular text-muted">{formatTime(s.toISOString())}–{formatTime(e.toISOString())}</span></li>); })}</ul></Card>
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
