"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Send, Sparkles, X } from "lucide-react";
import { Bro } from "@/components/brand/bro";
import { Button } from "@/components/ui/primitives";

type Msg = { role: "user" | "bro"; text: string; actions?: { label: string; href: string }[]; missing?: string[]; meta?: string };

const PROMPTS = {
  homeowner: ["What does change order #1 cover?", "Where can I save money?", "When will the kitchen be done?"],
  contractor: ["Summarize change order #1", "How is job profitability calculated?", "What's on the schedule?"],
  crew: ["How do I fix a missed clock-out?", "What's my next task?"],
};

export function AskBro({ context }: { context: "homeowner" | "contractor" | "crew" }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  async function ask(text: string) {
    if (!text.trim() || busy) return;
    setMsgs((m) => [...m, { role: "user", text }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ask-bro", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: text, context }) });
      const body = await res.json();
      if (!res.ok) setMsgs((m) => [...m, { role: "bro", text: body.error ?? "Something went wrong." }]);
      else setMsgs((m) => [...m, { role: "bro", text: body.output.reply, actions: body.output.suggestedActions, missing: body.output.missingInfo,
        meta: `${body.creditsCharged} Bro Credit${body.creditsCharged === 1 ? "" : "s"} · ${body.provider === "mock" ? "demo model" : body.model}` }]);
    } catch {
      setMsgs((m) => [...m, { role: "bro", text: "I couldn't reach the server." }]);
    } finally {
      setBusy(false);
      setTimeout(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight }), 50);
    }
  }

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button variant="subtle" size="sm" aria-label="Ask Bro, the AI assistant">
          <Sparkles /> Ask Bro
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/20" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-line bg-surface shadow-xl">
          <div className="flex items-center gap-3 border-b border-line px-4 py-3">
            <Bro variant="head" mood={busy ? "thinking" : "happy"} animated={busy} className="h-10 w-auto" title="Ask Bro" />
            <div className="min-w-0">
              <Dialog.Title className="text-sm font-semibold">Ask Bro</Dialog.Title>
              <Dialog.Description className="text-xs text-muted">Suggestions only — people approve prices, contracts and timesheets.</Dialog.Description>
            </div>
            <Dialog.Close className="ml-auto rounded p-1 hover:bg-bg" aria-label="Close Ask Bro"><X className="size-4" /></Dialog.Close>
          </div>
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {msgs.length === 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted">Try one of these:</p>
                {PROMPTS[context].map((p) => (
                  <button key={p} onClick={() => ask(p)} className="block w-full rounded-bb border border-line px-3 py-2 text-left text-sm hover:bg-bg">{p}</button>
                ))}
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "ml-8 rounded-bb bg-primary px-3 py-2 text-sm text-white" : "mr-4 rounded-bb border border-line bg-bg px-3 py-2 text-sm"}>
                <p className="whitespace-pre-wrap">{m.text}</p>
                {!!m.missing?.length && <p className="mt-2 text-xs text-muted">To refine this, I still need: {m.missing.join(", ")}.</p>}
                {!!m.actions?.length && <div className="mt-2 flex flex-wrap gap-1.5">{m.actions.map((a) => (
                  <Dialog.Close key={a.href} asChild><Link href={a.href} className="rounded-full bg-lightblue px-2.5 py-1 text-xs font-medium text-primary hover:bg-lightblue/70">{a.label} →</Link></Dialog.Close>))}</div>}
                {m.meta && <p className="mt-1.5 text-[11px] text-muted">{m.meta}</p>}
              </div>
            ))}
            {busy && <p className="text-xs text-muted">Bro is thinking…</p>}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="flex gap-2 border-t border-line p-3">
            <label htmlFor="ask-bro-input" className="sr-only">Message Ask Bro</label>
            <input id="ask-bro-input" value={input} onChange={(e) => setInput(e.target.value)} maxLength={2000} placeholder="Ask about this project…"
              className="h-9 flex-1 rounded-bb border border-line px-3 text-sm" />
            <Button type="submit" size="icon" disabled={busy || !input.trim()} aria-label="Send"><Send /></Button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
