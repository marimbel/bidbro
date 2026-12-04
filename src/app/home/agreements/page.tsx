"use client";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/primitives";
import { StatusBadge, Table } from "@/components/app/common";
import { PendingApprovals } from "@/components/home/approvals";
import { useDemo } from "@/lib/demo/store";
import * as D from "@/lib/demo/dataset";
import { relToIso } from "@/lib/demo/time";
import { formatCents } from "@/lib/domain/money";
import { formatDate } from "@/lib/utils";

export default function Agreements() {
  const { state } = useDemo();
  return (
    <>
      <PageHeader title="Agreements" description="Your decision ledger: every change is proposed, approved by both sides, and recorded as a new version." />
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2"><CardHeader title="Decisions & change orders" /><CardBody><PendingApprovals showAll /></CardBody></Card>
        <div className="space-y-4">
          <Card><CardHeader title="Contract" action={<StatusBadge status="signed" />} />
            <CardBody className="space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-muted">Original value</span><span className="tabular">{formatCents(D.contractDraft.totalCents, { whole: true })}</span></div>
              <div className="flex justify-between font-semibold"><span>Current value</span><span className="tabular">{formatCents(state.currentContractCents, { whole: true })}</span></div>
              <div className="flex justify-between"><span className="text-muted">Signed</span><span>{formatDate(relToIso(D.contractDraft.signed))}</span></div>
              <p className="pt-2 text-xs text-muted">{D.contractDraft.note}</p>
            </CardBody></Card>
          <Card><CardHeader title="Scope versions" />
            <Table head={["Ver.", "Change", "Value"]} rows={state.scopeVersions.map((s) => [`v${s.version}`, s.summary, <span key="v" className="tabular">{formatCents(s.valueCents, { whole: true })}</span>])} /></Card>
        </div>
      </div>
    </>
  );
}
