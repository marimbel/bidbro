"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, Clock, DollarSign, FileWarning, HardHat, Package, Receipt, Target, TrendingUp, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Card, CardBody, CardHeader, PageHeader, Progress, Select, DemoNotice } from "@/components/ui/primitives";
import { ActivityFeed, StatTile, StatusBadge, Table } from "@/components/app/common";
import { useDemo } from "@/lib/demo/store";
import * as D from "@/lib/demo/dataset";
import { buildWhitfieldJobCost, clockedIn, openIssues, pendingCOs, projectById, userById } from "@/lib/demo/selectors";
import { relToDate, relToIso } from "@/lib/demo/time";
import { formatBp, formatCents, formatCentsCompact } from "@/lib/domain/money";
import { formatMinutes } from "@/lib/domain/time-tracking";
import { formatDate, formatTime } from "@/lib/utils";

export default function ProOverview() {
  const { state } = useDemo();
  const [range, setRange] = useState("6m");
  const [projectFilter, setProjectFilter] = useState("all");
  const now = new Date();

  const jc = useMemo(() => buildWhitfieldJobCost({ state }), [state]);
  const onClock = clockedIn(state);
  const active = D.projects.filter((p) => p.orgId === D.IDS.org && ["in_progress", "scheduled"].includes(p.status));
  const atRisk = active.filter((p) => p.health !== "on_track");
  const outstanding = D.invoices.filter((i) => ["sent", "overdue"].includes(i.status));
  const overdue = outstanding.filter((i) => i.status === "overdue");
  const issues = openIssues(state).filter((i) => projectFilter === "all" || i.projectId === projectFilter);
  const cos = pendingCOs(state);
  const inspections = D.assignments.filter((a) => a.kind === "inspection");
  const deliveries = D.deliveries.filter((d) => relToDate(d.at) >= now);
  const pendingTimesheets = D.pendingCorrections.length + 2; // 2 weekly timesheets awaiting approval in demo
  const months = range === "3m" ? D.monthlyRevenue.slice(-3) : D.monthlyRevenue;
  const revenueData = months.map((m) => {
    const d = new Date(now.getFullYear(), now.getMonth() + m.month, 1);
    return { month: d.toLocaleDateString("en-US", { month: "short" }), revenue: m.cents / 100 };
  });
  const byJob = active.map((p) => ({ project: p, crew: onClock.filter((c) => c.project?.id === p.id) }));

  return (
    <>
      <PageHeader title="Good morning, Priya" description={`${now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} · Oak & Anchor Renovation Co.`}
        actions={<>
          <DemoNotice />
          <label className="sr-only" htmlFor="range">Date range</label>
          <Select id="range" value={range} onChange={(e) => setRange(e.target.value)} className="w-36"><option value="3m">Last 3 months</option><option value="6m">Last 6 months</option></Select>
          <label className="sr-only" htmlFor="pf">Project filter</label>
          <Select id="pf" value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="w-48">
            <option value="all">All projects</option>{active.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </Select>
        </>} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Revenue this month" value={formatCentsCompact(D.monthlyRevenue.at(-1)!.cents)} sub="Paid invoices, MTD" href="/pro/invoices" icon={DollarSign} />
        <StatTile label="Outstanding invoices" value={formatCentsCompact(outstanding.reduce((a, i) => a + i.amountCents - i.paidCents, 0))} sub={`${overdue.length} overdue`} tone={overdue.length ? "danger" : undefined} href="/pro/invoices" icon={Receipt} />
        <StatTile label="Active projects" value={active.length} sub={`${atRisk.length} at risk`} href="/pro/projects" icon={TrendingUp} tone={atRisk.length ? "warning" : undefined} />
        <StatTile label="Clocked in now" value={onClock.length} sub={`of ${D.users.filter((u) => u.hourlyRateCents).length} field staff`} href="/pro/time" icon={Clock} tone="success" />
        <StatTile label="Pending change orders" value={cos.length} sub={cos.length ? formatCents(cos.reduce((a, c) => a + c.amountCents, 0), { whole: true }) : "None"} href="/pro/change-orders" icon={FileWarning} tone={cos.length ? "warning" : undefined} />
        <StatTile label="Marketplace leads" value={D.marketplaceLeads.length} sub="Near your service area" href="/pro/leads" icon={Target} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Monthly revenue" description="Collected payments (fictional)" action={<Link href="/pro/analytics" className="text-xs font-medium text-primary hover:underline">Analytics →</Link>} />
          <CardBody className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueData} margin={{ left: 8, right: 8 }}>
                <CartesianGrid vertical={false} stroke="#DFE5EB" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} stroke="#667585" />
                <YAxis tickFormatter={(v) => `$${v / 1000}k`} tickLine={false} axisLine={false} fontSize={12} stroke="#667585" width={48} />
                <Tooltip formatter={(v) => [formatCents(Number(v) * 100, { whole: true }), "Revenue"]} cursor={{ fill: "#DCE7EF66" }} />
                <Bar isAnimationActive={false} dataKey="revenue" fill="#64849D" radius={[4, 4, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Project profitability" description="Forecast gross margin" action={<Link href="/pro/analytics" className="text-xs font-medium text-primary hover:underline">Job costing →</Link>} />
          <CardBody className="space-y-4">
            <Link href={`/pro/projects/${D.IDS.project}`} className="block rounded-bb hover:bg-bg">
              <div className="flex items-center justify-between text-sm"><span className="font-medium">Whitfield Kitchen</span><span className="tabular font-semibold">{formatBp(jc.grossMarginBp)}</span></div>
              <Progress value={(jc.totalActualCents / jc.estimatedFinalCostCents) * 100} className="mt-1.5" label="Cost to date vs forecast" />
              <p className="mt-1 text-xs text-muted">{formatCentsCompact(jc.totalActualCents)} spent of {formatCentsCompact(jc.estimatedFinalCostCents)} forecast · contract {formatCentsCompact(jc.currentContractCents)}</p>
            </Link>
            {[["Castillo Bathroom Refresh", "12.4%", 81, "Valve rework eating margin"], ["Nguyen Deck Rebuild", "24.1%", 0, "Starts in 9 days"]].map(([n, m, v, note]) => (
              <div key={n as string}><div className="flex items-center justify-between text-sm"><span className="font-medium">{n}</span><span className="tabular font-semibold">{m}</span></div>
                <Progress value={v as number} className="mt-1.5" tone={(v as number) > 75 ? "warning" : "primary"} label={`${n} cost progress`} /><p className="mt-1 text-xs text-muted">{note} (illustrative)</p></div>))}
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Crew on site now" description="Employees assigned to each job" action={<Link href="/pro/time" className="text-xs font-medium text-primary hover:underline">Time →</Link>} />
          <CardBody className="space-y-4">
            {byJob.map(({ project, crew }) => (
              <div key={project.id}>
                <div className="flex items-center justify-between"><Link href={`/pro/projects/${project.id}`} className="text-sm font-medium hover:underline">{project.title}</Link><Badge tone={crew.length ? "success" : "neutral"}>{crew.length} on site</Badge></div>
                <ul className="mt-1.5 space-y-1">{crew.map((c) => (
                  <li key={c.shift.id} className="flex items-center justify-between text-xs text-muted"><span className="text-ink">{c.user.fullName}</span>
                    <span>{c.segment?.kind === "break" ? "On break" : `since ${formatTime(c.shift.start)}`} · {formatMinutes(Math.floor((now.getTime() - new Date(c.shift.start).getTime()) / 60000))}</span></li>))}
                  {!crew.length && <li className="text-xs text-muted">No one clocked in</li>}</ul>
              </div>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Needs attention" />
          <CardBody className="space-y-2.5 text-sm">
            <Link href="/pro/issues" className="flex items-center gap-2 rounded-bb p-1.5 hover:bg-bg"><AlertTriangle className="size-4 text-danger" /> {issues.length} unresolved issues <span className="ml-auto text-xs text-muted">{issues.filter((i) => ["high", "critical"].includes(i.severity)).length} high</span></Link>
            <Link href="/pro/time" className="flex items-center gap-2 rounded-bb p-1.5 hover:bg-bg"><Clock className="size-4 text-warning" /> {pendingTimesheets} timesheet items to approve</Link>
            <Link href="/pro/change-orders" className="flex items-center gap-2 rounded-bb p-1.5 hover:bg-bg"><FileWarning className="size-4 text-warning" /> {cos.length} change order{cos.length === 1 ? "" : "s"} awaiting customer</Link>
            <Link href="/pro/schedule" className="flex items-center gap-2 rounded-bb p-1.5 hover:bg-bg"><CalendarClock className="size-4 text-info" /> {inspections.length} upcoming inspection · {formatDate(relToIso(inspections[0].start))}</Link>
            <Link href="/pro/materials" className="flex items-center gap-2 rounded-bb p-1.5 hover:bg-bg"><Package className="size-4 text-info" /> {deliveries.length} material deliveries scheduled</Link>
            <Link href="/pro/projects" className="flex items-center gap-2 rounded-bb p-1.5 hover:bg-bg"><HardHat className="size-4 text-warning" /> {atRisk.length} project at risk: {atRisk.map((p) => p.title).join(", ")}</Link>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Live activity" description="Whitfield Kitchen" action={<Link href={`/pro/projects/${D.IDS.project}`} className="text-xs font-medium text-primary hover:underline">Project →</Link>} />
          <CardBody><ActivityFeed items={state.activity} limit={6} /></CardBody>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Unresolved issues" action={<Link href="/pro/issues" className="text-xs font-medium text-primary hover:underline">All issues →</Link>} />
          <Table head={["ID", "Issue", "Project", "Severity", "Status"]} rows={issues.slice(0, 5).map((i) => [
            <span key="id" className="whitespace-nowrap font-mono text-xs">BB-{i.number}</span>, <Link key="t" href="/pro/issues" className="hover:underline">{i.title}</Link>,
            <span key="p" className="whitespace-nowrap text-muted">{projectById(i.projectId)?.code}</span>, <StatusBadge key="s" status={i.severity} />, <StatusBadge key="st" status={i.status} />])} />
        </Card>
        <Card>
          <CardHeader title="Upcoming deliveries & inspections" action={<Link href="/pro/schedule" className="text-xs font-medium text-primary hover:underline">Schedule →</Link>} />
          <Table head={["When", "What", "Project"]} rows={[
            ...deliveries.map((d) => ({ at: relToDate(d.at), what: `Delivery: ${d.items}`, p: d.projectId })),
            ...inspections.map((a) => ({ at: relToDate(a.start), what: a.notes ?? "Inspection", p: a.projectId })),
          ].sort((a, b) => +a.at - +b.at).map((r) => [<span key="w" className="whitespace-nowrap tabular">{r.at.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span>, r.what, <span key="p" className="text-muted">{projectById(r.p)?.code}</span>])} />
        </Card>
      </div>
      <p className="mt-6 flex items-center gap-1.5 text-xs text-muted"><Users className="size-3.5" /> Signed in as {userById(D.U.priya.id)?.fullName}. Margins and pay rates are visible to owner, admin and project manager roles only.</p>
    </>
  );
}
