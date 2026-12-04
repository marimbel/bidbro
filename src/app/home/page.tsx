"use client";
import Image from "next/image";
import Link from "next/link";
import { Check, Circle } from "lucide-react";
import { Card, CardBody, CardHeader, PageHeader, Progress, DemoNotice } from "@/components/ui/primitives";
import { ActivityFeed, StatusBadge } from "@/components/app/common";
import { ApprovalsCard, CostLadder } from "@/components/home/approvals";
import { BeforeAfter } from "@/components/marketing/before-after";
import { useDemo } from "@/lib/demo/store";
import * as D from "@/lib/demo/dataset";
import { relToIso } from "@/lib/demo/time";
import { cn, formatDate } from "@/lib/utils";
import { asset } from "@/lib/asset";

const JOURNEY = ["Describe the project", "Upload existing photos", "Upload inspiration", "Confirm location & measurements", "Set a budget", "Generate design alternatives",
  "Review materials", "Itemized estimate", "Discover contractors", "Receive proposals", "Negotiate scope", "Approve decisions", "Finalize agreement", "Track construction"];

export default function HomeDashboard() {
  const { state } = useDemo();
  const p = D.projects[0];
  const customerActivity = state.activity.filter((a) => a.customerVisible); // internal updates are never shown here
  const photos = state.photos.filter((ph) => ph.customerVisible);
  return (
    <>
      <PageHeader title="Hi Dana" description="Here's where your kitchen stands." actions={<DemoNotice />} />
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card className="overflow-hidden">
            <div className="grid md:grid-cols-2">
              <BeforeAfter before="/demo/photos/before-kitchen.svg" after="/demo/designs/classic-shaker.svg" afterLabel="Your design" className="rounded-none border-0" />
              <div className="p-5">
                <div className="flex items-center justify-between"><p className="text-xs text-muted">{p.address}, {p.city}</p><StatusBadge status={p.status} /></div>
                <h2 className="mt-1 text-lg font-semibold">{p.title}</h2>
                <p className="mt-1 text-sm text-muted">With Oak &amp; Anchor Renovation Co.</p>
                <Progress value={p.percentComplete} className="mt-4" label="Project progress" />
                <p className="mt-1.5 text-xs text-muted">{p.percentComplete}% complete · target {formatDate(relToIso(p.target!), { month: "long", day: "numeric" })}</p>
                <ul className="mt-4 space-y-1.5 text-sm">
                  <li className="flex justify-between"><span className="text-muted">Now</span><span>Cabinet installation</span></li>
                  <li className="flex justify-between"><span className="text-muted">Next</span><span>Countertop template visit</span></li>
                  <li className="flex justify-between"><span className="text-muted">Project manager</span><span>{D.U.priya.fullName}</span></li>
                </ul>
              </div>
            </div>
          </Card>
          <CostLadder compact />
          <Card>
            <CardHeader title="Progress updates" description="Shared by your contractor" />
            <CardBody className="grid gap-5 md:grid-cols-2">
              <ActivityFeed items={customerActivity} limit={8} showVisibility={false} />
              <div className="grid grid-cols-2 gap-2 self-start">
                {photos.slice(0, 4).map((ph) => (
                  <figure key={ph.id} className="overflow-hidden rounded-bb border border-line">
                    <div className="relative aspect-[800/520]"><Image src={asset(ph.src)} alt={ph.caption} fill className="object-cover" unoptimized /></div>
                    <figcaption className="truncate p-1.5 text-[11px] text-muted">{ph.caption}</figcaption>
                  </figure>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>
        <div className="space-y-4">
          <ApprovalsCard />
          <Card>
            <CardHeader title="Your renovation journey" />
            <CardBody>
              <ol className="space-y-1.5 text-sm">
                {JOURNEY.map((s, i) => { const done = i < 13; const current = i === 13; return (
                  <li key={s} className={cn("flex items-center gap-2", current && "font-medium text-primary")}>
                    {done ? <Check className="size-4 text-success" aria-label="done" /> : <Circle className={cn("size-4", current ? "fill-secondary text-secondary-ink" : "text-line")} aria-label={current ? "current" : "upcoming"} />}{s}
                  </li>); })}
              </ol>
              <Link href="/home/projects/new" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">Start another project →</Link>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
