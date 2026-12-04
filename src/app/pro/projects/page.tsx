"use client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button, Card, PageHeader, Progress } from "@/components/ui/primitives";
import { StatusBadge, Table } from "@/components/app/common";
import * as D from "@/lib/demo/dataset";
import { relToIso } from "@/lib/demo/time";
import { formatCents } from "@/lib/domain/money";
import { formatDate } from "@/lib/utils";
import { useDemo } from "@/lib/demo/store";

export default function Projects() {
  const { state } = useDemo();
  const rows = D.projects.filter((p) => p.orgId === D.IDS.org);
  return (
    <>
      <PageHeader title="Projects" description="Marketplace wins and projects for your existing customers live side by side."
        actions={<Button disabled title="Create project form ships in Phase 2"><Plus /> New project</Button>} />
      <Card>
        <Table caption="Projects" head={["Code", "Project", "Customer", "Status", "Health", "Progress", "Contract", "Target"]} rows={rows.map((p) => {
          const contract = p.id === D.IDS.project ? state.currentContractCents : p.currentContractCents;
          return [
            <span key="c" className="whitespace-nowrap font-mono text-xs text-muted">{p.code}</span>,
            <Link key="t" href={`/pro/projects/${p.id}`} className="font-medium hover:underline">{p.title}</Link>,
            D.customers.find((c) => c.id === p.customerId)?.fullName,
            <StatusBadge key="s" status={p.status} />, <StatusBadge key="h" status={p.health} />,
            <div key="pr" className="flex w-32 items-center gap-2"><Progress value={p.percentComplete} label={`${p.title} progress`} /><span className="text-xs tabular text-muted">{p.percentComplete}%</span></div>,
            <span key="v" className="tabular">{contract ? formatCents(contract, { whole: true }) : "—"}</span>,
            <span key="d" className="whitespace-nowrap text-muted">{p.target ? formatDate(relToIso(p.target)) : "—"}</span>,
          ];
        })} />
      </Card>
    </>
  );
}
