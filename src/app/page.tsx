import Link from "next/link";
import { ArrowRight, BadgeCheck, Camera, MapPin, Mic, ReceiptText, ShieldCheck, Sparkles } from "lucide-react";
import { Bro } from "@/components/brand/bro";
import { SiteShell } from "@/components/site/site-shell";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { StyleImage } from "@/components/real/style-image";
import { LeadForm } from "@/components/marketing/lead-form";
import { STYLES } from "@/lib/real/styles";
import { PLANS } from "@/lib/billing/plans";
import { formatCents } from "@/lib/domain/money";

const STEPS = [
  { icon: Mic, title: "Tell us about it — or just talk", body: "Describe your project out loud. BidBro fills in the details, and you add a few photos of the room as it is today." },
  { icon: Camera, title: "See your room redesigned", body: "Google Gemini edits your actual photo: same room, new cabinets, floors, lighting and finishes in the style you pick." },
  { icon: ReceiptText, title: "Get a real materials price list", body: "Products found at Home Depot, Lowe's, Floor & Decor and more near your ZIP — with links, listed prices and totals you can export." },
  { icon: MapPin, title: "Find local pros", body: "Contractors, designers, artisans and showrooms around the Bay Area, from Google Maps." },
];

const FAQ = [
  ["Is the AI redesign what my room will really look like?", "It's a realistic visualization to help you decide, generated from your photo by Google Gemini. A contractor confirms what's buildable, and every AI image carries Google's invisible SynthID watermark."],
  ["Where do the prices come from?", "Gemini searches Google for products currently listed at retailers serving your ZIP. BidBro shows the retailer, the listed price and a link, and does the quantity and total math itself. Prices change, so confirm on the retailer's site before buying."],
  ["Do I have to type?", "No. Tap the microphone on any step and speak; BidBro transcribes it and fills in the form."],
  ["How are local businesses chosen?", "Search results come live from Google Maps. Businesses that claim a BidBro profile are marked as members. BidBro doesn't list businesses that haven't asked to be listed."],
  ["Where is my data stored?", "During the beta, your projects, photos and redesigns are saved in your own browser. Photos are sent to Google Gemini only when you ask for a redesign. Accounts that sync across devices are coming."],
  ["What does it cost?", "Free during the beta, with daily limits on AI images. Planned plans are below."],
];

export default function Landing() {
  const featured = ["japandi", "mid-century-modern", "modern-farmhouse", "craftsman", "coastal", "organic-modern", "industrial", "mediterranean"].map((s) => STYLES.find((x) => x.slug === s)!);
  return (
    <SiteShell wide>
      <section className="border-b border-line bg-bg">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-[1.15fr_.85fr] md:py-20">
          <div>
            <Badge tone="gold" className="mb-4">Now in beta · San Francisco Bay Area</Badge>
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl">Imagine it. Price it. <span className="text-secondary-ink">Build it.</span></h1>
            <p className="mt-4 max-w-xl text-lg text-muted">Snap a photo of your room, see it redesigned with AI, get a real materials price list with links to local retailers, and find Bay Area pros to build it.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/start">Start my project <ArrowRight /></Link></Button>
              <Button asChild size="lg" variant="secondary"><Link href="/inspiration">Not sure? Explore styles</Link></Button>
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-sm text-muted"><Mic className="size-4" /> No typing needed — describe it out loud.</p>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute inset-6 rounded-full bg-lightblue" aria-hidden />
            <Bro className="relative mx-auto h-auto w-64 sm:w-72" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title}><Card className="h-full p-5"><div className="flex items-center gap-2"><span className="inline-flex size-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">{i + 1}</span><s.icon className="size-5 text-secondary-ink" aria-hidden /></div>
              <h3 className="mt-3 font-semibold">{s.title}</h3><p className="mt-1 text-sm text-muted">{s.body}</p></Card></li>))}
        </ol>
      </section>

      <section className="border-y border-line bg-bg py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-2xl font-semibold tracking-tight">Don&apos;t know what you want? Start here.</h2><p className="mt-1 text-muted">{STYLES.length} design styles — from Japandi and Craftsman to Art Deco and Biophilic.</p></div>
            <Button asChild variant="secondary"><Link href="/inspiration">See all styles</Link></Button>
          </div>
          <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">{featured.map((st) => (
            <li key={st.slug}><Link href={`/inspiration/${st.slug}`} className="block overflow-hidden rounded-bb border border-line bg-surface hover:border-secondary">
              <div className="aspect-[4/3] bg-bg"><StyleImage style={st} /></div><p className="p-3 text-sm font-medium">{st.name}</p></Link></li>))}</ul>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-16 md:grid-cols-3">
        <Card className="p-6"><Sparkles className="size-5 text-secondary-ink" /><h3 className="mt-3 font-semibold">Real AI, on your photo</h3><p className="mt-2 text-sm text-muted">Powered by Google Gemini image editing. Your room&apos;s layout, windows and perspective stay put; the finishes change.</p></Card>
        <Card className="p-6"><ReceiptText className="size-5 text-secondary-ink" /><h3 className="mt-3 font-semibold">Prices you can click</h3><p className="mt-2 text-sm text-muted">Every material links to a real product page. Quantities include waste; totals are calculated to the cent. Export to CSV for your contractor.</p></Card>
        <Card className="p-6"><ShieldCheck className="size-5 text-secondary-ink" /><h3 className="mt-3 font-semibold">Honest by design</h3><p className="mt-2 text-sm text-muted">No made-up listings or prices. Sources are shown, AI images are watermarked, and businesses appear as members only when they sign up.</p></Card>
      </section>

      <section className="border-y border-line bg-bg py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 md:grid-cols-[1.2fr_1fr]">
          <div><p className="text-sm font-semibold text-secondary-ink">For contractors, designers & artisans</p><h2 className="mt-1 text-2xl font-semibold tracking-tight">Homeowners show up with photos, a style and a materials list</h2>
            <p className="mt-2 text-muted">Claim a free BidBro profile to appear in local search. BidBro Pro — scheduling, crew time tracking, change orders and job costing — is coming soon.</p></div>
          <div className="flex gap-3 md:justify-end"><Button asChild size="lg"><Link href="/for-pros">Get listed</Link></Button></div>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-8 max-w-2xl"><h2 className="text-2xl font-semibold tracking-tight">Pricing</h2><p className="mt-1 text-muted">Everything is free during the beta, with daily AI limits. Planned plans after launch:</p></div>
        <div className="grid gap-4 md:grid-cols-3">{PLANS.filter((p) => ["home_free", "home_plus", "contractor_professional"].includes(p.key)).map((p) => (
          <Card key={p.key} className={`flex flex-col p-5 ${p.highlight ? "border-secondary ring-1 ring-secondary" : ""}`}>
            <h3 className="font-semibold">{p.name}</h3>
            <p className="mt-2"><span className="text-3xl font-semibold tabular">{formatCents(p.priceCents, { whole: true })}</span><span className="text-sm text-muted">{p.interval === "month" ? " / month" : " one-time"}</span></p>
            <p className="mt-1 text-sm text-muted">{p.blurb}</p>
            <ul className="mt-4 flex-1 space-y-1.5 text-sm">{p.features.slice(0, 5).map((f) => <li key={f} className="flex gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{f}</li>)}</ul>
          </Card>))}</div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl px-4 pb-16">
        <h2 className="mb-6 text-2xl font-semibold tracking-tight">Questions</h2>
        <div className="divide-y divide-line rounded-bb border border-line">{FAQ.map(([q, a]) => (
          <details key={q} className="group p-4"><summary className="cursor-pointer list-none font-medium after:float-right after:text-muted after:content-['+'] group-open:after:content-['–']">{q}</summary><p className="mt-2 text-sm text-muted">{a}</p></details>))}</div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-16">
        <Card className="p-6"><h2 className="text-lg font-semibold">Get launch updates</h2><p className="mb-4 mt-1 text-sm text-muted">We&apos;ll email you when accounts and BidBro Pro open.</p><LeadForm kind="waitlist" cta="Join the list" /></Card>
      </section>
    </SiteShell>
  );
}
