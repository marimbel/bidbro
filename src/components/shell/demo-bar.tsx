"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, ListChecks, RotateCcw, X } from "lucide-react";
import { useDemo } from "@/lib/demo/store";
import { WORKFLOW_STEPS } from "@/lib/demo/state";
import { cn } from "@/lib/utils";

const PERSONAS = [
  { key: "homeowner", label: "Homeowner", href: "/demo/enter?as=homeowner" },
  { key: "contractor", label: "Contractor", href: "/demo/enter?as=contractor" },
  { key: "crew", label: "Crew", href: "/demo/enter?as=crew" },
] as const;

export function DemoBar({ compact = false }: { compact?: boolean }) {
  const { state, dispatch } = useDemo();
  const pathname = usePathname();
  const current = pathname.startsWith("/home") ? "homeowner" : pathname.startsWith("/crew") ? "crew" : "contractor";
  const done = WORKFLOW_STEPS.filter((s) => state.workflow[s.key]).length;
  return (
    <div className="z-30 flex flex-wrap items-center gap-x-3 gap-y-1 bg-ink px-3 py-1.5 text-xs text-white/85">
      <span className="font-semibold text-gold">Demo</span>
      {!compact && <span className="hidden sm:inline">Fictional company, people and prices · simulated integrations</span>}
      <div role="group" aria-label="Switch demo role" className="ml-auto flex items-center rounded-bb bg-white/10 p-0.5">
        {PERSONAS.map((p) => (
          <Link key={p.key} href={p.href} aria-current={current === p.key ? "true" : undefined}
            className={cn("rounded-[5px] px-2 py-0.5 hover:text-white", current === p.key ? "bg-white text-ink hover:text-ink" : "")}>{p.label}</Link>
        ))}
      </div>
      <Dialog.Root>
        <Dialog.Trigger className="inline-flex items-center gap-1 rounded-bb px-2 py-0.5 hover:bg-white/10"><ListChecks className="size-3.5" /> {done}/{WORKFLOW_STEPS.length}</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40" />
          <Dialog.Content className="fixed left-1/2 top-16 z-50 w-[min(92vw,460px)] -translate-x-1/2 rounded-bb bg-surface p-5 text-ink shadow-xl">
            <Dialog.Title className="text-base font-semibold">Connected demo workflow</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-muted">Steps 1–7 are pre-completed in the sample project. Switch roles to complete the rest.</Dialog.Description>
            <Dialog.Close className="absolute right-3 top-3 rounded p-1 hover:bg-bg" aria-label="Close"><X className="size-4" /></Dialog.Close>
            <ol className="mt-4 space-y-1.5 text-sm">
              {WORKFLOW_STEPS.map((s, i) => (
                <li key={s.key} className="flex items-center gap-2">
                  <span className={cn("inline-flex size-5 items-center justify-center rounded-full text-[10px] font-semibold", state.workflow[s.key] ? "bg-success text-white" : "bg-bg text-muted border border-line")}>
                    {state.workflow[s.key] ? <Check className="size-3" /> : i + 1}
                  </span>
                  <span className={state.workflow[s.key] ? "text-muted line-through" : ""}>{s.label}</span>
                  <span className="ml-auto text-[11px] text-muted">{s.persona}</span>
                </li>
              ))}
            </ol>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <button onClick={() => { if (confirm("Reset this demo session to the starting data?")) dispatch({ type: "reset" }); }}
        className="inline-flex items-center gap-1 rounded-bb px-2 py-0.5 hover:bg-white/10"><RotateCcw className="size-3.5" /> Reset</button>
    </div>
  );
}
