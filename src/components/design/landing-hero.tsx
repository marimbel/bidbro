"use client";
import Link from "next/link";
import { ArrowRight, Mic } from "lucide-react";
import { Bro, type BroLook } from "@/components/brand/bro";
import { Badge, Button } from "@/components/ui/primitives";
import { StyleImage } from "@/components/real/style-image";
import { STYLES } from "@/lib/real/styles";
import { useDesignPrefs, type HeroLayout } from "@/lib/design-prefs";
import { cn } from "@/lib/utils";

const Headline = ({ className }: { className?: string }) => (
  <h1 className={cn("text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl", className)}>Imagine it. Price it. <span className="text-secondary-ink">Build it.</span></h1>
);
const Ctas = ({ center }: { center?: boolean }) => (
  <>
    <div className={cn("mt-7 flex flex-wrap gap-3", center && "justify-center")}>
      <Button asChild size="lg"><Link href="/start">Start my project <ArrowRight /></Link></Button>
      <Button asChild size="lg" variant="secondary"><Link href="/inspiration">Not sure? Explore styles</Link></Button>
    </div>
    <p className={cn("mt-4 flex items-center gap-1.5 text-sm text-muted", center && "justify-center")}><Mic className="size-4" /> No typing needed — describe it out loud.</p>
  </>
);
const BLURB = "Snap a photo of your room, see it redesigned with AI, get a real materials price list with links to local retailers, and find Bay Area pros to build it.";
const BACKDROP = ["japandi", "coastal", "modern-farmhouse", "industrial", "mediterranean", "mid-century-modern"].map((s) => STYLES.find((x) => x.slug === s)!);

export function HeroView({ layout, look, preview }: { layout: HeroLayout; look: BroLook; preview?: boolean }) {
  const H = preview ? "h2" : "h1";
  const head = H === "h1" ? <Headline /> : <h2 className="text-3xl font-semibold leading-[1.1] tracking-tight text-ink">Imagine it. Price it. <span className="text-secondary-ink">Build it.</span></h2>;
  if (layout === "centered") return (
    <section className="border-b border-line bg-bg">
      <div className="mx-auto max-w-3xl px-4 py-14 text-center md:py-20">
        <Bro look={look} variant="head" className="mx-auto h-auto w-28" />
        <Badge tone="gold" className="mb-4 mt-4">Now in beta · San Francisco Bay Area</Badge>
        {head}
        <p className="mx-auto mt-4 max-w-xl text-lg text-muted">{BLURB}</p>
        <Ctas center />
      </div>
    </section>
  );
  if (layout === "photo") return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="absolute inset-0 grid grid-cols-3 grid-rows-2" aria-hidden>{BACKDROP.map((s) => <div key={s.slug} className="overflow-hidden"><StyleImage style={s} /></div>)}</div>
      <div className="absolute inset-0 bg-bg/40" aria-hidden />
      <div className="relative mx-auto flex max-w-6xl items-end gap-6 px-4 py-14 md:py-24">
        <div className="max-w-xl rounded-bb border border-line bg-surface p-6 shadow-[var(--bb-shadow)] sm:p-8">
          <Badge tone="gold" className="mb-4">Now in beta · San Francisco Bay Area</Badge>
          {head}
          <p className="mt-4 text-muted">{BLURB}</p>
          <Ctas />
        </div>
        <Bro look={look} className="hidden h-auto w-40 shrink-0 md:block" />
      </div>
    </section>
  );
  return (
    <section className="border-b border-line bg-bg">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-[1.15fr_.85fr] md:py-20">
        <div>
          <Badge tone="gold" className="mb-4">Now in beta · San Francisco Bay Area</Badge>
          {head}
          <p className="mt-4 max-w-xl text-lg text-muted">{BLURB}</p>
          <Ctas />
        </div>
        <div className="relative mx-auto w-full max-w-sm">
          <div className="absolute inset-6 rounded-full bg-lightblue" aria-hidden />
          <Bro look={look} className="relative mx-auto h-auto w-64 sm:w-72" />
        </div>
      </div>
    </section>
  );
}

/** Landing hero that follows the layout + mascot chosen in the Design lab. */
export function LandingHero() {
  const { prefs } = useDesignPrefs();
  return <HeroView layout={prefs.hero} look={prefs.bro} />;
}
