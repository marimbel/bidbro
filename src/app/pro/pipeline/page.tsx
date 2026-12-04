"use client";
import { useState } from "react";
import { Card, PageHeader, Badge } from "@/components/ui/primitives";
import * as D from "@/lib/demo/dataset";
import { userById } from "@/lib/demo/selectors";
import { relToIso } from "@/lib/demo/time";
import { formatCentsCompact } from "@/lib/domain/money";
import { formatDate, titleCase } from "@/lib/utils";

const STAGES = ["new_lead", "contacted", "consultation_scheduled", "site_inspection", "estimate_in_preparation", "proposal_submitted", "negotiation", "won", "lost"];

export default function Pipeline() {
  const [leads, setLeads] = useState(D.leads.map((l) => ({ ...l })));
  const open = leads.filter((l) => !["won", "lost"].includes(l.stage));
  const weighted = open.reduce((a, l) => a + Math.round((l.valueCents * l.probability) / 100), 0);
  return (
    <>
      <PageHeader title="Sales pipeline" description="Drag deals between stages. Weighted value = estimated value × probability."
        actions={<><Badge tone="brand">{open.length} open deals</Badge><Badge tone="success">Weighted {formatCentsCompact(weighted)}</Badge></>} />
      <div className="flex gap-3 overflow-x-auto pb-2">
        {STAGES.map((s) => { const col = leads.filter((l) => l.stage === s); return (
          <section key={s} aria-label={titleCase(s)} className="w-60 shrink-0 rounded-bb bg-lightblue/40 p-2" onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { const id = e.dataTransfer.getData("text/plain"); setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, stage: s, probability: s === "won" ? 100 : s === "lost" ? 0 : l.probability } : l))); }}>
            <h2 className="mb-2 flex justify-between px-1 text-xs font-semibold uppercase tracking-wide text-muted">{titleCase(s)}<span>{formatCentsCompact(col.reduce((a, l) => a + l.valueCents, 0))}</span></h2>
            <div className="space-y-2">{col.map((l) => (
              <Card key={l.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", l.id)} className="cursor-grab p-2.5 text-sm">
                <p className="font-medium">{l.title}</p><p className="text-xs text-muted">{l.customer} · {l.city}</p>
                <div className="mt-2 flex items-center justify-between text-xs"><span className="font-semibold tabular">{formatCentsCompact(l.valueCents)}</span><span className="text-muted">{l.probability}%</span></div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted"><Badge tone={l.source === "marketplace" ? "gold" : "neutral"}>{titleCase(l.source)}</Badge>{userById(l.assigned)?.initials}</div>
                {l.nextAt && <p className="mt-1.5 text-[11px] text-muted">Next: {l.next} · {formatDate(relToIso(l.nextAt))}</p>}
              </Card>))}</div>
          </section>); })}
      </div>
    </>
  );
}
