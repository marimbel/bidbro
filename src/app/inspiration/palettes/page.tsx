import Link from "next/link";
import type { Metadata } from "next";
import { SiteShell } from "@/components/site/site-shell";
import { Badge } from "@/components/ui/primitives";
import { InspirationTabs } from "@/components/real/inspiration-tabs";
import { PaletteImage } from "@/components/real/style-image";
import { PALETTES } from "@/lib/real/palettes";

export const metadata: Metadata = { title: "Color palettes — Inspiration" };

export default function Palettes() {
  return (
    <SiteShell>
      <InspirationTabs active="palettes" />
      <div className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight">Explore {PALETTES.length} color palettes</h1>
        <p className="mt-2 text-muted">See how each palette looks in a living room, kitchen and bedroom — then try it on a photo of your own space.</p>
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {PALETTES.map((p, i) => (
          <li key={p.slug}>
            <Link href={`/inspiration/palettes/${p.slug}`} className="group block overflow-hidden rounded-bb border border-line bg-surface hover:border-secondary">
              <div className="aspect-[4/3] overflow-hidden bg-bg"><PaletteImage palette={p} priority={i < 6} className="transition-transform duration-300 group-hover:scale-[1.02]" /></div>
              <div className="flex h-10" aria-hidden>{p.colors.map((c) => <span key={c.hex} className="flex-1" style={{ background: c.hex }} />)}</div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">{p.name}</h2><Badge>{p.temperature}</Badge></div>
                <p className="mt-0.5 text-sm text-muted">{p.mood}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </SiteShell>
  );
}
