"use client";
// Browser entry point for Ask Bro. On Vercel it calls the metered server gateway; on static hosting
// (GitHub Pages) it runs the deterministic demo model in the browser with the same quota and rate limit.
import { IS_STATIC } from "@/lib/asset";
import { AskBroReply, FEATURES } from "./features";
import { mockGenerate } from "./mock";
import { getDemoSession } from "@/lib/demo/session";

export type AskBroResult = { output: { reply: string; suggestedActions: { label: string; href: string }[]; missingInfo: string[] }; creditsCharged: number; provider: string; model: string };
const QUOTA = 25, PER_MINUTE = 10;

function localAsk(message: string, context: string): AskBroResult {
  const key = `bidbro-askbro-${getDemoSession() ?? "anon"}`;
  const now = Date.now();
  const s = JSON.parse(localStorage.getItem(key) ?? '{"used":0,"calls":[]}') as { used: number; calls: number[] };
  s.calls = s.calls.filter((t) => now - t < 60_000);
  if (s.calls.length >= PER_MINUTE) throw new Error("Too many Ask Bro requests — try again in a minute.");
  if (s.used + FEATURES.ask_bro.maxCredits > QUOTA) throw new Error("This demo session has used its Ask Bro allowance. Reset the demo to continue.");
  const input = FEATURES.ask_bro.input.parse({ message, context });
  const output = AskBroReply.parse(mockGenerate(FEATURES.ask_bro.system, input));
  s.used += 1; s.calls.push(now);
  localStorage.setItem(key, JSON.stringify(s));
  return { output, creditsCharged: 1, provider: "mock", model: "mock" };
}

export async function askBro(message: string, context: "homeowner" | "contractor" | "crew"): Promise<AskBroResult> {
  if (IS_STATIC) return localAsk(message, context);
  const res = await fetch("/api/ask-bro", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message, context }) });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
  return body;
}
