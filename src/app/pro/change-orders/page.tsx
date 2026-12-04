"use client";
import { Check } from "lucide-react";
import { Badge, Button, Card, CardBody, CardHeader, PageHeader } from "@/components/ui/primitives";
import { StatusBadge, Table } from "@/components/app/common";
import { useDemo } from "@/lib/demo/store";
import * as D from "@/lib/demo/dataset";
import { projectById } from "@/lib/demo/selectors";
import { formatCents } from "@/lib/domain/money";
import { formatDate } from "@/lib/utils";

export default function ChangeOrders() {
  const { state, dispatch } = useDemo();
  return (
    <>
      <PageHeader title="Change orders" description="Both parties must approve before the contract value or scope changes. Approved change orders are immutable." />
      <div className="grid gap-4">
        {state.changeOrders.map((co) => (
          <Card key={co.id}>
            <CardHeader title={<span>CO #{co.number} · {co.title}</span>} description={`${projectById(co.projectId)?.title} · ${co.reason}`} action={<StatusBadge status={co.status} />} />
            <CardBody className="grid gap-4 md:grid-cols-[1fr_auto]">
              <div>
                <p className="text-sm">{co.description}</p>
                <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
                  <div><dt className="text-xs text-muted">Price change</dt><dd className="font-semibold tabular">{formatCents(co.amountCents, { whole: true })}</dd></div>
                  <div><dt className="text-xs text-muted">Schedule</dt><dd>+{co.scheduleDays} day(s)</dd></div>
                  <div><dt className="text-xs text-muted">Internal cost</dt><dd className="tabular">{formatCents(co.internalCostCents, { whole: true })} <Badge className="ml-1">Internal</Badge></dd></div>
                  <div><dt className="text-xs text-muted">Margin on CO</dt><dd className="tabular">{formatCents(co.amountCents - co.internalCostCents, { whole: true })}</dd></div>
                </dl>
              </div>
              <div className="space-y-2 text-sm md:w-64">
                <p className="flex items-center gap-2">{co.contractorApproved ? <Check className="size-4 text-success" /> : <span className="size-4 rounded-full border border-line" />} Contractor {co.contractorApproved ? `approved ${formatDate(co.contractorApproved)}` : "pending"}</p>
                <p className="flex items-center gap-2">{co.customerApproved ? <Check className="size-4 text-success" /> : <span className="size-4 rounded-full border border-line" />} Customer {co.customerApproved ? `approved ${formatDate(co.customerApproved)}` : "pending"}</p>
                {co.status === "proposed" && !co.contractorApproved && <Button size="sm" onClick={() => dispatch({ type: "decide_co", id: co.id, side: "contractor", approve: true, actorId: D.U.priya.id })}>Approve for Oak & Anchor</Button>}
                {co.status === "proposed" && co.contractorApproved && <p className="text-xs text-muted">Switch to the Homeowner view to approve as Dana.</p>}
              </div>
            </CardBody>
          </Card>
        ))}
        <Card>
          <CardHeader title="Contract value history" description="Whitfield Kitchen Remodel" />
          <Table head={["Version", "Change", "Contract value"]} rows={state.scopeVersions.map((s) => [`v${s.version}`, s.summary, <span key="v" className="tabular">{formatCents(s.valueCents, { whole: true })}</span>])} />
        </Card>
      </div>
    </>
  );
}
