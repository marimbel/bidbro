"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, ImagePlus } from "lucide-react";
import { Badge, Button, Card, CardBody, Input, Label, PageHeader, Select, Textarea } from "@/components/ui/primitives";
import { Bro } from "@/components/brand/bro";
import { cn } from "@/lib/utils";

const STEPS = ["Describe", "Existing photos", "Inspiration", "Location & size", "Budget", "Review"];

type Draft = { title: string; category: string; description: string; photos: string[]; inspiration: string[]; zip: string; length: string; width: string; budget: string };

/** Ask Bro-style prompts for missing information — deterministic checks, no AI needed for this part. */
function missing(d: Draft) {
  const m: string[] = [];
  if (!d.description || d.description.length < 20) m.push("A sentence or two about what you want to change");
  if (!d.photos.length) m.push("At least one photo of the current space");
  if (!/^\d{5}$/.test(d.zip)) m.push("Your 5-digit ZIP code, so prices match your area");
  if (!d.length || !d.width) m.push("Approximate room dimensions");
  if (!d.budget) m.push("A budget range (helps us suggest realistic options)");
  return m;
}

export default function NewProject() {
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>({ title: "", category: "bathroom", description: "", photos: [], inspiration: [], zip: "", length: "", width: "", budget: "" });
  const [created, setCreated] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const gaps = missing(d);
  const filePicker = (key: "photos" | "inspiration") => (
    <label className="flex h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-bb border-2 border-dashed border-line bg-bg text-sm text-muted hover:border-secondary">
      <ImagePlus className="size-6" /> Tap to add photos
      <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => set(key, [...d[key], ...Array.from(e.target.files ?? []).map((f) => f.name)])} />
    </label>
  );

  if (created) return (
    <Card className="mx-auto max-w-lg p-6 text-center">
      <Bro mood="happy" className="mx-auto h-40 w-auto" title="Bro celebrating" />
      <h1 className="mt-3 text-lg font-semibold">“{d.title || "New project"}” is ready for designs</h1>
      <p className="mt-1 text-sm text-muted">In the full product, BidBro now analyzes your photos and generates design alternatives. In this demo, explore the sample kitchen&apos;s Design Studio.</p>
      <Button asChild className="mt-4"><Link href="/home/design">Open Design Studio</Link></Button>
    </Card>
  );

  return (
    <>
      <PageHeader title="Start a renovation project" description="Six quick steps. You can skip anything and fill it in later — Ask Bro will remind you." />
      <ol className="mb-5 flex flex-wrap gap-2" aria-label="Progress">
        {STEPS.map((s, i) => <li key={s}><button onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined} className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs", i === step ? "border-primary bg-primary text-white" : i < step ? "border-success text-success" : "border-line text-muted")}>{i < step ? <Check className="size-3" /> : i + 1}. {s}</button></li>)}
      </ol>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2"><CardBody className="space-y-4">
          {step === 0 && <>
            <div className="grid gap-1"><Label htmlFor="ti">Project name</Label><Input id="ti" value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Hall bathroom refresh" /></div>
            <div className="grid gap-1"><Label htmlFor="ca">Type</Label><Select id="ca" value={d.category} onChange={(e) => set("category", e.target.value)}>{["kitchen", "bathroom", "flooring", "basement", "exterior", "addition", "other"].map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}</Select></div>
            <div className="grid gap-1"><Label htmlFor="de">What do you want to change?</Label><Textarea id="de" value={d.description} onChange={(e) => set("description", e.target.value)} placeholder="Replace the tub with a walk-in shower, new vanity, brighter lighting…" /></div>
          </>}
          {step === 1 && <><p className="text-sm text-muted">Photos of the space as it is today. Wide shots from each corner work best.</p>{filePicker("photos")}<ul className="text-xs text-muted">{d.photos.map((p) => <li key={p}>{p}</li>)}</ul></>}
          {step === 2 && <><p className="text-sm text-muted">Optional: rooms you love from anywhere. We use them for style, not to copy.</p>{filePicker("inspiration")}<ul className="text-xs text-muted">{d.inspiration.map((p) => <li key={p}>{p}</li>)}</ul></>}
          {step === 3 && <div className="grid gap-3 sm:grid-cols-3">
            <div className="grid gap-1"><Label htmlFor="zip">ZIP code</Label><Input id="zip" inputMode="numeric" maxLength={5} value={d.zip} onChange={(e) => set("zip", e.target.value.replace(/\D/g, ""))} /></div>
            <div className="grid gap-1"><Label htmlFor="len">Length (ft)</Label><Input id="len" inputMode="decimal" value={d.length} onChange={(e) => set("length", e.target.value)} /></div>
            <div className="grid gap-1"><Label htmlFor="wid">Width (ft)</Label><Input id="wid" inputMode="decimal" value={d.width} onChange={(e) => set("width", e.target.value)} /></div>
            <p className="text-xs text-muted sm:col-span-3">Estimates only use measurements you confirm. A contractor verifies them on site.</p>
          </div>}
          {step === 4 && <div className="grid gap-1"><Label htmlFor="bu">Budget range</Label><Select id="bu" value={d.budget} onChange={(e) => set("budget", e.target.value)}><option value="">Choose…</option><option>Under $15k</option><option>$15k–$30k</option><option>$30k–$60k</option><option>$60k–$100k</option><option>$100k+</option></Select></div>}
          {step === 5 && <dl className="grid grid-cols-[140px_1fr] gap-y-2 text-sm">
            <dt className="text-muted">Project</dt><dd>{d.title || "—"} <Badge>{d.category}</Badge></dd><dt className="text-muted">Description</dt><dd>{d.description || "—"}</dd>
            <dt className="text-muted">Photos</dt><dd>{d.photos.length} existing · {d.inspiration.length} inspiration</dd><dt className="text-muted">Location</dt><dd>{d.zip || "—"}</dd>
            <dt className="text-muted">Size</dt><dd>{d.length && d.width ? `${d.length} × ${d.width} ft` : "—"}</dd><dt className="text-muted">Budget</dt><dd>{d.budget || "—"}</dd></dl>}
          <div className="flex justify-between border-t border-line pt-4">
            <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}><ArrowLeft /> Back</Button>
            {step < STEPS.length - 1 ? <Button onClick={() => setStep((s) => s + 1)}>Next <ArrowRight /></Button> : <Button onClick={() => setCreated(true)}>Create project</Button>}
          </div>
        </CardBody></Card>
        <Card className="self-start"><CardBody>
          <div className="flex items-center gap-2"><Bro variant="head" mood={gaps.length ? "wink" : "happy"} className="h-10 w-auto" title="" aria-hidden /><p className="text-sm font-semibold">Ask Bro</p></div>
          {gaps.length ? <><p className="mt-2 text-sm">To give you a reliable estimate, I still need:</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">{gaps.map((g) => <li key={g}>{g}</li>)}</ul></>
            : <p className="mt-2 text-sm">That&apos;s everything I need. Create the project and I&apos;ll start on design ideas.</p>}
        </CardBody></Card>
      </div>
    </>
  );
}
