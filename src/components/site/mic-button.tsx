"use client";
// Voice input for any text field. Uses the browser's speech recognition when available (Chrome, Edge, Safari);
// otherwise records audio and sends it to the BidBro server for Gemini transcription.
import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/real/api";

type Rec = { start(): void; stop(): void; abort(): void; continuous: boolean; interimResults: boolean; lang: string;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };

export function MicButton({ onText, label = "Speak instead of typing", className }: { onText: (text: string, final: boolean) => void; label?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "listening" | "recording" | "transcribing">("idle");
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Rec | null>(null);
  const media = useRef<MediaRecorder | null>(null);
  const finalText = useRef("");

  useEffect(() => () => { rec.current?.abort(); media.current?.stream.getTracks().forEach((t) => t.stop()); }, []);

  async function start() {
    setError(null);
    const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (Ctor) {
      const r = new Ctor();
      r.continuous = true; r.interimResults = true; r.lang = navigator.language || "en-US";
      finalText.current = "";
      r.onresult = (e) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) finalText.current += t + " "; else interim += t;
        }
        onText((finalText.current + interim).trim(), false);
      };
      r.onerror = (e) => { if (e.error !== "aborted" && e.error !== "no-speech") setError(e.error === "not-allowed" ? "Microphone access was blocked." : "Voice input stopped."); };
      r.onend = () => { setState("idle"); if (finalText.current.trim()) onText(finalText.current.trim(), true); };
      rec.current = r; r.start(); setState("listening");
      return;
    }
    // Fallback: record and transcribe on the server.
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/webm", "audio/mp4", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
      const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setState("transcribing");
        try {
          const form = new FormData();
          form.append("audio", new Blob(chunks, { type: (mr.mimeType || type).split(";")[0] }), "speech");
          const { text } = await api<{ text: string }>("transcribe", { form });
          if (text) onText(text, true);
        } catch (e) { setError(e instanceof Error ? e.message : "Transcription failed."); }
        setState("idle");
      };
      media.current = mr; mr.start(); setState("recording");
      setTimeout(() => { if (mr.state === "recording") mr.stop(); }, 120_000);
    } catch { setError("Microphone access was blocked."); }
  }

  function stop() { rec.current?.stop(); if (media.current?.state === "recording") media.current.stop(); }

  const active = state === "listening" || state === "recording";
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <button type="button" onClick={active ? stop : start} disabled={state === "transcribing"} aria-pressed={active}
        aria-label={active ? "Stop voice input" : label} title={active ? "Stop" : label}
        className={cn("inline-flex size-9 items-center justify-center rounded-full border transition-colors disabled:opacity-60",
          active ? "border-danger bg-danger text-white" : "border-line bg-surface text-primary hover:bg-lightblue")}>
        {state === "transcribing" ? <Loader2 className="size-4 animate-spin" /> : active ? <Square className="size-3.5 fill-current" /> : <Mic className="size-4" />}
      </button>
      {active && <span role="status" className="text-xs text-danger">Listening… tap to stop</span>}
      {state === "transcribing" && <span role="status" className="text-xs text-muted">Transcribing…</span>}
      {error && <span role="alert" className="text-xs text-danger">{error}</span>}
    </span>
  );
}
