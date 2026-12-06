"use client";
import { Check } from "lucide-react";
import { Bro, BidBroWordmark, BRO_LOOKS } from "@/components/brand/bro";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { HERO_LAYOUTS, THEMES, useDesignPrefs } from "@/lib/design-prefs";
import { HeroView } from "./landing-hero";
import { cn } from "@/lib/utils";

function Pick({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick}
    className={cn("relative rounded-bb border-2 bg-surface text-left transition-colors", on ? "border-primary" : "border-line hover:border-secondary")}>
    {on && <span className="absolute right-2 top-2 z-10 rounded-full bg-primary p-0.5 text-white"><Check className="size-3.5" aria-hidden /></span>}{children}</button>;
}

export function DesignLab() {
  const { prefs, save } = useDesignPrefs();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Design lab</h1>
      <p className="mt-2 max-w-2xl text-muted">Try different looks for BidBro. Each choice applies to the whole site right away and is saved in this browser only — visitors still see the default until we pick one.</p>
      <div className="mt-4"><Button variant="secondary" size="sm" onClick={() => save({ theme: "slate", hero: "split", bro: "classic" })}>Reset to default</Button></div>

      <h2 className="mt-10 text-xl font-semibold">Color &amp; type themes</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {THEMES.map((t) => (
          <li key={t.key}><Pick on={prefs.theme === t.key} onClick={() => save({ theme: t.key })}>
            <div data-theme={t.key === "slate" ? undefined : t.key} className="rounded-t-[6px] bg-bg p-4">
              <BidBroWordmark height={22} />
              <h3 className="mt-3 text-lg font-semibold text-ink">Imagine it.</h3>
              <p className="text-xs text-muted">Price it. Build it.</p>
              <div className="mt-3 flex gap-1.5"><span className="h-6 flex-1 rounded-bb bg-primary" /><span className="h-6 flex-1 rounded-bb bg-secondary" /><span className="h-6 flex-1 rounded-bb bg-gold" /><span className="h-6 flex-1 rounded-bb border border-line bg-surface" /></div>
              <span className="mt-3 inline-block rounded-bb bg-primary px-3 py-1 text-xs font-medium text-white">Start a project</span>
            </div>
            <div className="p-3"><p className="text-sm font-medium">{t.label}</p><p className="text-xs text-muted">{t.note}</p></div>
          </Pick></li>
        ))}
      </ul>

      <h2 className="mt-12 text-xl font-semibold">Mascot looks</h2>
      <p className="mt-1 text-sm text-muted">Same Bro, different outfits. The pick shows on the home page.</p>
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
        {BRO_LOOKS.map((l) => (
          <li key={l.key}><Pick on={prefs.bro === l.key} onClick={() => save({ bro: l.key })}>
            <div className={cn("flex h-40 items-end justify-center rounded-t-[6px] p-3", l.key === "night" ? "bg-[#11171e]" : l.key === "blueprint" ? "bg-[#1d3557]" : "bg-lightblue/60")}>
              <Bro look={l.key} title={`Bro — ${l.label} look`} className="h-full w-auto" />
            </div>
            <p className="p-2.5 text-sm font-medium">{l.label}</p>
          </Pick></li>
        ))}
      </ul>
      <Card className="mt-4 flex flex-wrap items-center gap-6 p-5">
        <p className="w-full text-sm font-medium">Badges &amp; avatars</p>
        {BRO_LOOKS.slice(0, 5).map((l) => (
          <span key={l.key} className="flex size-16 items-center justify-center overflow-hidden rounded-full border-2 border-line bg-lightblue/60"><Bro look={l.key} variant="head" title={`${l.label} avatar`} className="mt-3 h-16 w-auto" /></span>
        ))}
        <span className="flex size-16 items-center justify-center overflow-hidden rounded-full border-2 border-line bg-[#11171e]"><Bro look="night" variant="head" title="Night avatar" className="mt-3 h-16 w-auto" /></span>
      </Card>

      <h2 className="mt-12 text-xl font-semibold">Home page layouts</h2>
      <div className="mt-4 grid gap-6">
        {HERO_LAYOUTS.map((h) => (
          <Pick key={h.key} on={prefs.hero === h.key} onClick={() => save({ hero: h.key })}>
            <div className="flex items-center gap-2 p-3"><span className="text-sm font-medium">{h.label}</span><Badge>{h.note}</Badge></div>
            <div className="pointer-events-none max-h-[420px] overflow-hidden border-t border-line" inert><HeroView layout={h.key} look={prefs.bro} preview /></div>
          </Pick>
        ))}
      </div>
    </div>
  );
}
