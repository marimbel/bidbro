"use client";
import { useMemo } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Info } from "lucide-react";
import { Badge, Card, CardBody, CardHeader, PageHeader } from "@/components/ui/primitives";
import { Table } from "@/components/app/common";
import { CostLadder } from "@/components/home/approvals";
import * as D from "@/lib/demo/dataset";
import { priceEstimate, type PricingLine } from "@/lib/domain/pricing-engine";
import { formatCents } from "@/lib/domain/money";
import { titleCase } from "@/lib/utils";

const COLORS = ["#344F68", "#64849D", "#9FB6C8", "#E8B65D", "#C9D7E2", "#7A5718", "#2F6690", "#B9C4CE"];

export default function Estimates() {
  const est = useMemo(() => priceEstimate({
    location: { city: "San Leandro", region: "CA", postalCode: "94577" },
    lines: D.estimateItems.map((i): PricingLine => ({ category: i.category as PricingLine["category"], description: i.description, quantity: i.qty, unit: i.unit, unitCents: i.unitCents, wastePct: i.waste, sourceId: "demo_seed", confidence: "low", taxable: i.category === "material" })),
    overheadPct: 10, profitPct: 10, contingencyPct: 5, salesTaxPct: 0,
  }), []);
  const pie = Object.entries(est.byCategory).map(([k, v]) => ({ name: titleCase(k), value: v / 100 }));
  return (
    <>
      <PageHeader title="Estimate" description="Itemized, location-aware estimate for the Whitfield kitchen. An estimate is not a quote — contractor proposals set the actual price." />
      <CostLadder />
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Line items" description="San Leandro, CA 94577 · 208 sq ft kitchen" action={<Badge tone="warning">Low confidence · demo pricing</Badge>} />
          <Table head={["Item", "Category", "Qty (incl. waste)", "Unit cost", "Total"]} rows={est.lines.map((l) => [
            l.description, titleCase(l.category), <span key="q" className="whitespace-nowrap tabular">{l.extendedQuantity} {l.unit}{l.wastePct ? <span className="text-muted"> (+{l.wastePct}%)</span> : null}</span>,
            <span key="u" className="tabular">{formatCents(l.unitCents)}</span>, <span key="t" className="tabular font-medium">{formatCents(l.totalCents, { whole: true })}</span>])} />
          <CardBody className="border-t border-line">
            <dl className="ml-auto max-w-xs space-y-1 text-sm">
              {[["Subtotal", est.subtotal], ["Overhead (10%)", est.overhead], ["Profit (10%)", est.profit], ["Contingency (5%)", est.contingency], ["Sales tax", est.tax]].map(([l, v]) => (
                <div key={l as string} className="flex justify-between"><dt className="text-muted">{l}</dt><dd className="tabular">{formatCents(v as number, { whole: true })}</dd></div>))}
              <div className="flex justify-between border-t border-line pt-1 font-semibold"><dt>Estimated total</dt><dd className="tabular">{formatCents(est.total, { whole: true })}</dd></div>
              <div className="flex justify-between text-xs text-muted"><dt>Likely range</dt><dd className="tabular">{formatCents(est.low, { whole: true })} – {formatCents(est.high, { whole: true })}</dd></div>
            </dl>
          </CardBody>
        </Card>
        <div className="space-y-4">
          <Card>
            <CardHeader title="Where the money goes" />
            <CardBody className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart><Pie isAnimationActive={false} data={pie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={1}>{pie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie>
                  <Tooltip formatter={(v) => formatCents(Number(v) * 100, { whole: true })} /></PieChart>
              </ResponsiveContainer>
            </CardBody>
            <ul className="space-y-1 px-4 pb-4 text-xs">{pie.map((p, i) => <li key={p.name} className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: COLORS[i % COLORS.length] }} />{p.name}<span className="ml-auto tabular">{formatCents(p.value * 100, { whole: true })}</span></li>)}</ul>
          </Card>
          <Card>
            <CardHeader title="Pricing sources" />
            <CardBody className="space-y-2 text-sm">
              <p className="flex gap-2"><Info className="mt-0.5 size-4 shrink-0 text-info" /><span><strong>BidBro demonstration cost data</strong> — coverage: US-CA (illustrative); updated Dec 1, 2026; confidence: low.</span></p>
              <p className="text-xs text-muted">Production estimates draw on commercial cost datasets, government wage data, supplier catalogs, permit fee schedules and historical BidBro jobs — each line shows its source, date and confidence. BidBro never invents current prices.</p>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
