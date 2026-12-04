import type { Metadata } from "next";
import { CalendarClock, ClipboardCheck, Layers, LineChart, Users } from "lucide-react";
import { SiteShell } from "@/components/site/site-shell";
import { Card } from "@/components/ui/primitives";
import { LeadForm } from "@/components/marketing/lead-form";
import { TRADES } from "@/lib/real/places";

export const metadata: Metadata = { title: "For pros — get listed on BidBro" };

export default function ForPros() {
  return (
    <SiteShell>
      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="text-sm font-semibold text-secondary-ink">For contractors, designers and artisans</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Meet homeowners who already know what they want</h1>
          <p className="mt-3 text-muted">Homeowners arrive with photos, an AI redesign, a style and a priced materials list. Claim your free BidBro profile to show up in local search with your portfolio and specialties.</p>
          <ul className="mt-6 space-y-3 text-sm">
            {[[Users, "A claimed profile", "Your services, service area, styles you specialize in and past work — shown above general Google Maps results."],
              [LineChart, "Better-qualified leads", "Projects come with photos, dimensions, budget range and a materials list."],
              [CalendarClock, "Run the job in BidBro Pro (coming soon)", "Scheduling, crew time tracking, issues, change orders and job costing."],
              [ClipboardCheck, "Your listing, your data", "We only list businesses that ask to be listed. You can edit or remove your profile anytime."]].map(([I, t, d]) => {
              const Icon = I as typeof Users;
              return <li key={t as string} className="flex gap-3"><Icon className="mt-0.5 size-5 shrink-0 text-secondary-ink" aria-hidden /><div><p className="font-medium">{t as string}</p><p className="text-muted">{d as string}</p></div></li>;
            })}
          </ul>
          <p className="mt-6 flex items-center gap-1.5 text-xs text-muted"><Layers className="size-3.5" /> Starting in the SF Bay Area: {TRADES.slice(0, 8).join(", ")} and more.</p>
        </div>
        <Card className="self-start p-6">
          <h2 className="text-lg font-semibold">Request your listing</h2>
          <p className="mb-4 mt-1 text-sm text-muted">Tell us about your business. We&apos;ll verify it and send a link to claim your profile.</p>
          <LeadForm kind="demo" cta="Request listing" />
        </Card>
      </div>
    </SiteShell>
  );
}
