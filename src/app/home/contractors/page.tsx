"use client";
import { Check, Star } from "lucide-react";
import { Badge, Card, CardBody, CardHeader, PageHeader } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/app/common";
import * as D from "@/lib/demo/dataset";
import { formatCents } from "@/lib/domain/money";

export default function Contractors() {
  const est = D.estimateItems.reduce((a, i) => a + Math.round(i.unitCents * Math.round(i.qty * (1 + i.waste / 100) * 1000) / 1000), 0);
  return (
    <>
      <PageHeader title="Contractors & proposals" description="Proposals for the Whitfield kitchen, compared on the same scope. Ratings and licenses shown here are fictional." />
      <div className="grid gap-4 md:grid-cols-2">
        {D.bids.map((b) => (
          <Card key={b.id} className={b.status === "accepted" ? "border-success ring-1 ring-success/40" : ""}>
            <CardHeader title={b.orgName} description={<span className="inline-flex items-center gap-1"><Star className="size-3.5 fill-gold text-gold" /> {b.rating} · {b.reviews} reviews · License verified (demo)</span>} action={<StatusBadge status={b.status} />} />
            <CardBody className="space-y-3 text-sm">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-bb bg-bg p-2"><p className="text-xs text-muted">Price</p><p className="font-semibold tabular">{formatCents(b.totalCents, { whole: true })}</p></div>
                <div className="rounded-bb bg-bg p-2"><p className="text-xs text-muted">Timeline</p><p className="font-semibold">{b.timelineDays} days</p></div>
                <div className="rounded-bb bg-bg p-2"><p className="text-xs text-muted">vs. estimate</p><p className="font-semibold tabular">{b.totalCents > est ? "+" : ""}{Math.round(((b.totalCents - est) / est) * 100)}%</p></div>
              </div>
              <p>{b.summary}</p><p className="text-xs text-muted">Exclusions: {b.exclusions}</p>
              {b.status === "accepted" && <p className="flex items-center gap-1.5 text-success"><Check className="size-4" /> You accepted this proposal — it became contract v1.</p>}
            </CardBody>
          </Card>
        ))}
      </div>
      <Card className="mt-4"><CardHeader title="Discover contractors" description="Verified companies near San Leandro, CA" />
        <CardBody className="grid gap-3 md:grid-cols-2">{D.organizations.map((o) => (
          <div key={o.id} className="rounded-bb border border-line p-3"><p className="font-medium">{o.name}</p><p className="text-xs text-muted">{o.city}, {o.region} · {o.trades.join(", ")}</p><Badge tone="success" className="mt-2">Verified (demo)</Badge></div>))}
        </CardBody></Card>
    </>
  );
}
