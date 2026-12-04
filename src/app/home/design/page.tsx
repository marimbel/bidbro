"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { Badge, Button, Card, CardBody, CardHeader, PageHeader } from "@/components/ui/primitives";
import { BeforeAfter } from "@/components/marketing/before-after";
import * as D from "@/lib/demo/dataset";
import { formatCents } from "@/lib/domain/money";
import { cn } from "@/lib/utils";
import { asset } from "@/lib/asset";

const QTY: Record<string, number> = { Cabinets: 28, Countertops: 62 * 1.08, Backsplash: 38 * 1.12, Flooring: 208 * 1.1 };

export default function DesignStudio() {
  const [design, setDesign] = useState(D.designs.find((d) => d.selected)!.id);
  const [picks, setPicks] = useState<Record<string, string>>(Object.fromEntries(D.materials.filter((m) => "selected" in m).map((m) => [m.category, m.id])));
  const [genNote, setGenNote] = useState<string | null>(null);
  const current = D.designs.find((d) => d.id === design)!;
  const categories = [...new Set(D.materials.map((m) => m.category))];
  const baseline = Object.fromEntries(D.materials.filter((m) => "selected" in m).map((m) => [m.category, m]));
  const delta = categories.reduce((a, c) => {
    const m = D.materials.find((x) => x.id === picks[c])!;
    return a + Math.round((m.unitCents - baseline[c].unitCents) * QTY[c]);
  }, 0);

  return (
    <>
      <PageHeader title="Design Studio" description="Compare design directions and materials. Images in this demo are pre-generated illustrations; live AI generation uses your plan's image allowance."
        actions={<Button variant="subtle" onClick={() => setGenNote("Live generation is disabled in the public demo to control costs. Signed-in Home Plus users get 30 images/month.")}><Sparkles /> Generate new variation</Button>} />
      {genNote && <p role="status" className="mb-4 rounded-bb bg-info-soft px-3 py-2 text-sm text-info">{genNote}</p>}
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card className="overflow-hidden"><BeforeAfter before="/demo/photos/before-kitchen.svg" after={current.image} afterLabel={current.name} className="rounded-none border-0" /></Card>
          <div className="grid gap-3 sm:grid-cols-3">
            {D.designs.map((d) => (
              <button key={d.id} onClick={() => setDesign(d.id)} aria-pressed={design === d.id} className={cn("overflow-hidden rounded-bb border bg-surface text-left", design === d.id ? "border-primary ring-2 ring-primary/30" : "border-line hover:border-secondary")}>
                <div className="relative aspect-[800/520]"><Image src={asset(d.image)} alt={d.name} fill className="object-cover" unoptimized /></div>
                <div className="p-3"><div className="flex items-center justify-between"><p className="text-sm font-medium">{d.name}</p>{d.selected && <Badge tone="success"><Check className="size-3" /> Chosen</Badge>}</div>
                  <p className="mt-0.5 text-xs text-muted">{d.summary}</p><p className="mt-1 text-xs tabular">{d.deltaCents ? `+${formatCents(d.deltaCents, { whole: true })} vs. chosen` : "Baseline"}</p></div>
              </button>
            ))}
          </div>
        </div>
        <Card>
          <CardHeader title="Materials" description="Swap options to see the cost impact" />
          <CardBody className="space-y-4">
            {categories.map((c) => (
              <fieldset key={c}><legend className="mb-1.5 text-sm font-medium">{c}</legend>
                <div className="space-y-1.5">{D.materials.filter((m) => m.category === c).map((m) => (
                  <label key={m.id} className={cn("flex cursor-pointer items-center gap-2 rounded-bb border px-2.5 py-2 text-sm", picks[c] === m.id ? "border-primary bg-lightblue/40" : "border-line")}>
                    <input type="radio" name={c} className="accent-[var(--bb-primary)]" checked={picks[c] === m.id} onChange={() => setPicks((p) => ({ ...p, [c]: m.id }))} />
                    <span className="flex-1">{m.name}</span><Badge>{m.tier}</Badge><span className="w-20 text-right text-xs tabular text-muted">{formatCents(m.unitCents)}/{m.unit}</span>
                  </label>))}</div>
              </fieldset>
            ))}
            <div className="rounded-bb bg-bg p-3">
              <p className="text-xs text-muted">Change vs. approved selections</p>
              <p className={cn("text-xl font-semibold tabular", delta > 0 ? "text-danger" : delta < 0 ? "text-success" : "")}>{delta > 0 ? "+" : ""}{formatCents(delta, { whole: true })}</p>
              <p className="mt-1 text-xs text-muted">Material cost only, demo pricing incl. waste. Changing an approved selection creates a decision for your contractor to review.</p>
            </div>
            <Button asChild variant="secondary" className="w-full"><Link href="/home/estimates">See full estimate</Link></Button>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
