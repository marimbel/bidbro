"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Download, ExternalLink, ImagePlus, Loader2, MapPin, ReceiptText, Sparkles, Trash2, Wand2 } from "lucide-react";
import { SiteShell } from "@/components/site/site-shell";
import { MicButton } from "@/components/site/mic-button";
import { Badge, Button, Card, CardBody, CardHeader, Label, Select, Textarea } from "@/components/ui/primitives";
import { BlobImage, Compare } from "@/components/real/blob-image";
import { MapsResults } from "@/components/real/maps-results";
import { SearchSuggestions } from "@/components/real/search-suggestions";
import { BUDGETS, CATEGORIES, deleteProject, tierFromBudget, updateProject, useProjects, type Project } from "@/lib/real/projects";
import { STYLES, styleBySlug } from "@/lib/real/styles";
import { api } from "@/lib/real/api";
import type { PricingResponse, ProsResponse, VisualizeResponse } from "@/lib/real/schemas";
import { base64ToBlob, blobToBase64, getPhoto, putPhoto } from "@/lib/offline/idb";
import { ACCEPTED_IMAGES, compressImage } from "@/lib/real/image";
import { formatCents } from "@/lib/domain/money";
import { formatDate } from "@/lib/utils";

function Redesign({ p }: { p: Project }) {
  const [photoId, setPhotoId] = useState(p.photos[0]?.id ?? "");
  const [style, setStyle] = useState(p.style ?? "");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function addPhotos(files: FileList | null) {
    for (const f of Array.from(files ?? []).slice(0, 8)) {
      if (!ACCEPTED_IMAGES.includes(f.type) && !f.type.startsWith("image/")) continue;
      const { blob, width, height } = await compressImage(f);
      const id = crypto.randomUUID();
      await putPhoto(id, blob);
      updateProject(p.id, (x) => ({ photos: [...x.photos, { id, name: f.name, width, height }] }));
      setPhotoId((cur) => cur || id);
    }
  }
  async function generate() {
    setErr(null); setBusy(true);
    try {
      const blob = await getPhoto(photoId);
      if (!blob) throw new Error("Photo not found on this device.");
      const st = styleBySlug(style);
      const r = await api<VisualizeResponse>("visualize", { json: { image: { mimeType: "image/jpeg", data: await blobToBase64(blob) }, style: st?.name,
        roomType: CATEGORIES.find((c) => c[0] === p.category)?.[1].toLowerCase(), instructions: [p.description, notes].filter(Boolean).join(" ").slice(0, 1000) } });
      const id = crypto.randomUUID();
      await putPhoto(id, base64ToBlob(r.image.data, r.image.mimeType));
      updateProject(p.id, (x) => ({ renders: [{ id, photoId, style: st?.name ?? "Homeowner's description", prompt: r.prompt, createdAt: new Date().toISOString() }, ...x.renders] }));
    } catch (e) { setErr(e instanceof Error ? e.message : "Couldn't generate the redesign."); }
    finally { setBusy(false); }
  }

  return (
    <Card>
      <CardHeader title="See it redesigned" description="Gemini edits your actual photo — same room, new finishes. The photo is sent to Google to do this; avoid photos that show people or documents." />
      <CardBody className="space-y-4">
        {!p.photos.length ? (
          <label className="flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-bb border-2 border-dashed border-line bg-bg text-sm text-muted hover:border-secondary">
            <ImagePlus className="size-6" /> Add a photo of the room<input type="file" accept="image/*" capture="environment" multiple className="sr-only" onChange={(e) => addPhotos(e.target.files)} />
          </label>
        ) : (<>
          <div className="flex gap-2 overflow-x-auto pb-1">{p.photos.map((ph) => (
            <button key={ph.id} onClick={() => setPhotoId(ph.id)} aria-pressed={photoId === ph.id} aria-label={`Use photo ${ph.name}`} className={`size-20 shrink-0 overflow-hidden rounded-bb border-2 ${photoId === ph.id ? "border-primary" : "border-transparent"}`}><BlobImage id={ph.id} alt={ph.name} /></button>))}
            <label className="flex size-20 shrink-0 cursor-pointer items-center justify-center rounded-bb border-2 border-dashed border-line text-muted" aria-label="Add photos"><ImagePlus className="size-5" /><input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addPhotos(e.target.files)} /></label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1"><Label htmlFor="st">Style</Label><Select id="st" value={style} onChange={(e) => setStyle(e.target.value)}><option value="">Use my description</option>{STYLES.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</Select></div>
            <div className="grid gap-1"><div className="flex items-center justify-between"><Label htmlFor="nt">Anything specific?</Label><MicButton label="Say what you want changed" onText={(t) => setNotes(t)} /></div>
              <Textarea id="nt" className="min-h-10" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="White oak cabinets, keep the window…" /></div>
          </div>
          <Button onClick={generate} disabled={busy || !photoId}>{busy ? <><Loader2 className="animate-spin" /> Redesigning (≈20–40 s)…</> : <><Wand2 /> Generate redesign</>}</Button>
          {err && <p role="alert" className="text-sm text-danger">{err}</p>}
        </>)}
        {p.renders.map((r) => (
          <figure key={r.id} className="space-y-1">
            <Compare beforeId={r.photoId} afterId={r.id} label={r.style} />
            <figcaption className="flex items-center justify-between text-xs text-muted"><span>AI-generated concept (SynthID) · {r.style} · {formatDate(r.createdAt, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
              <button className="inline-flex items-center gap-1 hover:text-danger" onClick={() => updateProject(p.id, (x) => ({ renders: x.renders.filter((y) => y.id !== r.id) }))}><Trash2 className="size-3.5" /> Remove</button></figcaption>
          </figure>))}
      </CardBody>
    </Card>
  );
}

function PriceList({ p }: { p: Project }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const pr = p.pricing;
  async function run() {
    setErr(null); setBusy(true);
    try {
      const r = await api<PricingResponse>("pricing", { json: { description: p.description || p.title, category: p.category, style: styleBySlug(p.style ?? "")?.name,
        zip: p.zip ?? "", lengthFt: p.lengthFt, widthFt: p.widthFt, tier: tierFromBudget(p.budget) } });
      updateProject(p.id, { pricing: r });
    } catch (e) { setErr(e instanceof Error ? e.message : "Price lookup failed."); }
    finally { setBusy(false); }
  }
  function csv() {
    const rows = [["Category", "Item", "Spec", "Qty incl. waste", "Unit", "Supplier", "Product", "Listed price", "Price unit", "Line total", "URL"]];
    pr!.lines.forEach((l) => (l.offers.length ? l.offers : [null]).forEach((o) => rows.push([l.category, l.item, l.spec, String(l.extendedQuantity), l.unit,
      o?.supplier ?? "", o?.productName ?? "", o ? (o.priceCents / 100).toFixed(2) : "", o?.priceUnit ?? "", o ? (o.extendedCents / 100).toFixed(2) : "", o?.url ?? ""])));
    const blob = new Blob([rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `${p.title.replace(/\W+/g, "-")}-materials.csv` });
    a.click(); URL.revokeObjectURL(a.href);
  }
  return (
    <Card>
      <CardHeader title="Materials price list" description="Real products found by Google Search at retailers near your ZIP; quantities and totals calculated by BidBro."
        action={pr ? <Button size="sm" variant="secondary" onClick={csv}><Download /> CSV</Button> : undefined} />
      <CardBody className="space-y-4">
        {!p.zip && <p className="text-sm text-warning">Add your ZIP code in the project details for local prices.</p>}
        <Button onClick={run} disabled={busy || !p.zip}>{busy ? <><Loader2 className="animate-spin" /> Searching retailers (≈30–60 s)…</> : <><ReceiptText /> {pr ? "Refresh prices" : "Build my price list"}</>}</Button>
        {err && <p role="alert" className="text-sm text-danger">{err}</p>}
        {pr && (<>
          <div className="flex flex-wrap items-end gap-6 rounded-bb bg-bg p-3">
            <div><p className="text-xs text-muted">Materials total (lowest → highest offers)</p><p className="text-2xl font-semibold tabular">{formatCents(pr.totals.lowCents, { whole: true })} – {formatCents(pr.totals.highCents, { whole: true })}</p></div>
            <p className="text-xs text-muted">Prices as listed on {formatDate(pr.asOf, { month: "short", day: "numeric", year: "numeric" })}. Materials only, before tax and delivery.{pr.totals.linesWithoutPrice ? ` ${pr.totals.linesWithoutPrice} item(s) had no price found.` : ""}</p>
          </div>
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs text-muted"><th className="px-2 py-2">Item</th><th className="px-2 py-2">Qty</th><th className="px-2 py-2">Where to buy</th><th className="px-2 py-2 text-right">Line total</th></tr></thead>
            <tbody>{pr.lines.map((l, i) => (
              <tr key={i} className="border-b border-line align-top last:border-0">
                <td className="px-2 py-2"><p className="font-medium">{l.item}</p><p className="text-xs text-muted">{l.category}{l.spec ? ` · ${l.spec}` : ""}</p></td>
                <td className="whitespace-nowrap px-2 py-2 tabular">{l.extendedQuantity} {l.unit}{l.wastePct ? <span className="block text-xs text-muted">incl. {l.wastePct}% waste</span> : null}</td>
                <td className="px-2 py-2">{l.offers.length ? <ul className="space-y-1">{l.offers.map((o) => (
                  <li key={o.url}><a href={o.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-primary hover:underline">{o.supplier}: {o.productName}<ExternalLink className="size-3" /></a>
                    <span className="ml-1 text-xs tabular text-muted">{formatCents(o.priceCents)} / {o.priceUnit}</span>{!o.trustedDomain && <Badge tone="warning" className="ml-1">Check site</Badge>}</li>))}</ul>
                  : <span className="text-xs text-muted">No listing found — ask your contractor</span>}</td>
                <td className="whitespace-nowrap px-2 py-2 text-right tabular">{l.lowCents === null ? "—" : l.lowCents === l.highCents ? formatCents(l.lowCents, { whole: true }) : `${formatCents(l.lowCents, { whole: true })}–${formatCents(l.highCents!, { whole: true })}`}</td>
              </tr>))}</tbody>
          </table></div>
          {!!pr.assumptions.length && <div><p className="text-sm font-medium">Assumptions</p><ul className="mt-1 list-disc pl-5 text-xs text-muted">{pr.assumptions.map((a) => <li key={a}>{a}</li>)}</ul></div>}
          <p className="flex gap-1.5 text-xs text-muted"><AlertTriangle className="size-3.5 shrink-0" /> Prices and availability change; confirm on each retailer&apos;s site. BidBro isn&apos;t affiliated with these retailers.</p>
          <SearchSuggestions html={pr.searchSuggestionsHtml} />
        </>)}
      </CardBody>
    </Card>
  );
}

function LocalPros({ p }: { p: Project }) {
  const st = styleBySlug(p.style ?? "");
  const cat = CATEGORIES.find((c) => c[0] === p.category)?.[1].toLowerCase() ?? "home";
  const [query, setQuery] = useState(p.pros?.query ?? (st ? `${st.pros} for a ${cat} remodel` : `${cat} remodeling contractor`));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function run() {
    setErr(null); setBusy(true);
    try { const r = await api<ProsResponse>("pros", { json: { query, city: p.city } }); updateProject(p.id, { pros: { ...r, query } }); }
    catch (e) { setErr(e instanceof Error ? e.message : "Search failed."); } finally { setBusy(false); }
  }
  return (
    <Card>
      <CardHeader title={`Local pros near ${p.city ?? "you"}`} description="Contractors, designers and showrooms from Google Maps." />
      <CardBody className="space-y-3">
        <div className="flex gap-2"><input aria-label="What kind of pro" value={query} onChange={(e) => setQuery(e.target.value)} className="h-9 flex-1 rounded-bb border border-line px-3 text-sm" />
          <MicButton label="Say what kind of pro" onText={(t) => setQuery(t)} /><Button onClick={run} disabled={busy || query.trim().length < 2}>{busy ? <Loader2 className="animate-spin" /> : <MapPin />} Search</Button></div>
        {err && <p role="alert" className="text-sm text-danger">{err}</p>}
        {p.pros && <MapsResults result={p.pros} />}
      </CardBody>
    </Card>
  );
}

function Workspace() {
  const router = useRouter();
  const id = useSearchParams().get("id") ?? "";
  const projects = useProjects();
  const p = projects.find((x) => x.id === id);
  if (!p) return <Card className="p-6 text-center"><p className="font-medium">Project not found on this device.</p><p className="mt-1 text-sm text-muted">Projects are saved in the browser where you created them.</p>
    <div className="mt-4 flex justify-center gap-2"><Button asChild><Link href="/start">Start a project</Link></Button><Button asChild variant="secondary"><Link href="/projects">My projects</Link></Button></div></Card>;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/projects" className="text-sm text-muted hover:text-ink">← My projects</Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{p.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">{p.description || "No description yet."}</p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
            <Badge>{CATEGORIES.find((c) => c[0] === p.category)?.[1]}</Badge>{p.style && <Badge tone="brand">{styleBySlug(p.style)?.name}</Badge>}
            {p.city && <Badge>{p.city}{p.zip ? ` ${p.zip}` : ""}</Badge>}{p.lengthFt && p.widthFt && <Badge>{p.lengthFt}×{p.widthFt} ft</Badge>}
            {p.budget && <Badge>{BUDGETS.find((b) => b[0] === p.budget)?.[1]}</Badge>}
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => { if (confirm("Delete this project from this device?")) { deleteProject(p.id); router.push("/projects"); } }}><Trash2 /> Delete</Button>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Redesign p={p} />
        <div className="space-y-5"><PriceList p={p} /><LocalPros p={p} /></div>
      </div>
      <p className="mt-6 flex items-center gap-1.5 text-xs text-muted"><Sparkles className="size-3.5" /> Saved in this browser. Accounts that sync across devices are coming.</p>
    </>
  );
}

export default function ProjectPage() { return <SiteShell><Suspense><Workspace /></Suspense></SiteShell>; }
