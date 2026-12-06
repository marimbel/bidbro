import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Camera, ReceiptText } from "lucide-react";
import { SiteShell } from "@/components/site/site-shell";
import { Button, Card } from "@/components/ui/primitives";
import { RoomGallery } from "@/components/real/room-gallery";
import { CopyHex } from "@/components/real/copy-hex";
import { StyleImage } from "@/components/real/style-image";
import { PALETTES, paletteBySlug } from "@/lib/real/palettes";
import { PALETTE_ROOMS } from "@/lib/real/rooms";
import { styleBySlug } from "@/lib/real/styles";

export const dynamicParams = false;
export const generateStaticParams = () => PALETTES.map((p) => ({ slug: p.slug }));
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = paletteBySlug((await params).slug);
  return { title: p ? `${p.name} palette` : "Palette", description: p?.description };
}

export default async function PalettePage({ params }: { params: Promise<{ slug: string }> }) {
  const p = paletteBySlug((await params).slug);
  if (!p) notFound();
  return (
    <SiteShell>
      <Link href="/inspiration/palettes" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> All palettes</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <RoomGallery palette={p} rooms={PALETTE_ROOMS} />
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{p.name}</h1>
          <p className="mt-1 text-lg text-secondary-ink">{p.mood}</p>
          <p className="mt-4 text-muted">{p.description}</p>
          <ul className="mt-6 grid grid-cols-5 gap-2">{p.colors.map((c) => (
            <li key={c.hex} className="text-center">
              <span className="block aspect-[3/4] rounded-bb border border-line" style={{ background: c.hex }} />
              <p className="mt-1.5 text-xs font-medium">{c.name}</p><p className="text-[11px] text-muted">{c.role}</p><CopyHex hex={c.hex} />
            </li>))}</ul>
          <div className="mt-6 grid gap-2">
            <Button asChild size="lg"><Link href={`/start?palette=${p.slug}`}><Camera /> Try this palette on my room</Link></Button>
            <Button asChild variant="secondary"><Link href={`/start?palette=${p.slug}&goal=price`}><ReceiptText /> Price materials in this palette</Link></Button>
          </div>
          <p className="mt-3 text-xs text-muted">Colors are approximate; check physical paint and material samples in your own light.</p>
        </div>
      </div>
      <h2 className="mt-10 text-lg font-semibold">Styles that work with {p.name}</h2>
      <ul className="mt-3 grid gap-4 sm:grid-cols-3">{p.styles.map((s) => styleBySlug(s)!).map((st) => (
        <li key={st.slug}><Link href={`/inspiration/${st.slug}`} className="block overflow-hidden rounded-bb border border-line hover:border-secondary">
          <div className="aspect-[4/3] bg-bg"><StyleImage style={st} /></div><p className="p-3 text-sm font-medium">{st.name}</p></Link></li>))}</ul>
      <Card className="mt-10 p-5 text-sm text-muted">Room examples are generated with Google Gemini (SynthID watermark) to show the palette — they&apos;re inspiration, not real projects.</Card>
    </SiteShell>
  );
}
