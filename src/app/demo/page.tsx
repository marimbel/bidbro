import Link from "next/link";
import { Briefcase, HardHat, Home, ShieldCheck } from "lucide-react";
import { Bro, BidBroWordmark } from "@/components/brand/bro";
import { Card } from "@/components/ui/primitives";

export const metadata = { title: "Explore the demo" };

const ROLES = [
  { as: "homeowner", icon: Home, title: "Explore as Homeowner", who: "Dana Whitfield", desc: "Design studio, itemized estimate, contractor bids, decision approvals and progress for a kitchen remodel." },
  { as: "contractor", icon: Briefcase, title: "Explore as Contractor", who: "Priya Nair · Oak & Anchor Renovation Co.", desc: "Business dashboard, pipeline, schedule, time tracking, issues, change orders and job costing." },
  { as: "crew", icon: HardHat, title: "Explore as Crew Member", who: "Tyrell Brooks · Lead Carpenter", desc: "Mobile app: clock in, today's tasks, progress photos, voice reports and issue reporting." },
];

export default function DemoPicker() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-4xl flex-col px-4 py-10">
      <Link href="/" className="text-ink" aria-label="BidBro home"><BidBroWordmark height={28} /></Link>
      <div className="mt-10 flex items-center gap-5">
        <Bro variant="head" className="hidden h-24 w-auto sm:block" title="" aria-hidden />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Explore BidBro</h1>
          <p className="mt-1 text-muted">One fictional renovation company, one sample kitchen project, three points of view. Your session is private to this browser and can be reset anytime.</p>
        </div>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {ROLES.map((r) => (
          <Link key={r.as} href={`/demo/enter?as=${r.as}`} className="group rounded-bb focus-visible:outline-none">
            <Card className="flex h-full flex-col p-5 transition-colors group-hover:border-secondary">
              <r.icon className="size-6 text-secondary-ink" aria-hidden />
              <h2 className="mt-3 font-semibold">{r.title}</h2>
              <p className="text-xs text-muted">{r.who}</p>
              <p className="mt-3 flex-1 text-sm text-muted">{r.desc}</p>
              <span className="mt-4 text-sm font-medium text-primary group-hover:underline">Start →</span>
            </Card>
          </Link>
        ))}
      </div>
      <p className="mt-8 flex items-center gap-2 text-xs text-muted"><ShieldCheck className="size-4" /> All people, companies, addresses and prices are fictional. Integrations (AI, payments, storage) are simulated. <Link href="/demo/enter?as=admin" className="underline">Platform admin view</Link></p>
    </main>
  );
}
