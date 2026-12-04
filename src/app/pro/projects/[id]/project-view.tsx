"use client";
import Link from "next/link";
import { useMemo } from "react";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { Avatar, Badge, Card, CardBody, CardHeader, PageHeader, Progress } from "@/components/ui/primitives";
import { ActivityFeed, StatusBadge, Table } from "@/components/app/common";
import { useDemo } from "@/lib/demo/store";
import * as D from "@/lib/demo/dataset";
import { buildWhitfieldJobCost, customerById, projectById, userById } from "@/lib/demo/selectors";
import { NewTaskDialog } from "@/components/pro/forms";
import { relToIso } from "@/lib/demo/time";
import { formatBp, formatCents } from "@/lib/domain/money";
import { formatDate, titleCase } from "@/lib/utils";
import { PhotoImage } from "@/components/app/photo-image";

export function ProjectView({ id }: { id: string }) {
  const { state, dispatch } = useDemo();
  const p = projectById(id);
  const jc = useMemo(() => buildWhitfieldJobCost({ state }), [state]);
  if (!p || p.orgId !== D.IDS.org) notFound(); // other organizations' projects are never resolvable
  const isMain = p.id === D.IDS.project;
  const team = D.projectMembers.filter((m) => m.projectId === p.id && m.side === "contractor");
  const tasks = state.tasks.filter((t) => t.projectId === p.id);
  const crewPeople = state.people.filter((u) => u.orgId === D.IDS.org && ["foreman", "employee", "subcontractor"].includes(u.role ?? ""));
  const photos = state.photos.filter((ph) => ph.projectId === p.id);

  return (
    <>
      <PageHeader eyebrow={p.code} title={p.title} description={<span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{p.address}, {p.city} · {customerById(p.customerId)?.fullName}</span>}
        actions={<><StatusBadge status={p.status} /><StatusBadge status={p.health} /></>} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ["Original contract", formatCents(p.originalContractCents ?? 0, { whole: true })],
              ["Current contract", formatCents(isMain ? state.currentContractCents : p.currentContractCents ?? 0, { whole: true })],
              ["Forecast margin", isMain ? formatBp(jc.grossMarginBp) : "—"],
              ["Complete", `${p.percentComplete}%`],
            ].map(([l, v]) => <Card key={l} className="p-3"><p className="text-xs text-muted">{l}</p><p className="mt-1 text-lg font-semibold tabular">{v}</p></Card>)}
          </div>
          <Card>
            <CardHeader title="Tasks" description={`${tasks.filter((t) => t.status === "done").length} of ${tasks.length} complete`} action={<NewTaskDialog projectId={p.id} />} />
            <Table head={["Task", "Phase", "Assigned", "Date", "Status", "Visibility"]} rows={tasks.map((t) => [
              <span key="t" className="font-medium">{t.title}</span>, t.phase,
              <select key="a" aria-label={`Assignee for ${t.title}`} className="h-8 rounded-bb border border-line bg-surface px-2 text-sm" value={t.assignedTo ?? ""}
                onChange={(e) => dispatch({ type: "update_task", taskId: t.id, patch: { assignedTo: e.target.value || undefined }, actorId: D.U.priya.id })}>
                <option value="">Unassigned</option>{crewPeople.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}</select>,
              <span key="d" className="whitespace-nowrap text-muted">{formatDate(t.date + "T12:00:00")}</span>, <StatusBadge key="s" status={t.status} />,
              <Badge key="v" tone={t.customerVisible ? "success" : "neutral"}>{t.customerVisible ? "Customer" : "Internal"}</Badge>])} />
          </Card>
          {isMain && (
            <Card>
              <CardHeader title="Scope versions" description="Approved changes append a version; history is never overwritten" />
              <Table head={["Version", "Change", "Contract value", "Recorded"]} rows={state.scopeVersions.map((s) => [
                <span key="v" className="font-mono">v{s.version}</span>, s.summary, <span key="c" className="tabular">{formatCents(s.valueCents, { whole: true })}</span>, formatDate(s.created)])} />
            </Card>
          )}
          {photos.length > 0 && (
            <Card>
              <CardHeader title="Progress photos" />
              <CardBody className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {photos.map((ph) => (
                  <figure key={ph.id} className="overflow-hidden rounded-bb border border-line">
                    <div className="relative aspect-[800/520] bg-bg"><PhotoImage src={ph.src} alt={ph.caption} /></div>
                    <figcaption className="p-2 text-xs"><p className="line-clamp-2 text-ink">{ph.caption}</p><p className="text-muted">{titleCase(ph.phase)} · {formatDate(ph.at)}</p></figcaption>
                  </figure>
                ))}
              </CardBody>
            </Card>
          )}
        </div>
        <div className="space-y-4">
          <Card>
            <CardHeader title="Real-time activity" description="Internal and customer-visible updates" />
            <CardBody><ActivityFeed items={isMain ? state.activity : []} limit={14} /></CardBody>
          </Card>
          <Card>
            <CardHeader title="Team" />
            <CardBody className="space-y-2.5">{team.map((m) => { const u = userById(m.userId)!; return (
              <div key={m.userId} className="flex items-center gap-2.5 text-sm"><Avatar initials={u.initials} /><div><p className="font-medium">{u.fullName}</p><p className="text-xs text-muted">{u.title}</p></div></div>); })}
            </CardBody>
          </Card>
          {p.start && p.target && <Card><CardHeader title="Schedule" /><CardBody className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted">Start</span><span>{formatDate(relToIso(p.start!))}</span></div>
            <div className="flex justify-between"><span className="text-muted">Target completion</span><span>{formatDate(relToIso(p.target!))}</span></div>
            <Progress value={p.percentComplete} label="Schedule progress" /><Link href="/pro/schedule" className="text-xs font-medium text-primary hover:underline">Open schedule →</Link>
          </CardBody></Card>}
        </div>
      </div>
    </>
  );
}
