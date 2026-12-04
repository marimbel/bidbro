"use client";
import { useState } from "react";
import { Download, MapPinOff } from "lucide-react";
import { Avatar, Badge, Button, Card, CardBody, CardHeader, PageHeader } from "@/components/ui/primitives";
import { StatusBadge, Table } from "@/components/app/common";
import { useDemo } from "@/lib/demo/store";
import * as D from "@/lib/demo/dataset";
import { clockedIn, projectById, userById, weekTimesheets } from "@/lib/demo/selectors";
import { formatCents } from "@/lib/domain/money";
import { formatMinutes } from "@/lib/domain/time-tracking";
import { formatDate, formatTime } from "@/lib/utils";

export default function TimeTracking() {
  const { state, dispatch } = useDemo();
  const [error, setError] = useState<string | null>(null);
  const corrections = state.corrections;
  const now = new Date();
  const rows = weekTimesheets(state, now);
  const live = clockedIn(state);
  const recent = [...state.timeEntries].sort((a, b) => +new Date(b.start) - +new Date(a.start)).slice(0, 12);

  function exportCsv() {
    const header = "employee,work_minutes,break_minutes,overtime_flag_minutes,burdened_labor_usd";
    const lines = rows.map((r) => [r.user.fullName, r.workMinutes, r.breakMinutes, r.overtimeMinutes, (r.laborCents / 100).toFixed(2)].join(","));
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `timesheets-week-of-${now.toISOString().slice(0, 10)}.csv` });
    a.click(); URL.revokeObjectURL(a.href);
  }

  return (
    <>
      <PageHeader title="Time tracking" description="Server-timestamped shifts, breaks and job switches. Corrections require manager approval and keep the original values."
        actions={<Button variant="secondary" onClick={exportCsv}><Download /> Export week (CSV)</Button>} />
      {error && <p role="alert" className="mb-3 rounded-bb bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="This week's timesheets" description="Overtime column flags hours over 40/week — not a payroll compliance determination." />
          <Table head={["Employee", "Worked", "Breaks", "OT flag", "Burdened labor", "Status", ""]} rows={rows.map((r) => [
            <span key="n" className="flex items-center gap-2"><Avatar initials={r.user.initials} className="size-7" />{r.user.fullName}</span>,
            <span key="w" className="tabular">{formatMinutes(r.workMinutes)}</span>, <span key="b" className="tabular text-muted">{formatMinutes(r.breakMinutes)}</span>,
            r.overtimeMinutes ? <Badge key="o" tone="warning">{formatMinutes(r.overtimeMinutes)}</Badge> : <span key="o" className="text-muted">—</span>,
            <span key="l" className="tabular">{formatCents(r.laborCents)}</span>,
            r.clockedIn ? <Badge key="s" tone="success" dot>On the clock</Badge> : r.decision ? <StatusBadge key="s" status={r.decision.status} /> : <Badge key="s">Open</Badge>,
            !r.clockedIn && !r.decision ? <Button key="a" size="sm" variant="secondary" onClick={() => setError(dispatch({ type: "decide_timesheet", userId: r.user.id, approve: true, actorId: D.U.priya.id }))}>Approve</Button> : null,
          ])} />
        </Card>
        <div className="space-y-4">
          <Card>
            <CardHeader title="Clocked in now" />
            <CardBody className="space-y-2.5">{live.map((c) => (
              <div key={c.shift.id} className="flex items-center gap-2.5 text-sm"><Avatar initials={c.user.initials} className="size-7" />
                <div className="min-w-0 flex-1"><p className="font-medium">{c.user.fullName}</p><p className="truncate text-xs text-muted">{c.project?.title ?? "—"} · since {formatTime(c.shift.start)}</p></div>
                {c.segment?.kind === "break" ? <Badge tone="warning">Break</Badge> : <Badge tone="success">Working</Badge>}</div>))}
              {!live.length && <p className="text-sm text-muted">Nobody is on the clock.</p>}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Correction requests" />
            <CardBody className="space-y-3">{!corrections.length && <p className="text-sm text-muted">No correction requests.</p>}{corrections.map((c) => (
              <div key={c.id} className="rounded-bb border border-line p-3 text-sm">
                <p className="font-medium">{userById(c.userId)?.fullName}</p><p className="text-muted">“{c.reason}”</p>
                <p className="mt-1 text-xs">Original: <span className="tabular">{c.original}</span> → Requested: <span className="tabular">{c.revised}</span></p>
                {c.status === "pending" ? <div className="mt-2 flex gap-2">
                  <Button size="sm" onClick={() => setError(dispatch({ type: "decide_correction", id: c.id, approve: true, actorId: D.U.priya.id }))}>Approve</Button>
                  <Button size="sm" variant="secondary" onClick={() => setError(dispatch({ type: "decide_correction", id: c.id, approve: false, actorId: D.U.priya.id }))}>Reject</Button></div>
                  : <p className="mt-2"><StatusBadge status={c.status} /> <span className="text-xs text-muted">· recorded in audit log with actor and reason</span></p>}
              </div>))}
            </CardBody>
          </Card>
          <p className="flex gap-2 text-xs text-muted"><MapPinOff className="size-4 shrink-0" /> Location verification is off for this company. When enabled it checks job-site presence at clock-in only, with employee notice and consent — never continuous tracking.</p>
        </div>
      </div>
      <Card className="mt-4">
        <CardHeader title="Recent time entries" />
        <Table head={["Employee", "Type", "Project", "Start", "End", "Source"]} rows={recent.map((e) => [
          userById(e.userId)?.fullName, e.kind === "break" ? <Badge key="k" tone="warning">Break</Badge> : <Badge key="k" tone="brand">Work</Badge>,
          projectById(e.projectId ?? undefined)?.title ?? "—", <span key="s" className="whitespace-nowrap tabular">{formatDate(e.start)} {formatTime(e.start)}</span>,
          e.end ? <span key="e" className="tabular">{formatTime(e.end)}</span> : <Badge key="e" tone="success">Open</Badge>, <span key="src" className="text-xs text-muted">{e.source ?? "live"}</span>])} />
      </Card>
    </>
  );
}
