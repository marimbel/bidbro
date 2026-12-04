// Usage metering. With Supabase configured, uses ai_usage_events + reserve_credits/settle_credits (service role).
// Without it (public demo), enforces a per-demo-session quota in memory and logs to the server console.
import "server-only";
import { createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { Usage } from "./providers";

export type Actor = { userId?: string; organizationId?: string; projectId?: string; demoSessionId?: string; creditAccountId?: string };
type Reservation = { requestId: string; usageEventId?: string; actor: Actor; credits: number };

// Placeholder pricing used only when the database table is unavailable. Source of truth: ai_model_pricing.
const FALLBACK_USD_PER_MTOK: Record<string, [number, number]> = { mock: [0, 0] };
const CREDITS_PER_USD = 100;

const demoUsage = new Map<string, number>();
export const DEMO_SESSION_CREDIT_QUOTA = Number(process.env.DEMO_SESSION_CREDIT_QUOTA ?? 25);

export const meter = {
  creditsFor({ model, usage, cap }: { provider: string; model: string; usage: Usage; cap: number }) {
    const [inp, out] = FALLBACK_USD_PER_MTOK[model] ?? [0.25, 1.5];
    const usd = (usage.inputTokens * inp + (usage.outputTokens + (usage.reasoningTokens ?? 0)) * out) / 1_000_000;
    return Math.min(cap, Math.max(1, Math.ceil(usd * CREDITS_PER_USD))); // minimum 1 credit per request
  },

  async reserve(args: { actor: Actor; feature: string; provider: string; model: string; requestId: string; credits: number }): Promise<Reservation> {
    if (!isSupabaseConfigured() || args.actor.demoSessionId) {
      const key = args.actor.demoSessionId ?? "anonymous";
      const used = demoUsage.get(key) ?? 0;
      if (used + args.credits > DEMO_SESSION_CREDIT_QUOTA) {
        const { AIError } = await import("./index");
        throw new AIError("This demo session has used its Ask Bro allowance. Reset the demo to continue.", "insufficient_credits");
      }
      demoUsage.set(key, used + args.credits);
      return { requestId: args.requestId, actor: args.actor, credits: args.credits };
    }
    const db = createServiceClient();
    const { data: ev, error } = await db.from("ai_usage_events").insert({
      request_id: args.requestId, user_id: args.actor.userId, organization_id: args.actor.organizationId, project_id: args.actor.projectId,
      feature: args.feature, provider: args.provider, model: args.model,
    }).select("id").single();
    if (error) throw error;
    const { error: rErr } = await db.rpc("reserve_credits", { p_account: args.actor.creditAccountId, p_amount: args.credits, p_usage_event: ev.id, p_idempotency_key: `reserve:${args.requestId}` });
    if (rErr) {
      await db.from("ai_usage_events").update({ status: "cancelled", error: rErr.message }).eq("id", ev.id);
      const { AIError } = await import("./index");
      throw new AIError(rErr.message.includes("insufficient") ? "Not enough Bro Credits." : "AI spending limit reached.", "insufficient_credits");
    }
    return { requestId: args.requestId, usageEventId: ev.id, actor: args.actor, credits: args.credits };
  },

  async settle(r: Reservation, result: { status: "succeeded" | "failed"; credits: number; usage: Usage; error?: string }) {
    if (!r.usageEventId) {
      const key = r.actor.demoSessionId ?? "anonymous";
      demoUsage.set(key, Math.max(0, (demoUsage.get(key) ?? 0) - (r.credits - result.credits))); // refund unused
      return;
    }
    const db = createServiceClient();
    await db.from("ai_usage_events").update({
      input_tokens: result.usage.inputTokens, output_tokens: result.usage.outputTokens, reasoning_tokens: result.usage.reasoningTokens ?? null,
      image_count: result.usage.images ?? 0, reported_usage: result.usage, error: result.error ?? null,
    }).eq("id", r.usageEventId);
    await db.rpc("settle_credits", { p_usage_event: r.usageEventId, p_consumed: result.credits, p_status: result.status, p_idempotency_key: `settle:${r.requestId}` });
  },
};
