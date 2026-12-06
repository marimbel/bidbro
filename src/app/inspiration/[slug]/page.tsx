import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Camera, MapPin, ReceiptText } from "lucide-react";
import { SiteShell } from "@/components/site/site-shell";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { StyleImage, hasStyleImage } from "@/components/real/style-image";
import { RoomGallery } from "@/components/real/room-gallery";
import { PALETTES } from "@/lib/real/palettes";
import { STYLES, styleBySlug } from "@/lib/real/styles";

export const dynamicParams = false;
export const generateStaticParams = () => STYLES.map((s) => ({ slug: s.slug }));
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const st = styleBySlug((await params).slug);
  return { title: st ? `${st.name} style` : "Style", description: st?.description };
}

export default async function StylePage({ params }: { params: Promise<{ slug: string }> }) {
  const st = styleBySlug((await params).slug);
  if (!st) notFound();
  const i = STYLES.indexOf(st);
  const related = [STYLES[(i + 1) % STYLES.length], STYLES[(i + 2) % STYLES.length], STYLES[(i + STYLES.length - 1) % STYLES.length]];
  return (
    <SiteShell>
      <Link href="/inspiration" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" /> All styles</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <RoomGallery style={st} />
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{st.name}</h1>
          <p className="mt-1 text-lg text-secondary-ink">{st.tagline}</p>
          <p className="mt-4 text-muted">{st.description}</p>
          <div className="mt-5 flex gap-2" aria-label="Palette">{st.palette.map((c, j) => (
            <div key={c + j} className="text-center"><span className="block size-10 rounded-bb border border-line" style={{ background: c }} /><span className="mt-1 block font-mono text-[10px] text-muted">{c}</span></div>))}</div>
          <div className="mt-6 grid gap-2">
            <Button asChild size="lg"><Link href={`/start?style=${st.slug}`}><Camera /> See my room in this style</Link></Button>
            <div className="grid grid-cols-2 gap-2">
              <Button asChild variant="secondary"><Link href={`/start?style=${st.slug}&goal=price`}><ReceiptText /> Price the materials</Link></Button>
              <Button asChild variant="secondary"><Link href={`/pros?q=${encodeURIComponent(st.pros)}`}><MapPin /> Find local pros</Link></Button>
            </div>
          </div>
          {hasStyleImage(st.slug) && <p className="mt-3 text-xs text-muted">Room examples generated with Google Gemini (SynthID watermark) — inspiration, not real projects.</p>}
        </div>
      </div>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <Card className="p-5"><h2 className="font-semibold">Signature materials</h2><ul className="mt-3 flex flex-wrap gap-2">{st.materials.map((m) => <li key={m}><Badge tone="brand">{m}</Badge></li>)}</ul></Card>
        <Card className="p-5"><h2 className="font-semibold">Hallmarks</h2><ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">{st.features.map((f) => <li key={f}>{f}</li>)}</ul></Card>
      </div>
      {PALETTES.some((p) => p.styles.includes(st.slug)) && (<>
        <h2 className="mt-10 text-lg font-semibold">Palettes that suit {st.name}</h2>
        <ul className="mt-3 flex flex-wrap gap-3">{PALETTES.filter((p) => p.styles.includes(st.slug)).map((p) => (
          <li key={p.slug}><Link href={`/inspiration/palettes/${p.slug}`} className="flex items-center gap-3 rounded-bb border border-line p-2 pr-4 hover:border-secondary">
            <span className="flex overflow-hidden rounded-[6px]" aria-hidden>{p.colors.map((c) => <span key={c.hex} className="h-8 w-5" style={{ background: c.hex }} />)}</span>
            <span className="text-sm font-medium">{p.name}</span></Link></li>))}</ul>
      </>)}
      <h2 className="mt-10 text-lg font-semibold">You might also like</h2>
      <ul className="mt-3 grid gap-4 sm:grid-cols-3">{related.map((r) => (
        <li key={r.slug}><Link href={`/inspiration/${r.slug}`} className="block overflow-hidden rounded-bb border border-line hover:border-secondary">
          <div className="aspect-[4/3] bg-bg"><StyleImage style={r} /></div><p className="p-3 text-sm font-medium">{r.name}</p></Link></li>))}</ul>
    </SiteShell>
  );
}
