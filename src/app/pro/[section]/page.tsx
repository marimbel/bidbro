"use client";
// Record-list views for the remaining Pro sections. Each reads seeded demo records; richer editors follow in later phases.
import Link from "next/link";
import { use } from "react";
import { notFound } from "next/navigation";
import { Avatar, Badge, Card, CardBody, CardHeader, PageHeader } from "@/components/ui/primitives";
import { PhaseNote, StatusBadge, Table } from "@/components/app/common";
import * as D from "@/lib/demo/dataset";
import { projectById, userById } from "@/lib/demo/selectors";
import { relToIso } from "@/lib/demo/time";
import { formatCents, formatCentsCompact } from "@/lib/domain/money";
import { formatDate, timeAgo, titleCase } from "@/lib/utils";
import { FOUNDING_OFFER, PLANS } from "@/lib/billing/plans";

const money = (c: number) => <span className="tabular">{formatCents(c, { whole: true })}</span>;
const nowrap = (x: React.ReactNode) => <span className="whitespace-nowrap">{x}</span>;

const SECTIONS: Record<string, () => React.ReactNode> = {
  leads: () => (<>
    <PageHeader title="Leads" description="Marketplace leads near your service area, plus leads you add yourself." />
    <Card><CardHeader title="Open marketplace leads" description="Homeowner contact details unlock when you respond (Phase 3)" />
      <Table head={["Project", "City", "Budget", "Posted", ""]} rows={D.marketplaceLeads.map((l) => [<span key="t" className="font-medium">{l.title}</span>, l.city, money(l.budgetCents), nowrap(timeAgo(relToIso(l.posted))), <Badge key="b" tone="gold">Marketplace</Badge>])} /></Card>
    <Card className="mt-4"><CardHeader title="Your leads" action={<Link href="/pro/pipeline" className="text-xs font-medium text-primary hover:underline">Pipeline view →</Link>} />
      <Table head={["Lead", "Customer", "Stage", "Source", "Value", "Prob.", "Owner", "Next action"]} rows={D.leads.map((l) => [<span key="t" className="font-medium">{l.title}</span>, l.customer, <StatusBadge key="s" status={l.stage} label={titleCase(l.stage)} />, titleCase(l.source), money(l.valueCents), `${l.probability}%`, userById(l.assigned)?.fullName, l.next])} /></Card>
  </>),
  customers: () => (<>
    <PageHeader title="Customers" description="Existing and marketplace customers. Invite a customer to their portal with a secure, expiring link." />
    <Card><Table head={["Name", "Contact", "City", "Source", "Portal", "Projects"]} rows={D.customers.filter((c) => c.orgId === D.IDS.org).map((c) => [
      <span key="n" className="font-medium">{c.fullName}</span>, <span key="c" className="text-muted">{c.email}<br />{c.phone}</span>, c.city, titleCase(c.source),
      "userId" in c ? <Badge key="p" tone="success">Active</Badge> : <Badge key="p">Not invited</Badge>, D.projects.filter((p) => p.customerId === c.id).map((p) => p.code).join(", ")])} /></Card>
    <PhaseNote phase={2}>Customer create/edit forms and invitation emails (invite_token_hash + expiry are already in the schema).</PhaseNote>
  </>),
  estimates: () => (<>
    <PageHeader title="Estimates & proposals" description="Contractor estimates use your private price book; proposals are sent to homeowners as bids." />
    <Card><Table head={["Project", "Type", "Total", "Timeline", "Status"]} rows={D.bids.filter((b) => b.orgId === D.IDS.org).map((b) => [
      <span key="p" className="font-medium">Whitfield Kitchen Remodel</span>, "Proposal", money(b.totalCents), `${b.timelineDays} days`, <StatusBadge key="s" status={b.status} />]).concat([[<span key="p" className="font-medium">Okafor Basement Finish</span>, "Estimate", money(6800000), "—", <StatusBadge key="s" status="draft" />]])} /></Card>
    <PhaseNote phase={3}>Estimate builder backed by the pricing engine (src/lib/domain/pricing-engine.ts) and price_books.</PhaseNote>
  </>),
  promotions: () => (<>
    <PageHeader title="Promotions" description="Your plan and BidBro offers." />
    <Card><CardBody><p className="text-sm">Current plan: <strong>{PLANS.find((p) => p.key === FOUNDING_OFFER.planKey)?.name}</strong> at the {FOUNDING_OFFER.label} rate of {formatCents(FOUNDING_OFFER.priceCents, { whole: true })}/month.</p>
      <p className="mt-1 text-xs text-muted">Billing runs in Stripe test mode. No live charges.</p></CardBody></Card>
    <PhaseNote phase={5}>Contractor-run promotions to past customers (seasonal offers, referral codes).</PhaseNote>
  </>),
  crew: () => (<>
    <PageHeader title="Crew" description="Employees, subcontractors, trades and crews." />
    <Card><Table head={["Name", "Role", "Trades", "Crew", "Pay rate"]} rows={D.users.filter((u) => u.orgId === D.IDS.org).map((u) => [
      <span key="n" className="flex items-center gap-2"><Avatar initials={u.initials} className="size-7" />{u.fullName}</span>, u.title, u.trades?.join(", ") ?? "—",
      D.crews[0].members.includes(u.id) ? "Crew A" : "—", u.hourlyRateCents ? <span key="r" className="tabular">{formatCents(u.hourlyRateCents)}/hr <Badge>Restricted</Badge></span> : "—"])} /></Card>
  </>),
  materials: () => (<>
    <PageHeader title="Materials" description="Catalog options, project selections and upcoming deliveries. Prices are labeled demonstration data." />
    <Card><CardHeader title="Upcoming deliveries" /><Table head={["When", "Supplier", "Items", "Project", "Status"]} rows={D.deliveries.map((d) => [nowrap(formatDate(relToIso(d.at), { weekday: "short", month: "short", day: "numeric" })), d.supplier, d.items, projectById(d.projectId)?.code, <StatusBadge key="s" status={d.status} />])} /></Card>
    <Card className="mt-4"><CardHeader title="Catalog" description="Source: BidBro demonstration cost data · low confidence · not market prices" /><Table head={["Category", "Item", "Tier", "Unit cost", "Whitfield"]} rows={D.materials.map((m) => [m.category, m.name, <Badge key="t">{m.tier}</Badge>, <span key="c" className="tabular">{formatCents(m.unitCents)} / {m.unit}</span>, "selected" in m ? <Badge key="s" tone="success">Selected</Badge> : ""])} /></Card>
  </>),
  equipment: () => (<>
    <PageHeader title="Equipment" description="Tools, vehicles and where they are." />
    <Card><Table head={["Item", "Category", "Status", "Assigned to", "Daily cost"]} rows={D.equipment.map((e) => [<span key="n" className="font-medium">{e.name}</span>, e.category, <StatusBadge key="s" status={e.status} />, projectById(e.projectId)?.title ?? "—", money(e.dailyCents)])} /></Card>
  </>),
  contracts: () => (<>
    <PageHeader title="Contracts" description="Signed versions are immutable. Amendments happen through change orders." />
    <Card><Table head={["Project", "Version", "Value", "Status", "Signed"]} rows={[[<span key="p" className="font-medium">Whitfield Kitchen Remodel</span>, `v${D.contractDraft.version}`, money(D.contractDraft.totalCents), <StatusBadge key="s" status="signed" />, formatDate(relToIso(D.contractDraft.signed))]]} /></Card>
    <p className="mt-3 text-xs text-muted">{D.contractDraft.note}</p>
  </>),
  invoices: () => (<>
    <PageHeader title="Invoices" />
    <Card><Table head={["Number", "Project", "Memo", "Amount", "Paid", "Due", "Status"]} rows={D.invoices.map((i) => [<span key="n" className="font-mono text-xs">{i.number}</span>, projectById(i.projectId)?.title, i.memo, money(i.amountCents), money(i.paidCents), nowrap(formatDate(relToIso(i.due))), <StatusBadge key="s" status={i.status} />])} /></Card>
    <PhaseNote phase={5}>Online invoice payment (Stripe test mode) and accounting sync.</PhaseNote>
  </>),
  expenses: () => (<>
    <PageHeader title="Expenses" description={`Total recorded: ${formatCentsCompact(D.expenses.reduce((a, e) => a + e.amountCents, 0))}`} />
    <Card><Table head={["Date", "Category", "Description", "Vendor", "Project", "Amount"]} rows={D.expenses.map((e) => [nowrap(formatDate(relToIso(e.date))), titleCase(e.category), e.description, e.vendor, projectById(e.projectId)?.code, money(e.amountCents)])} /></Card>
  </>),
  settings: () => (<>
    <PageHeader title="Settings" />
    <div className="grid gap-4 md:grid-cols-2">
      <Card><CardHeader title="Company" /><CardBody className="space-y-1 text-sm"><p>Oak &amp; Anchor Renovation Co.</p><p className="text-muted">License DEMO-000000 · Verified (demo)</p></CardBody></Card>
      <Card><CardHeader title="Time tracking" /><CardBody className="space-y-1 text-sm"><p>Location verification: <strong>Off</strong></p><p className="text-muted">Payroll burden 28% · weekly OT flag at 40h (informational)</p></CardBody></Card>
      <Card><CardHeader title="Roles & permissions" /><CardBody className="text-sm text-muted">Owner, Administrator, Project manager, Estimator, Office administrator, Foreman, Employee, Subcontractor. Enforced by Postgres row-level security.</CardBody></Card>
      <Card><CardHeader title="AI usage" /><CardBody className="text-sm text-muted">500 Bro Credits / month · daily cap and concurrency limits are admin-configurable.</CardBody></Card>
    </div>
  </>),
};

export default function Section({ params }: { params: Promise<{ section: string }> }) {
  const { section } = use(params);
  const render = SECTIONS[section];
  if (!render) notFound();
  return <>{render()}</>;
}
