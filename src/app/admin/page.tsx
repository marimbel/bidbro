"use client";
import Link from "next/link";
import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BidBroWordmark } from "@/components/brand/bro";
import { Badge, Card, CardBody, CardHeader, Input, PageHeader, DemoNotice } from "@/components/ui/primitives";
import { StatusBadge, Table } from "@/components/app/common";
import { PLANS } from "@/lib/billing/plans";
import { formatCents } from "@/lib/domain/money";

// Illustrative platform metrics for the demo. Production reads aggregates server-side (service role) after verifying is_platform_admin().
const METRICS = [["Homeowners", "1,284"], ["Contractor orgs", "63"], ["Active employees", "412"], ["Active subscriptions", "181"], ["MRR", "$6,940"], ["Trial → paid", "22%"]];
const USAGE = [{ f: "Ask Bro", credits: 18400, usd: 41.2 }, { f: "Daily reports", credits: 9600, usd: 63.5 }, { f: "Issue triage", credits: 3100, usd: 4.9 }, { f: "Design images", credits: 21800, usd: 146.0 }, { f: "Estimate review", credits: 5200, usd: 22.7 }];
const PRICING = [["gemini", "flash-lite", "0.25", "1.50", "—"], ["gemini", "flash", "0.75", "3.75", "—"], ["gemini", "pro", "2.00", "12.00", "—"], ["gemini", "image", "0.50", "3.00", "0.067"], ["anthropic", "claude", "3.00", "15.00", "—"]];

export default function Admin() {
  const [prices, setPrices] = useState(Object.fromEntries(PLANS.map((p) => [p.key, (p.priceCents / 100).toFixed(2)])));
  return (
    <div className="min-h-dvh">
      <header className="flex h-14 items-center gap-3 border-b border-line bg-surface px-6">
        <Link href="/" className="text-ink"><BidBroWordmark height={24} /></Link><Badge tone="danger"><ShieldAlert className="size-3" /> Platform admin</Badge>
        <span className="ml-auto"><DemoNotice>Illustrative metrics</DemoNotice></span>
      </header>
      <main id="main" className="mx-auto max-w-7xl px-6 py-6">
        <PageHeader title="Platform administration" description="Every admin action requires elevated authorization and is written to the audit log." />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">{METRICS.map(([l, v]) => <Card key={l} className="p-3"><p className="text-xs text-muted">{l}</p><p className="mt-1 text-xl font-semibold tabular">{v}</p></Card>)}</div>
        <div className="mt-4 grid gap-4 xl:grid-cols-3">
          <Card className="xl:col-span-2"><CardHeader title="AI usage by feature (30 days)" description="Credits consumed vs. provider cost" />
            <CardBody className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={USAGE}><CartesianGrid vertical={false} stroke="#DFE5EB" /><XAxis dataKey="f" fontSize={12} tickLine={false} axisLine={false} /><YAxis fontSize={12} tickLine={false} axisLine={false} width={48} /><Tooltip /><Bar isAnimationActive={false} dataKey="credits" fill="#64849D" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></CardBody></Card>
          <Card><CardHeader title="Unit economics (month)" /><CardBody className="space-y-2 text-sm">
            {[["Subscription revenue", "$6,940"], ["AI provider cost", `$${USAGE.reduce((a, u) => a + u.usd, 0).toFixed(0)}`], ["Storage (est.)", "$12"], ["Infrastructure (est.)", "$70"], ["Failed AI requests", "0.8%"], ["Generated images", "1,912"]].map(([l, v]) => <div key={l} className="flex justify-between"><span className="text-muted">{l}</span><span className="tabular">{v}</span></div>)}
            <p className="pt-2 text-xs text-muted">Hard stop: platform-wide daily AI spend cap $50 (usage_limits).</p></CardBody></Card>
        </div>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <Card><CardHeader title="Plans" description="Editable without redeploying (subscription_plans)" />
            <Table head={["Plan", "Audience", "Price (USD)", "Interval"]} rows={PLANS.map((p) => [p.name, p.audience, <Input key="i" aria-label={`${p.name} price`} className="h-8 w-24" value={prices[p.key]} onChange={(e) => setPrices((x) => ({ ...x, [p.key]: e.target.value }))} />, p.interval])} />
            <p className="px-4 pb-3 text-xs text-muted">Demo: edits are local. Saved changes write subscription_plans and an audit event. Current Professional price: {formatCents(Math.round(Number(prices.contractor_professional) * 100) || 0)}.</p></Card>
          <Card><CardHeader title="AI model pricing" description="Placeholders — verify before launch (ai_model_pricing)" />
            <Table head={["Provider", "Model", "$ / M input", "$ / M output", "$ / image"]} rows={PRICING.map((r) => r.map((c, i) => <span key={i} className={i > 1 ? "tabular" : ""}>{c}</span>))} /></Card>
        </div>
        <Card className="mt-4"><CardHeader title="Contractor verification & reports" />
          <Table head={["Organization", "License", "Verification", "Reports"]} rows={[["Oak & Anchor Renovation Co.", "DEMO-000000", <StatusBadge key="v" status="approved" label="Verified" />, "0"], ["Summit Ridge Contracting", "DEMO-111111", <StatusBadge key="v" status="approved" label="Verified" />, "0"], ["Bayline Home Works (demo)", "Pending upload", <StatusBadge key="v" status="proposed" label="Pending" />, "1"]]} /></Card>
      </main>
    </div>
  );
}
