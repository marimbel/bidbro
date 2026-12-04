"use client";
import { Check } from "lucide-react";
import { Badge, Button, Card, CardBody, CardHeader } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/app/common";
import { useDemo } from "@/lib/demo/store";
import * as D from "@/lib/demo/dataset";
import { formatCents } from "@/lib/domain/money";

/** Customer-side approvals. Only customer-safe fields are shown (no internal cost or margin). */
export function PendingApprovals({ showAll = false }: { showAll?: boolean }) {
  const { state, dispatch } = useDemo();
  const cos = state.changeOrders.filter((c) => showAll || (c.status === "proposed" && !c.customerApproved));
  const decisions = state.decisions.filter((d) => showAll || (d.status === "proposed" && !d.approvedBy.includes("customer")));
  if (!cos.length && !decisions.length) return <p className="text-sm text-muted">You&apos;re all caught up — nothing needs your approval.</p>;
  return (
    <div className="space-y-3">
      {cos.map((co) => (
        <div key={co.id} className="rounded-bb border border-line p-3">
          <div className="flex flex-wrap items-center gap-2"><Badge tone="brand">Change order #{co.number}</Badge><StatusBadge status={co.status} /></div>
          <p className="mt-1.5 font-medium">{co.title}</p>
          <p className="mt-1 text-sm text-muted">{co.description}</p>
          <p className="mt-1 text-xs text-muted">Why: {co.reason}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"><span className="font-semibold tabular">{co.amountCents >= 0 ? "+" : ""}{formatCents(co.amountCents, { whole: true })}</span><span>+{co.scheduleDays} day(s)</span>
            <span className="inline-flex items-center gap-1 text-xs text-success">{co.contractorApproved && <><Check className="size-3.5" /> Contractor approved</>}</span></div>
          {co.status === "proposed" && !co.customerApproved && (
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={() => dispatch({ type: "decide_co", id: co.id, side: "customer", approve: true, actorId: D.U.dana.id })}>Approve change</Button>
              <Button size="sm" variant="secondary" onClick={() => dispatch({ type: "decide_co", id: co.id, side: "customer", approve: false, actorId: D.U.dana.id })}>Decline</Button>
            </div>
          )}
          {co.status === "approved" && <p className="mt-2 text-xs text-success">Approved by both parties — your contract and scope were updated. The original agreement stays in the history.</p>}
        </div>
      ))}
      {decisions.map((d) => (
        <div key={d.id} className="rounded-bb border border-line p-3">
          <div className="flex flex-wrap items-center gap-2"><Badge>Decision · {d.kind}</Badge><StatusBadge status={d.status} /></div>
          <p className="mt-1.5 font-medium">{d.title}</p>
          <p className="mt-1 text-sm text-muted">{d.costDeltaCents ? `${formatCents(d.costDeltaCents, { whole: true })} change` : "No cost change"} · {d.approvedBy.length === 2 ? "Approved by both" : `Approved by ${d.approvedBy.join(", ") || "nobody yet"}`}</p>
          {d.status === "proposed" && !d.approvedBy.includes("customer") && (
            <div className="mt-3 flex gap-2"><Button size="sm" onClick={() => dispatch({ type: "decide_decision", id: d.id, side: "customer", approve: true, actorId: D.U.dana.id })}>Approve</Button>
              <Button size="sm" variant="secondary" onClick={() => dispatch({ type: "decide_decision", id: d.id, side: "customer", approve: false, actorId: D.U.dana.id })}>Decline</Button></div>
          )}
          {d.status === "proposed" && d.approvedBy.includes("customer") && <p className="mt-2 text-xs text-muted">Waiting for Oak &amp; Anchor to confirm.</p>}
        </div>
      ))}
    </div>
  );
}

export function CostLadder({ compact = false }: { compact?: boolean }) {
  const { state } = useDemo();
  const estimate = D.estimateItems.reduce((a, i) => a + Math.round(i.unitCents * Math.round(i.qty * (1 + i.waste / 100) * 1000) / 1000), 0);
  const paid = D.invoices.filter((i) => i.projectId === D.IDS.project).reduce((a, i) => a + i.paidCents, 0);
  const pending = state.changeOrders.filter((c) => c.status === "proposed").reduce((a, c) => a + c.amountCents, 0);
  const steps = [
    { label: "Estimated", tone: "neutral" as const, value: estimate, note: "BidBro estimate (before markup)" },
    { label: "Proposed", tone: "info" as const, value: state.currentContractCents + pending, note: pending ? "Includes pending change" : "Contractor proposal" },
    { label: "Mutually approved", tone: "success" as const, value: state.currentContractCents, note: `Contract · v${state.scopeVersions.length}` },
    { label: "Actual paid", tone: "brand" as const, value: paid, note: "Payments to date" },
  ];
  return (
    <div className={compact ? "grid grid-cols-2 gap-2 md:grid-cols-4" : "grid gap-2 sm:grid-cols-2 lg:grid-cols-4"}>
      {steps.map((s) => (
        <div key={s.label} className="rounded-bb border border-line bg-surface p-3">
          <Badge tone={s.tone}>{s.label}</Badge>
          <p className="mt-2 text-xl font-semibold tabular">{formatCents(s.value, { whole: true })}</p>
          <p className="text-xs text-muted">{s.note}</p>
        </div>
      ))}
    </div>
  );
}

export function ApprovalsCard() {
  return <Card><CardHeader title="Needs your approval" description="Nothing changes until you approve" /><CardBody><PendingApprovals /></CardBody></Card>;
}
