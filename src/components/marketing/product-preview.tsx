"use client";
import * as Tabs from "@radix-ui/react-tabs";
import { AlertTriangle, CheckCircle2, Clock, HardHat, Home, Briefcase } from "lucide-react";
import { Badge, Progress } from "@/components/ui/primitives";

const tabCls = "flex items-center gap-2 rounded-bb px-3 py-1.5 text-sm text-ink/80 data-[state=active]:bg-surface data-[state=active]:text-ink data-[state=active]:shadow-[var(--bb-shadow)]";

export function ProductPreview() {
  return (
    <Tabs.Root defaultValue="pro" className="w-full">
      <Tabs.List aria-label="Product preview" className="mx-auto mb-4 flex w-fit gap-1 rounded-bb bg-lightblue/70 p-1">
        <Tabs.Trigger value="home" className={tabCls}><Home className="size-4" /> BidBro Home</Tabs.Trigger>
        <Tabs.Trigger value="pro" className={tabCls}><Briefcase className="size-4" /> BidBro Pro</Tabs.Trigger>
        <Tabs.Trigger value="crew" className={tabCls}><HardHat className="size-4" /> BidBro Crew</Tabs.Trigger>
      </Tabs.List>
      <div className="rounded-bb border border-line bg-bg p-3 shadow-[var(--bb-shadow)] sm:p-5">
        <Tabs.Content value="home" className="grid gap-3 md:grid-cols-3">
          <div className="rounded-bb border border-line bg-surface p-4 md:col-span-2">
            <div className="flex items-center justify-between"><p className="text-sm font-semibold">Whitfield Kitchen Remodel</p><Badge tone="info" dot>In progress</Badge></div>
            <Progress value={42} className="mt-3" label="Project progress" /><p className="mt-1 text-xs text-muted">42% complete · Upper cabinets going in today</p>
            <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
              {[["Estimated", "$51.2k", "neutral"], ["Proposed", "$52.4k", "info"], ["Approved", "$52.4k", "success"], ["Actual paid", "$15.7k", "brand"]].map(([l, v, t]) => (
                <div key={l} className="rounded-bb border border-line p-2"><Badge tone={t as "info"}>{l}</Badge><p className="mt-1.5 text-sm font-semibold tabular">{v}</p></div>))}
            </div>
          </div>
          <div className="rounded-bb border border-warning/30 bg-warning-soft p-4">
            <p className="text-sm font-semibold text-warning">Needs your approval</p>
            <p className="mt-1 text-sm text-ink">Change order #1 · Replace water-damaged subfloor</p>
            <p className="mt-1 text-xs text-muted">+$1,850 · +1 day · contractor approved</p>
          </div>
        </Tabs.Content>
        <Tabs.Content value="pro" className="grid gap-3 md:grid-cols-4">
          {[["Monthly revenue", "$44.4k", "MTD"], ["Active projects", "3", "1 at risk"], ["Clocked in now", "4", "of 6 field staff"], ["Pending change orders", "1", "$1,850"]].map(([l, v, s]) => (
            <div key={l} className="rounded-bb border border-line bg-surface p-3"><p className="text-xs text-muted">{l}</p><p className="mt-1 text-xl font-semibold tabular">{v}</p><p className="text-xs text-muted">{s}</p></div>))}
          <div className="rounded-bb border border-line bg-surface p-3 md:col-span-2">
            <p className="mb-2 text-sm font-semibold">Job profitability</p>
            {[["Whitfield Kitchen", 65, "16.8%"], ["Castillo Bath", 58, "12.4%"], ["Nguyen Deck", 88, "24.1% est."]].map(([n, w, m]) => (
              <div key={n as string} className="mb-2 flex items-center gap-3 text-xs"><span className="w-28 truncate">{n}</span><Progress value={w as number} className="flex-1" label={`${n} profitability`} /><span className="w-16 text-right tabular">{m}</span></div>))}
          </div>
          <div className="rounded-bb border border-line bg-surface p-3 md:col-span-2">
            <p className="mb-2 text-sm font-semibold">Open issues</p>
            <ul className="space-y-1.5 text-xs">
              <li className="flex items-center gap-2"><AlertTriangle className="size-3.5 text-danger" /> BB-1 Water damage under sink base <Badge tone="warning" className="ml-auto">Awaiting review</Badge></li>
              <li className="flex items-center gap-2"><AlertTriangle className="size-3.5 text-warning" /> BB-2 Hinge plates don&apos;t match spec <Badge tone="info" className="ml-auto">In progress</Badge></li>
            </ul>
          </div>
        </Tabs.Content>
        <Tabs.Content value="crew" className="flex justify-center">
          <div className="w-64 rounded-[28px] border-[6px] border-ink bg-surface p-4">
            <p className="text-xs text-muted">Today · Whitfield residence</p>
            <p className="mt-1 text-base font-semibold">Install upper cabinets</p>
            <div className="mt-3 rounded-bb bg-success-soft p-3 text-center"><Clock className="mx-auto size-5 text-success" /><p className="mt-1 text-lg font-semibold tabular text-success">3h 42m</p><p className="text-xs text-success">On the clock</p></div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              {["Take photo", "Report issue", "Voice report", "Checklist"].map((x) => <div key={x} className="rounded-bb border border-line py-3 text-center font-medium">{x}</div>)}
            </div>
            <p className="mt-3 flex items-center gap-1 text-xs text-success"><CheckCircle2 className="size-3.5" /> All changes synced</p>
          </div>
        </Tabs.Content>
      </div>
    </Tabs.Root>
  );
}
