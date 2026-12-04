import Link from "next/link";
import { ArrowRight, BadgeCheck, Calculator, CalendarClock, ClipboardCheck, FileSignature, HardHat, Images, Layers, LineChart, MessagesSquare, ScrollText, ShieldCheck, Smartphone, Users } from "lucide-react";
import { Bro, BidBroWordmark } from "@/components/brand/bro";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { BeforeAfter } from "@/components/marketing/before-after";
import { ProductPreview } from "@/components/marketing/product-preview";
import { LeadForm } from "@/components/marketing/lead-form";
import { FOUNDING_OFFER, PLANS } from "@/lib/billing/plans";
import { formatCents } from "@/lib/domain/money";

const NAV = [["Homeowners", "#homeowners"], ["Contractors", "#contractors"], ["Pricing", "#pricing"], ["FAQ", "#faq"]];

const FAQ = [
  ["Is the estimate a quote?", "No. BidBro estimates are location-aware ranges built from labeled pricing sources. Contractors set the actual price in their proposals, and the app always shows estimated, proposed, approved and actual costs separately."],
  ["Does AI approve anything?", "Never. Ask Bro drafts and suggests. Contracts, change orders, prices, timesheets and payments always require a person with the right role to approve them."],
  ["Can I use BidBro Pro with customers I already have?", "Yes. Contractors can create projects for existing customers and invite them to a customer portal with a secure link — no marketplace required."],
  ["How does employee time tracking handle privacy?", "Clock-ins use server timestamps. Optional location verification is off by default, configurable per company, limited to work purposes and requires employee notice and consent. There is no background tracking."],
  ["Who can see our margins and labor rates?", "Only authorized roles in your company. Homeowners never see internal costs, private employee records or internal conversations — this is enforced in the database, not just hidden in the UI."],
  ["What happens to my documents if I cancel?", "You keep access to signed agreements and essential project records even if a subscription lapses."],
];

export default function Landing() {
  return (
    <div className="bg-surface">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <Link href="/" aria-label="BidBro home" className="text-ink"><BidBroWordmark height={30} /></Link>
          <nav aria-label="Marketing" className="hidden gap-5 text-sm text-muted md:flex">{NAV.map(([l, h]) => <a key={h} href={h} className="hover:text-ink">{l}</a>)}</nav>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link href="/login">Sign in</Link></Button>
            <Button asChild size="sm"><Link href="/demo">Explore the demo</Link></Button>
          </div>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-line bg-bg">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-[1.1fr_.9fr] md:py-20">
            <div>
              <Badge tone="gold" className="mb-4">Renovation, from first idea to final walkthrough</Badge>
              <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl">Imagine it. Price it. <span className="text-secondary-ink">Build it.</span></h1>
              <p className="mt-4 max-w-xl text-lg text-muted">Homeowners visualize and price their renovation, then hire with confidence. Contractors run sales, crews, time, issues and job costing in one place — with every decision on the record.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild size="lg"><Link href="/demo/enter?as=homeowner">I&apos;m planning a renovation <ArrowRight /></Link></Button>
                <Button asChild size="lg" variant="secondary"><Link href="/demo/enter?as=contractor">I run a construction business</Link></Button>
              </div>
              <p className="mt-4 text-xs text-muted">Live demo with a fictional company and sample kitchen project. No sign-up needed.</p>
            </div>
            <div className="relative mx-auto w-full max-w-sm">
              <div className="absolute inset-6 -z-0 rounded-full bg-lightblue" aria-hidden />
              <Bro className="relative mx-auto h-auto w-64 sm:w-72" />
            </div>
          </div>
        </section>

        {/* Homeowners */}
        <section id="homeowners" className="mx-auto max-w-6xl px-4 py-16">
          <div className="grid items-center gap-10 md:grid-cols-2">
            <BeforeAfter before="/demo/photos/before-kitchen.svg" after="/demo/designs/classic-shaker.svg" afterLabel="Design option" />
            <div>
              <p className="text-sm font-semibold text-secondary-ink">For homeowners</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight">See it before you spend on it</h2>
              <p className="mt-3 text-muted">Upload photos of your space and a few inspiration shots. BidBro generates design alternatives, lets you swap materials, and builds an itemized estimate for your zip code.</p>
              <ul className="mt-5 space-y-3 text-sm">
                {[[Images, "AI renovation visualizations", "Compare styles side-by-side with before-and-after views."], [Calculator, "Location-aware estimates", "Itemized ranges with every price source labeled — never a guess dressed up as a quote."], [Users, "Compare contractor bids", "Line-item proposals from vetted contractors, compared on scope, timeline and warranty."]].map(([I, t, d]) => {
                  const Icon = I as typeof Images;
                  return <li key={t as string} className="flex gap-3"><Icon className="mt-0.5 size-5 shrink-0 text-secondary-ink" aria-hidden /><div><p className="font-medium">{t as string}</p><p className="text-muted">{d as string}</p></div></li>;
                })}
              </ul>
            </div>
          </div>
        </section>

        {/* Product preview */}
        <section className="border-y border-line bg-bg py-16">
          <div className="mx-auto max-w-6xl px-4">
            <div className="mx-auto mb-8 max-w-2xl text-center">
              <h2 className="text-2xl font-semibold tracking-tight">Three apps. One shared project.</h2>
              <p className="mt-2 text-muted">Each person gets the view they need — and nothing they shouldn&apos;t see.</p>
            </div>
            <ProductPreview />
          </div>
        </section>

        {/* Contractors */}
        <section id="contractors" className="mx-auto max-w-6xl px-4 py-16">
          <div className="mb-10 max-w-2xl">
            <p className="text-sm font-semibold text-secondary-ink">For contractors</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">Run the whole business, not just the bid</h2>
            <p className="mt-3 text-muted">Bring your existing customers or win new ones in the marketplace. Then schedule crews, track time, document the job and know your margin while there&apos;s still time to protect it.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              [LineChart, "Sales pipeline & CRM", "Leads from the marketplace or your own referrals, tracked from first call to signed contract."],
              [CalendarClock, "Crew scheduling", "Drag-and-drop schedules with conflict detection, time off and subcontractor assignments."],
              [ClipboardCheck, "Time tracking & timesheets", "Clock-in on the job, breaks, job switching, corrections with approvals and payroll-ready exports."],
              [Layers, "Issues & change orders", "Field issues become proposed change orders. Nothing changes the contract until both sides approve."],
              [ScrollText, "Daily reports", "Ask Bro drafts the daily report from real time entries, tasks, issues and photos — you review before it's published."],
              [Calculator, "Job costing", "Estimated vs. actual labor, materials and subs with margin calculated deterministically to the cent."],
            ].map(([I, t, d]) => { const Icon = I as typeof LineChart; return (
              <Card key={t as string} className="p-5"><Icon className="size-5 text-secondary-ink" aria-hidden /><h3 className="mt-3 font-semibold">{t as string}</h3><p className="mt-1 text-sm text-muted">{d as string}</p></Card>); })}
          </div>
        </section>

        {/* Crew + AI + ledger */}
        <section className="border-y border-line bg-bg py-16">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 md:grid-cols-3">
            <Card className="p-6"><Smartphone className="size-5 text-secondary-ink" /><h3 className="mt-3 font-semibold">BidBro Crew, built for the job site</h3>
              <p className="mt-2 text-sm text-muted">Big buttons, minimal typing. Clock in, see today&apos;s tasks, snap progress photos, dictate a report or flag an issue — even offline. Unsynced items are clearly marked and never silently overwrite someone else&apos;s work.</p></Card>
            <Card className="p-6"><Calculator className="size-5 text-secondary-ink" /><h3 className="mt-3 font-semibold">AI-assisted estimates you can audit</h3>
              <p className="mt-2 text-sm text-muted">Quantities come from confirmed measurements. Prices come from labeled sources — supplier catalogs, wage data, your own price book — with coverage, date and confidence. AI helps explain and compare; it never does the authoritative math.</p></Card>
            <Card className="p-6"><FileSignature className="size-5 text-secondary-ink" /><h3 className="mt-3 font-semibold">A decision ledger both sides trust</h3>
              <p className="mt-2 text-sm text-muted">Every material choice, design change and change order is proposed, reviewed and approved by both parties. Approved changes create a new scope version and update the contract value — the history is never overwritten.</p></Card>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-6xl px-4 py-16">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="text-2xl font-semibold tracking-tight">Simple pricing</h2>
            <p className="mt-2 text-muted">Start free as a homeowner. Contractors pay per company, not per project.</p>
          </div>
          {(["home", "contractor"] as const).map((aud) => (
            <div key={aud} className="mb-10">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{aud === "home" ? "Homeowners" : "Contractors"}</h3>
              <div className="grid gap-4 md:grid-cols-3">
                {PLANS.filter((p) => p.audience === aud).map((p) => (
                  <Card key={p.key} className={`flex flex-col p-5 ${p.highlight ? "border-secondary ring-1 ring-secondary" : ""}`}>
                    <div className="flex items-center justify-between"><h4 className="font-semibold">{p.name}</h4>{p.highlight && <Badge tone="brand">Most popular</Badge>}</div>
                    <p className="mt-2"><span className="text-3xl font-semibold tabular">{formatCents(p.priceCents, { whole: true })}</span><span className="text-sm text-muted">{p.interval === "month" ? " / month" : " one-time"}</span></p>
                    <p className="mt-1 text-sm text-muted">{p.blurb}</p>
                    <ul className="mt-4 flex-1 space-y-1.5 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{f}</li>)}</ul>
                    <Button asChild variant={p.highlight ? "primary" : "secondary"} className="mt-5"><Link href={`/demo/enter?as=${aud === "home" ? "homeowner" : "contractor"}`}>Try it in the demo</Link></Button>
                  </Card>
                ))}
              </div>
            </div>
          ))}
          <Card className="flex flex-col items-start gap-4 border-gold bg-gold/10 p-6 md:flex-row md:items-center">
            <Bro variant="head" className="h-16 w-auto shrink-0" title="" aria-hidden />
            <div className="flex-1"><h3 className="font-semibold">{FOUNDING_OFFER.label} program</h3><p className="text-sm text-muted">{FOUNDING_OFFER.note} Founding members help shape the roadmap with monthly product calls.</p></div>
            <Button asChild variant="gold"><a href="#book-demo">Apply for a founding spot</a></Button>
          </Card>
          <p className="mt-4 text-center text-xs text-muted">Prices in USD. Billing runs in Stripe test mode during the demonstration period.</p>
        </section>

        {/* Demo / waitlist */}
        <section id="book-demo" className="border-y border-line bg-bg py-16">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 md:grid-cols-2">
            <Card className="p-6"><h2 className="text-lg font-semibold">Book a demo</h2><p className="mb-4 mt-1 text-sm text-muted">A 30-minute walkthrough for your team, using your kind of project.</p><LeadForm kind="demo" cta="Request a demo" /></Card>
            <Card className="p-6"><h2 className="text-lg font-semibold">Join the waitlist</h2><p className="mb-4 mt-1 text-sm text-muted">Be first to know when BidBro opens in your area.</p><LeadForm kind="waitlist" cta="Join the waitlist" /></Card>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl px-4 py-16">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight">Frequently asked questions</h2>
          <div className="divide-y divide-line rounded-bb border border-line">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group p-4"><summary className="cursor-pointer list-none font-medium marker:hidden after:float-right after:text-muted after:content-['+'] group-open:after:content-['–']">{q}</summary><p className="mt-2 text-sm text-muted">{a}</p></details>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-16">
          <Card className="p-6"><h2 className="text-lg font-semibold">Contact us</h2><p className="mb-4 mt-1 text-sm text-muted">Partnerships, press or investor questions.</p><LeadForm kind="contact" cta="Send message" /></Card>
        </section>
      </main>

      <footer className="border-t border-line bg-bg">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-8 text-sm text-muted">
          <BidBroWordmark height={22} className="text-ink" />
          <span>Imagine it. Price it. Build it.</span>
          <nav aria-label="Legal" className="ml-auto flex gap-4"><Link href="/legal/privacy" className="hover:text-ink">Privacy</Link><Link href="/legal/terms" className="hover:text-ink">Terms</Link><Link href="/demo" className="hover:text-ink">Demo</Link></nav>
          <p className="flex w-full items-center gap-1.5 text-xs"><ShieldCheck className="size-3.5" /> Demonstration build. BidBro does not provide legal, payroll, code-compliance or structural certification. <HardHat className="ml-1 size-3.5" /> Mascot artwork is an in-house placeholder.</p>
          <p className="flex items-center gap-1.5 text-xs"><MessagesSquare className="size-3.5" /> Questions? Use the contact form above.</p>
        </div>
      </footer>
    </div>
  );
}
