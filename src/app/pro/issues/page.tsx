"use client";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import { FileWarning, X } from "lucide-react";
import { Badge, Button, Card, Input, Label, PageHeader, Select, Textarea } from "@/components/ui/primitives";
import { StatusBadge, Table } from "@/components/app/common";
import { useDemo } from "@/lib/demo/store";
import type { Issue } from "@/lib/demo/state";
import * as D from "@/lib/demo/dataset";
import { projectById, userById } from "@/lib/demo/selectors";
import { formatCents } from "@/lib/domain/money";
import { cn, timeAgo, titleCase } from "@/lib/utils";

const COLUMNS: Issue["status"][] = ["open", "assigned", "in_progress", "blocked", "awaiting_review", "resolved", "closed"];

function IssueDetail({ issue }: { issue: Issue }) {
  const { state, dispatch } = useDemo();
  const [amount, setAmount] = useState(String(Math.round((issue.costImpactCents || 0) / 100)));
  const [days, setDays] = useState(String(issue.scheduleImpactDays || 1));
  const [desc, setDesc] = useState(issue.description);
  const [err, setErr] = useState<string | null>(null);
  const co = state.changeOrders.find((c) => c.id === issue.changeOrderId);
  const photos = state.photos.filter((p) => p.issueId === issue.id);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2"><StatusBadge status={issue.severity} label={`${titleCase(issue.severity)} severity`} /><Badge>{issue.priority.toUpperCase()}</Badge><Badge>{titleCase(issue.category)}</Badge>
        <Badge tone={issue.customerVisible ? "success" : "neutral"}>{issue.customerVisible ? "Customer-visible" : "Internal"}</Badge></div>
      <p className="text-sm">{issue.description}</p>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <dt className="text-muted">Project</dt><dd>{projectById(issue.projectId)?.title}</dd>
        <dt className="text-muted">Location</dt><dd>{issue.location}</dd>
        <dt className="text-muted">Reporter</dt><dd>{userById(issue.reporterId)?.fullName}</dd>
        <dt className="text-muted">Assignee</dt><dd>{userById(issue.assigneeId)?.fullName ?? "Unassigned"}</dd>
        <dt className="text-muted">Cost impact (est.)</dt><dd className="tabular">{formatCents(issue.costImpactCents, { whole: true })}</dd>
        <dt className="text-muted">Schedule impact</dt><dd>{issue.scheduleImpactDays} day(s)</dd>
      </dl>
      {photos.length > 0 && <p className="text-xs text-muted">{photos.length} supporting photo(s) attached</p>}
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1"><Label htmlFor="as">Assignee</Label>
          <Select id="as" value={issue.assigneeId ?? ""} onChange={(e) => dispatch({ type: "update_issue", issueId: issue.id, patch: { assigneeId: e.target.value || undefined }, actorId: D.U.priya.id })}>
            <option value="">Unassigned</option>{state.people.filter((p) => p.orgId === D.IDS.org && p.role !== "owner").map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}</Select></div>
        <div className="grid gap-1"><Label htmlFor="sev">Severity</Label>
          <Select id="sev" value={issue.severity} onChange={(e) => dispatch({ type: "update_issue", issueId: issue.id, patch: { severity: e.target.value as Issue["severity"] }, actorId: D.U.priya.id })}>
            {["low", "medium", "high", "critical"].map((v) => <option key={v} value={v}>{titleCase(v)}</option>)}</Select></div>
        <div className="grid gap-1"><Label htmlFor="pri">Priority</Label>
          <Select id="pri" value={issue.priority} onChange={(e) => dispatch({ type: "update_issue", issueId: issue.id, patch: { priority: e.target.value as Issue["priority"] }, actorId: D.U.priya.id })}>
            {["p1", "p2", "p3", "p4"].map((v) => <option key={v} value={v}>{v.toUpperCase()}</option>)}</Select></div>
        <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" className="size-4" checked={issue.customerVisible}
          onChange={(e) => dispatch({ type: "update_issue", issueId: issue.id, patch: { customerVisible: e.target.checked }, actorId: D.U.priya.id })} /> Visible to homeowner</label>
      </div>
      <div className="grid gap-1"><Label htmlFor="st">Status</Label>
        <Select id="st" value={issue.status} onChange={(e) => dispatch({ type: "issue_status", issueId: issue.id, status: e.target.value as Issue["status"] })}>
          {COLUMNS.map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}</Select></div>
      {co ? (
        <p className="rounded-bb bg-info-soft p-3 text-sm text-info">Linked to change order #{co.number} — {titleCase(co.status)}. {co.status === "proposed" && "Waiting on customer approval; the contract is unchanged until both sides approve."}</p>
      ) : (
        <form className="space-y-2 rounded-bb border border-line p-3" onSubmit={(e) => {
          e.preventDefault();
          const cents = Math.round(Number(amount) * 100);
          if (!Number.isFinite(cents) || cents === 0) return setErr("Enter a non-zero amount");
          setErr(dispatch({ type: "propose_co_from_issue", issueId: issue.id, amountCents: cents, days: Number(days) || 0, title: `Resolve BB-${issue.number}: ${issue.title}`, description: desc, actorId: D.U.priya.id }));
        }}>
          <p className="text-sm font-medium">Affects scope, price or schedule?</p>
          <p className="text-xs text-muted">Propose a change order. It is sent to the customer for approval; nothing contractual changes until both parties approve.</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="grid gap-1"><Label htmlFor="amt">Price change ($)</Label><Input id="amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
            <div className="grid gap-1"><Label htmlFor="days">Schedule (days)</Label><Input id="days" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} /></div>
          </div>
          <div className="grid gap-1"><Label htmlFor="desc">Customer-facing description</Label><Textarea id="desc" value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
          {err && <p className="text-xs text-danger">{err}</p>}
          <Button type="submit" size="sm"><FileWarning /> Propose change order</Button>
        </form>
      )}
    </div>
  );
}

export default function Issues() {
  const { state } = useDemo();
  const [selected, setSelected] = useState<string | null>(null);
  const [project, setProject] = useState("all");
  const issues = state.issues.filter((i) => project === "all" || i.projectId === project);
  const sel = state.issues.find((i) => i.id === selected);
  const card = (i: Issue) => (
    <button key={i.id} onClick={() => setSelected(i.id)} className="w-full rounded-bb border border-line bg-surface p-2.5 text-left text-sm shadow-[var(--bb-shadow)] hover:border-secondary">
      <div className="flex items-center justify-between text-xs text-muted"><span className="font-mono">BB-{i.number}</span><span>{projectById(i.projectId)?.code}</span></div>
      <p className="mt-1 font-medium leading-snug">{i.title}</p>
      <div className="mt-2 flex items-center gap-1.5"><StatusBadge status={i.severity} />{i.changeOrderId && <Badge tone="info">CO</Badge>}<span className="ml-auto text-xs text-muted">{userById(i.assigneeId)?.initials}</span></div>
    </button>
  );
  return (
    <>
      <PageHeader title="Issues" description="Field problems from report to resolution. Issues that change scope become proposed change orders."
        actions={<Select aria-label="Filter by project" value={project} onChange={(e) => setProject(e.target.value)} className="w-56"><option value="all">All projects</option>{D.projects.filter((p) => p.orgId === D.IDS.org).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</Select>} />
      <Tabs.Root defaultValue="board">
        <Tabs.List aria-label="Issue views" className="mb-3 flex gap-1">
          {[["board", "Kanban"], ["list", "List"]].map(([v, l]) => <Tabs.Trigger key={v} value={v} className="rounded-bb px-3 py-1.5 text-sm text-muted data-[state=active]:bg-lightblue data-[state=active]:text-primary">{l}</Tabs.Trigger>)}
        </Tabs.List>
        <Tabs.Content value="board">
          <div className="flex gap-3 overflow-x-auto pb-2">
            {COLUMNS.map((c) => { const col = issues.filter((i) => i.status === c); return (
              <section key={c} aria-label={titleCase(c)} className="w-64 shrink-0 rounded-bb bg-lightblue/40 p-2">
                <h2 className="mb-2 flex items-center justify-between px-1 text-xs font-semibold uppercase tracking-wide text-muted">{titleCase(c)}<span>{col.length}</span></h2>
                <div className="space-y-2">{col.map(card)}</div>
              </section>); })}
          </div>
        </Tabs.Content>
        <Tabs.Content value="list">
          <Card><Table head={["ID", "Title", "Project", "Category", "Severity", "Assignee", "Status", "Updated"]} rows={issues.map((i) => [
            <span key="id" className="whitespace-nowrap font-mono text-xs">BB-{i.number}</span>, <button key="t" className="text-left font-medium hover:underline" onClick={() => setSelected(i.id)}>{i.title}</button>,
            projectById(i.projectId)?.code, titleCase(i.category), <StatusBadge key="s" status={i.severity} />, userById(i.assigneeId)?.fullName ?? "—", <StatusBadge key="st" status={i.status} />,
            <span key="u" className="whitespace-nowrap text-muted">{timeAgo(i.created)}</span>])} /></Card>
        </Tabs.Content>
      </Tabs.Root>
      <Dialog.Root open={!!sel} onOpenChange={(o) => !o && setSelected(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/30" />
          <Dialog.Content className={cn("fixed inset-y-0 right-0 z-50 w-full max-w-lg overflow-y-auto border-l border-line bg-surface p-5 shadow-xl")}>
            {sel && <>
              <Dialog.Title className="pr-8 text-base font-semibold"><span className="font-mono text-muted">BB-{sel.number}</span> {sel.title}</Dialog.Title>
              <Dialog.Description className="mb-4 text-xs text-muted">Reported {timeAgo(sel.created)}</Dialog.Description>
              <Dialog.Close className="absolute right-4 top-4 rounded p-1 hover:bg-bg" aria-label="Close"><X className="size-4" /></Dialog.Close>
              <IssueDetail issue={sel} />
            </>}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
