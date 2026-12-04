"use client";
import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { Badge, Button, Card, CardBody, CardHeader, Label, PageHeader, Textarea } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/app/common";
import { useDemo } from "@/lib/demo/store";
import * as D from "@/lib/demo/dataset";
import { relToIso } from "@/lib/demo/time";
import { userById } from "@/lib/demo/selectors";
import { formatDate, formatTime } from "@/lib/utils";
import { formatMinutes } from "@/lib/domain/time-tracking";

/** Builds today's draft strictly from records; each statement carries the ids it came from. */
function useDraft() {
  const { state } = useDemo();
  return useMemo(() => {
    const today = new Date().toDateString();
    const isToday = (iso: string) => new Date(iso).toDateString() === today;
    const entries = state.timeEntries.filter((e) => e.projectId === D.IDS.project && e.kind === "work" && isToday(e.start));
    const people = [...new Set(entries.map((e) => e.userId))];
    const minutes = entries.reduce((a, e) => a + Math.floor(((e.end ? +new Date(e.end) : Date.now()) - +new Date(e.start)) / 60000), 0);
    const tasks = state.tasks.filter((t) => t.projectId === D.IDS.project && t.status === "done" && t.completedAt && isToday(t.completedAt));
    const seededDone = state.tasks.filter((t) => t.projectId === D.IDS.project && t.status === "done" && t.date === new Date().toISOString().slice(0, 10) && !t.completedAt);
    const issues = state.issues.filter((i) => i.projectId === D.IDS.project && isToday(i.created));
    const photos = state.photos.filter((p) => p.projectId === D.IDS.project && isToday(p.at));
    return [
      { heading: "Crew & hours", items: [{ text: `${people.length} on site (${people.map((p) => userById(p)?.fullName).join(", ")}), ${formatMinutes(minutes)} recorded so far`, refs: entries.map((e) => `time_entry:${e.id.slice(-4)}`) }] },
      { heading: "Work completed", items: [...tasks, ...seededDone].map((t) => ({ text: t.title, refs: [`task:${t.id.slice(-4)}`] })) },
      { heading: "Issues", items: issues.map((i) => ({ text: `BB-${i.number} ${i.title} (${i.severity})`, refs: [`issue:${i.id.slice(-4)}`] })) },
      { heading: "Photos", items: photos.map((p) => ({ text: p.caption, refs: [`photo:${p.id.slice(-4)}`] })) },
    ];
  }, [state]);
}

export default function Reports() {
  const draft = useDraft();
  const [generated, setGenerated] = useState(false);
  const [published, setPublished] = useState(false);
  const [customerSummary, setCustomerSummary] = useState("Upper cabinets are going in on the north wall and the west wall base cabinets are set and level.");
  const past = D.dailyReports.filter((r) => r.status === "published");
  return (
    <>
      <PageHeader title="Daily reports" description="Ask Bro drafts from time entries, completed tasks, issues and photos. Every line cites its source record; a manager reviews and edits before publishing." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={`Whitfield Kitchen · ${formatDate(new Date().toISOString(), { weekday: "long", month: "short", day: "numeric" })}`} description="Draft"
            action={published ? <StatusBadge status="published" /> : <Button size="sm" variant="subtle" onClick={() => setGenerated(true)}><Sparkles /> {generated ? "Regenerate" : "Generate draft"}</Button>} />
          <CardBody>
            {!generated ? <p className="text-sm text-muted">Generate a draft to see what Ask Bro can confirm from today&apos;s records.</p> : (
              <div className="space-y-4">
                {draft.map((s) => (
                  <section key={s.heading}>
                    <h3 className="text-sm font-semibold">{s.heading}</h3>
                    {s.items.length ? <ul className="mt-1 space-y-1 text-sm">{s.items.map((it, i) => (
                      <li key={i} className="flex flex-wrap items-baseline gap-2">{it.text}{it.refs.slice(0, 4).map((r) => <code key={r} className="rounded bg-bg px-1 text-[10px] text-muted">{r}</code>)}{it.refs.length > 4 && <span className="text-[10px] text-muted">+{it.refs.length - 4}</span>}</li>))}</ul>
                      : <p className="text-sm text-muted">No records today.</p>}
                  </section>
                ))}
                <section className="rounded-bb border border-warning/30 bg-warning-soft p-3 text-sm text-warning">
                  <p className="font-semibold">Couldn&apos;t confirm from records — please fill in or confirm:</p>
                  <ul className="mt-1 list-disc pl-5"><li>Weather conditions</li><li>Safety incidents (none recorded — confirm none occurred)</li><li>Material deliveries received</li><li>Planned next steps</li></ul>
                </section>
                <div className="grid gap-1"><Label htmlFor="cs">Customer summary (reviewed separately — internal notes are never shared)</Label><Textarea id="cs" value={customerSummary} onChange={(e) => setCustomerSummary(e.target.value)} /></div>
                {!published && <div className="flex gap-2"><Button onClick={() => setPublished(true)} disabled={!customerSummary.trim()}>Publish (internal + customer summary)</Button><Button variant="secondary" onClick={() => setPublished(true)}>Publish internal only</Button></div>}
              </div>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Published reports" />
          <CardBody className="space-y-3">{past.map((r) => (
            <div key={r.id} className="rounded-bb border border-line p-3 text-sm">
              <div className="flex items-center justify-between"><p className="font-medium">{formatDate(relToIso(r.date), { weekday: "short", month: "short", day: "numeric" })}</p>{r.aiGenerated && <Badge tone="brand"><Sparkles className="size-3" /> AI-drafted, reviewed</Badge>}</div>
              <p className="mt-1 text-muted">{r.summary}</p>
              <p className="mt-2 text-xs text-muted">Published by {userById(r.publishedBy)?.fullName} · {formatTime(relToIso({ ...r.date, h: 17, m: 30 }))} · {r.sourceRefs} source records</p>
            </div>))}</CardBody>
        </Card>
      </div>
    </>
  );
}
