import Link from "next/link";
import type { Metadata } from "next";
import { SiteShell } from "@/components/site/site-shell";
import { Button } from "@/components/ui/primitives";
import { StyleImage } from "@/components/real/style-image";
import { InspirationTabs } from "@/components/real/inspiration-tabs";
import { STYLES } from "@/lib/real/styles";

export const metadata: Metadata = { title: "Inspiration — explore design styles" };

export default function Inspiration() {
  return (
    <SiteShell>
      <InspirationTabs active="styles" />
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-secondary-ink">Not sure what you want?</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Explore {STYLES.length} design styles</h1>
          <p className="mt-2 text-muted">Browse looks from Japandi to Victorian. When one clicks, see it applied to a photo of your own room, get a priced materials list, or find Bay Area pros who specialize in it.</p>
        </div>
        <Button asChild variant="secondary"><Link href="/start">Skip — describe my project</Link></Button>
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {STYLES.map((st, i) => (
          <li key={st.slug}>
            <Link href={`/inspiration/${st.slug}`} className="group block overflow-hidden rounded-bb border border-line bg-surface transition-colors hover:border-secondary">
              <div className="aspect-[4/3] overflow-hidden bg-bg"><StyleImage style={st} priority={i < 6} className="transition-transform duration-300 group-hover:scale-[1.02]" /></div>
              <div className="p-4">
                <h2 className="font-semibold">{st.name}</h2>
                <p className="mt-0.5 text-sm text-muted">{st.tagline}</p>
                <div className="mt-3 flex gap-1" aria-hidden>{st.palette.map((c, j) => <span key={c + j} className="size-4 rounded-full border border-line" style={{ background: c }} />)}</div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </SiteShell>
  );
}
