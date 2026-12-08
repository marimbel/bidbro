"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Loader2, Mic, X } from "lucide-react";
import { SiteShell } from "@/components/site/site-shell";
import { MicButton } from "@/components/site/mic-button";
import { Button, Card, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { StyleImage } from "@/components/real/style-image";
import { Bro } from "@/components/brand/bro";
import { BUDGETS, CATEGORIES, createProject, type ProjectPhoto } from "@/lib/real/projects";
import { STYLES } from "@/lib/real/styles";
import { paletteBySlug } from "@/lib/real/palettes";
import { BAY_AREA_CITIES } from "@/lib/real/places";
import { ACCEPTED_IMAGES, compressImage } from "@/lib/real/image";
import { putPhoto, deletePhoto } from "@/lib/offline/idb";
import { api } from "@/lib/real/api";
import type { IntakeResult } from "@/lib/real/schemas";
import { cn } from "@/lib/utils";

const STEPS = ["Describe", "Photos", "Style", "Location & size", "Budget", "Review"];
type Draft = { title: string; category: string; description: string; style: string; zip: string; city: string; lengthFt: string; widthFt: string; budget: string };

function missing(d: Draft, photos: number) {
  const m: string[] = [];
  if (d.description.trim().length < 20) m.push("A sentence or two about what you want to change");
  if (!photos) m.push("At least one photo of the current space (for the redesign)");
  if (!/^\d{5}$/.test(d.zip)) m.push("Your ZIP code, so prices and pros match your area");
  if (!d.lengthFt || !d.widthFt) m.push("Approximate room size (for material quantities)");
  if (!d.budget) m.push("A budget range");
  return m;
}

function Wizard() {
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>({ title: "", category: "kitchen", description: "", style: "", zip: "", city: "Hayward", lengthFt: "", widthFt: "", budget: "" });
  const [photos, setPhotos] = useState<(ProjectPhoto & { url: string })[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    const st = params.get("style"); if (st && STYLES.some((x) => x.slug === st)) set("style", st);
    const pal = paletteBySlug(params.get("palette") ?? "");
    if (pal) {
      setD((x) => ({ ...x, description: x.description || `Color palette: ${pal.name} — ${pal.colors.map((c) => `${c.name.toLowerCase()} ${c.role.toLowerCase()}`).join(", ")}.` }));
      setNotice(`Using the ${pal.name} palette — it's added to your description so the redesign and price list follow it.`);
    }
  }, [params]);

  async function smartFill(transcript: string) {
    setBusy("Understanding what you said…"); setNotice(null);
    try {
      const r = await api<IntakeResult>("intake", { json: { transcript } });
      setD((x) => ({
        ...x,
        title: r.title ?? x.title, category: r.category ?? x.category, description: r.description ?? (x.description || transcript),
        style: (r.style && STYLES.find((s) => s.name.toLowerCase() === r.style!.toLowerCase())?.slug) || x.style,
        zip: r.zip ?? x.zip, city: (r.city && BAY_AREA_CITIES.find((c) => c.name.toLowerCase() === r.city!.toLowerCase())?.name) || x.city,
        lengthFt: r.lengthFt ? String(r.lengthFt) : x.lengthFt, widthFt: r.widthFt ? String(r.widthFt) : x.widthFt, budget: r.budget ?? x.budget,
      }));
      setNotice("Filled in what we heard — check each step and fix anything we got wrong.");
    } catch (e) {
      set("description", d.description ? `${d.description} ${transcript}` : transcript);
      setNotice(e instanceof Error ? `${e.message} We saved your words in the description.` : "We saved your words in the description.");
    } finally { setBusy(null); }
  }

  async function addPhotos(files: FileList | null) {
    if (!files) return;
    setBusy("Preparing photos…");
    for (const f of Array.from(files).slice(0, 8 - photos.length)) {
      if (!ACCEPTED_IMAGES.includes(f.type) && !f.type.startsWith("image/")) continue;
      try {
        const { blob, width, height } = await compressImage(f);
        const id = crypto.randomUUID();
        await putPhoto(id, blob);
        setPhotos((p) => [...p, { id, name: f.name, width, height, url: URL.createObjectURL(blob) }]);
      } catch { setNotice(`Couldn't read ${f.name}. Try a JPEG or PNG.`); }
    }
    setBusy(null);
  }

  function create() {
    const p = createProject({ title: d.title.trim() || (CATEGORIES.find((c) => c[0] === d.category)?.[1] ?? "My") + " project", category: d.category, description: d.description.trim(),
      style: d.style || undefined, zip: d.zip || undefined, city: d.city, lengthFt: Number(d.lengthFt) || undefined, widthFt: Number(d.widthFt) || undefined,
      budget: d.budget || undefined, photos: photos.map(({ url, ...p }) => { void url; return p; }) });
    router.push(`/project?id=${p.id}${params.get("goal") ? `&goal=${params.get("goal")}` : ""}`);
  }
  const gaps = missing(d, photos.length);

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Start a renovation project</h1>
      <p className="mt-1 text-muted">Talk or type — whichever is easier. You can skip anything and add it later.</p>

      <Card className="mt-5 flex flex-col items-start gap-3 border-secondary/40 bg-lightblue/30 p-4 sm:flex-row sm:items-center">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-white"><Mic className="size-5" /></span>
        <div className="flex-1">
          <p className="font-medium">Describe your whole project out loud</p>
          <p className="text-sm text-muted">e.g. “We want to redo our 12 by 14 kitchen in Hayward, 94541, warm modern style, around 40 thousand.” We&apos;ll fill in the steps for you.</p>
        </div>
        <MicButton label="Describe your project by voice" onText={(t, final) => { if (final) smartFill(t); }} />
        <p className="text-xs text-muted">Voice is turned into text by your browser&apos;s speech service or by Google&apos;s Gemini AI, then used to fill in the form. Recordings aren&apos;t saved.</p>
      </Card>
      {busy && <p role="status" className="mt-3 flex items-center gap-2 text-sm text-muted"><Loader2 className="size-4 animate-spin" /> {busy}</p>}
      {notice && <p role="status" className="mt-3 rounded-bb bg-info-soft px-3 py-2 text-sm text-info">{notice}</p>}

      <ol className="mb-5 mt-6 flex flex-wrap gap-2" aria-label="Steps">
        {STEPS.map((s, i) => <li key={s}><button onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined}
          className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm", i === step ? "border-primary bg-primary text-white" : i < step ? "border-success text-success" : "border-line text-muted")}>
          {i < step ? <Check className="size-3.5" /> : `${i + 1}.`} {s}</button></li>)}
      </ol>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card className="p-5">
          <div className="space-y-4">
            {step === 0 && <>
              <div className="grid gap-1"><div className="flex items-center justify-between"><Label htmlFor="ti">Project name</Label><MicButton label="Say the project name" onText={(t) => set("title", t)} /></div>
                <Input id="ti" value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Modern kitchen remodel" /></div>
              <div className="grid gap-1"><Label htmlFor="ca">Type</Label><Select id="ca" value={d.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></div>
              <div className="grid gap-1"><div className="flex items-center justify-between"><Label htmlFor="de">What do you want to change?</Label><MicButton label="Describe the changes by voice" onText={(t) => set("description", t)} /></div>
                <Textarea id="de" className="min-h-32" value={d.description} onChange={(e) => set("description", e.target.value)} placeholder="Replace the cabinets and counters, open the wall to the dining room, brighter lighting…" /></div>
            </>}
            {step === 1 && <>
              <p className="text-sm text-muted">Photos of the room as it is today. Wide shots from a corner work best. They stay on this device until you generate a redesign, which sends the chosen photo to Google&apos;s Gemini AI. Avoid photos that show people, documents or your house number. <Link href="/legal/privacy" className="underline">Privacy</Link></p>
              <label className="flex h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-bb border-2 border-dashed border-line bg-bg text-sm text-muted hover:border-secondary">
                <ImagePlus className="size-6" /> Take or choose photos (up to 8)
                <input type="file" accept="image/*" multiple capture="environment" className="sr-only" onChange={(e) => addPhotos(e.target.files)} />
              </label>
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">{photos.map((p) => (
                <li key={p.id} className="relative aspect-square overflow-hidden rounded-bb border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                  <button onClick={() => { deletePhoto(p.id); setPhotos((x) => x.filter((y) => y.id !== p.id)); }} aria-label={`Remove ${p.name}`} className="absolute right-1 top-1 rounded-full bg-white/90 p-1"><X className="size-3.5" /></button>
                </li>))}</ul>
            </>}
            {step === 2 && <>
              <p className="text-sm text-muted">Pick a direction, or skip and decide later. <Link href="/inspiration" className="text-primary underline">Browse styles in detail</Link>.</p>
              <ul className="grid max-h-[460px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                <li><button onClick={() => set("style", "")} aria-pressed={!d.style} className={cn("flex h-full min-h-24 w-full items-center justify-center rounded-bb border p-3 text-sm", !d.style ? "border-primary ring-2 ring-primary/30" : "border-line")}>Not sure yet</button></li>
                {STYLES.map((st) => (
                  <li key={st.slug}><button onClick={() => set("style", st.slug)} aria-pressed={d.style === st.slug} className={cn("w-full overflow-hidden rounded-bb border text-left", d.style === st.slug ? "border-primary ring-2 ring-primary/30" : "border-line hover:border-secondary")}>
                    <div className="aspect-[4/3] bg-bg"><StyleImage style={st} /></div><p className="p-2 text-xs font-medium">{st.name}</p></button></li>))}
              </ul>
            </>}
            {step === 3 && <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1"><Label htmlFor="zip">ZIP code</Label><Input id="zip" inputMode="numeric" maxLength={5} value={d.zip} onChange={(e) => set("zip", e.target.value.replace(/\D/g, ""))} /></div>
              <div className="grid gap-1"><Label htmlFor="city">Nearest city</Label><Select id="city" value={d.city} onChange={(e) => set("city", e.target.value)}>{BAY_AREA_CITIES.map((c) => <option key={c.name}>{c.name}</option>)}</Select></div>
              <div className="grid gap-1"><Label htmlFor="len">Room length (ft)</Label><Input id="len" inputMode="decimal" value={d.lengthFt} onChange={(e) => set("lengthFt", e.target.value)} /></div>
              <div className="grid gap-1"><Label htmlFor="wid">Room width (ft)</Label><Input id="wid" inputMode="decimal" value={d.widthFt} onChange={(e) => set("widthFt", e.target.value)} /></div>
              <p className="text-xs text-muted sm:col-span-2">BidBro starts in the San Francisco Bay Area. Quantities use the size you give; a contractor confirms on site.</p>
            </div>}
            {step === 4 && <fieldset><legend className="mb-2 text-sm font-medium">Budget range</legend><div className="grid gap-2 sm:grid-cols-3">{BUDGETS.map(([v, l]) => (
              <button key={v} onClick={() => set("budget", v)} aria-pressed={d.budget === v} className={cn("rounded-bb border px-3 py-3 text-sm", d.budget === v ? "border-primary bg-lightblue/50 font-medium" : "border-line")}>{l}</button>))}</div></fieldset>}
            {step === 5 && <dl className="grid grid-cols-[140px_1fr] gap-y-2 text-sm">
              <dt className="text-muted">Project</dt><dd>{d.title || "—"} · {CATEGORIES.find((c) => c[0] === d.category)?.[1]}</dd>
              <dt className="text-muted">Description</dt><dd>{d.description || "—"}</dd>
              <dt className="text-muted">Photos</dt><dd>{photos.length}</dd>
              <dt className="text-muted">Style</dt><dd>{STYLES.find((s) => s.slug === d.style)?.name ?? "Not sure yet"}</dd>
              <dt className="text-muted">Location</dt><dd>{d.city}{d.zip ? `, ${d.zip}` : ""}</dd>
              <dt className="text-muted">Size</dt><dd>{d.lengthFt && d.widthFt ? `${d.lengthFt} × ${d.widthFt} ft` : "—"}</dd>
              <dt className="text-muted">Budget</dt><dd>{BUDGETS.find((b) => b[0] === d.budget)?.[1] ?? "—"}</dd>
            </dl>}
            <div className="flex justify-between border-t border-line pt-4">
              <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}><ArrowLeft /> Back</Button>
              {step < STEPS.length - 1 ? <Button onClick={() => setStep((s) => s + 1)}>Next <ArrowRight /></Button> : <Button onClick={create}>Create project</Button>}
            </div>
          </div>
        </Card>
        <Card className="self-start p-4">
          <div className="flex items-center gap-2"><Bro variant="head" mood={gaps.length ? "wink" : "happy"} className="h-10 w-auto" title="" aria-hidden /><p className="text-sm font-semibold">Ask Bro</p></div>
          {gaps.length ? <><p className="mt-2 text-sm">For an accurate redesign and price list, I still need:</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">{gaps.map((g) => <li key={g}>{g}</li>)}</ul></>
            : <p className="mt-2 text-sm">That&apos;s everything. Create the project to see your redesign and price list.</p>}
        </Card>
      </div>
    </>
  );
}

export default function Start() {
  return <SiteShell><Suspense><Wizard /></Suspense></SiteShell>;
}
