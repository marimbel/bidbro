"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Mic, MicOff } from "lucide-react";
import { Button, Card, Input, Label, Textarea } from "@/components/ui/primitives";
import { useDemo } from "@/lib/demo/store";
import * as D from "@/lib/demo/dataset";
import { cn } from "@/lib/utils";

const CATEGORIES = [["safety", "Safety"], ["quality", "Quality"], ["material", "Material"], ["site_condition", "Site condition"], ["damage", "Damage"], ["schedule", "Delay"], ["other", "Other"]] as const;
const SEVERITIES = [["low", "Low"], ["medium", "Medium"], ["high", "High"], ["critical", "Critical"]] as const;

type SpeechRec = { start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; continuous: boolean; interimResults: boolean; lang: string };

/** Dictation via the browser's Web Speech API when available; typing always works as a fallback. */
function useDictation(onText: (t: string) => void) {
  const rec = useRef<SpeechRec | null>(null);
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    const W = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Ctor) return;
    setSupported(true);
    const r = new Ctor();
    r.continuous = true; r.interimResults = false; r.lang = "en-US";
    r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0].transcript).join(" "));
    r.onend = () => setListening(false);
    rec.current = r;
  }, [onText]);
  return { supported, listening, toggle: () => { if (!rec.current) return; if (listening) rec.current.stop(); else { rec.current.start(); setListening(true); } } };
}

export default function CrewReport() {
  const { state, dispatch } = useDemo();
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState<string>("site_condition");
  const [severity, setSeverity] = useState<string>("medium");
  const [where, setWhere] = useState("");
  const [done, setDone] = useState<number | null>(null);
  const [voice, setVoice] = useState(false);
  useEffect(() => { setVoice(new URLSearchParams(window.location.search).get("mode") === "voice"); }, []);
  const dict = useDictation((t) => setDesc(t));

  if (done != null) return (
    <Card className="p-5 text-center">
      <p className="text-lg font-semibold">Issue BB-{done} reported</p>
      <p className="mt-1 text-sm text-muted">Your foreman and project manager were notified. It stays internal until they decide to share it.</p>
      <div className="mt-4 grid gap-2"><Button size="lg" onClick={() => { setDone(null); setTitle(""); setDesc(""); }}>Report another</Button><Button asChild size="lg" variant="secondary"><Link href="/crew">Back to Today</Link></Button></div>
    </Card>
  );

  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      if (title.trim().length < 3) return;
      const before = state.issues.filter((i) => i.projectId === D.IDS.project).length;
      dispatch({ type: "report_issue", projectId: D.IDS.project, reporterId: state.crewUserId, issue: { title: title.trim(), description: desc.trim(), category, severity: severity as "low", location: where.trim() || "Not specified" } });
      setDone(Math.max(...state.issues.filter((i) => i.projectId === D.IDS.project).map((i) => i.number), before) + 1);
    }}>
      <h1 className="text-lg font-semibold">{voice ? "Voice report" : "Report an issue"}</h1>
      <div className="grid gap-1"><Label htmlFor="t">What&apos;s wrong?</Label><Input id="t" className="h-12 text-base" required minLength={3} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short title" /></div>
      <fieldset><legend className="mb-1.5 text-sm font-medium">Type</legend>
        <div className="flex flex-wrap gap-2">{CATEGORIES.map(([v, l]) => (
          <button type="button" key={v} aria-pressed={category === v} onClick={() => setCategory(v)} className={cn("min-h-11 rounded-full border px-4 text-sm", category === v ? "border-primary bg-primary text-white" : "border-line bg-surface")}>{l}</button>))}</div></fieldset>
      <fieldset><legend className="mb-1.5 text-sm font-medium">How serious?</legend>
        <div className="grid grid-cols-4 gap-2">{SEVERITIES.map(([v, l]) => (
          <button type="button" key={v} aria-pressed={severity === v} onClick={() => setSeverity(v)} className={cn("min-h-12 rounded-bb border text-sm font-medium", severity === v ? (v === "high" || v === "critical" ? "border-danger bg-danger text-white" : "border-primary bg-primary text-white") : "border-line bg-surface")}>{l}</button>))}</div></fieldset>
      <div className="grid gap-1"><Label htmlFor="loc">Where on site?</Label><Input id="loc" className="h-12" value={where} onChange={(e) => setWhere(e.target.value)} placeholder="e.g. Island, north wall" /></div>
      <div className="grid gap-1">
        <div className="flex items-center justify-between"><Label htmlFor="d">Details</Label>
          {dict.supported ? <Button type="button" size="sm" variant={dict.listening ? "danger" : "subtle"} onClick={dict.toggle}>{dict.listening ? <><MicOff /> Stop</> : <><Mic /> Dictate</>}</Button>
            : <span className="text-xs text-muted">Dictation not supported in this browser — use your keyboard&apos;s mic</span>}</div>
        <Textarea id="d" className="min-h-28 text-base" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Describe what you see. Photos can be added from Today." />
        {dict.listening && <p role="status" className="text-xs text-danger">Listening…</p>}
      </div>
      <Button size="xl" type="submit" className="w-full">Submit report</Button>
      <p className="text-[11px] text-muted">If anyone is hurt or in danger, call 911 first and notify your supervisor directly.</p>
    </form>
  );
}
