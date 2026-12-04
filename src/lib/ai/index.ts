// Provider-agnostic AI service layer. Server-only.
// Flow: entitlement + rate limit → usage event → credit reservation → provider call → Zod validation → settle.
import "server-only";
import { z } from "zod";
import { FEATURES, type FeatureKey } from "./features";
import { getProvider, resolveModel } from "./providers";
import { checkRateLimit } from "./rate-limit";
import { meter, type Actor } from "./metering";

export class AIError extends Error {
  constructor(message: string, public code: "rate_limited" | "insufficient_credits" | "not_entitled" | "invalid_output" | "provider_error") { super(message); }
}

export async function runFeature<K extends FeatureKey>(feature: K, input: z.input<(typeof FEATURES)[K]["input"]>, actor: Actor):
  Promise<{ output: z.infer<(typeof FEATURES)[K]["output"]>; creditsCharged: number; model: string; provider: string; requestId: string }> {
  const def = FEATURES[feature];
  const parsedInput = (def.input as z.ZodType).parse(input);
  if (!checkRateLimit(`user:${actor.userId ?? actor.demoSessionId}`, 10, 60_000)) throw new AIError("Too many Ask Bro requests — try again in a minute.", "rate_limited");

  const { provider: providerKey, model } = resolveModel(def.tier);
  const provider = getProvider(providerKey);
  const requestId = crypto.randomUUID();
  const reservation = await meter.reserve({ actor, feature, provider: providerKey, model, requestId, credits: def.maxCredits });

  try {
    // Untrusted user content is passed as data, never concatenated into the system instructions.
    const result = await provider.generateJSON({
      model, system: def.system, data: parsedInput, schema: def.output, maxOutputTokens: def.maxOutputTokens,
    });
    const output = (def.output as z.ZodType).safeParse(result.output);
    if (!output.success) throw new AIError("Ask Bro returned an unexpected format.", "invalid_output");
    const credits = meter.creditsFor({ provider: providerKey, model, usage: result.usage, cap: def.maxCredits });
    await meter.settle(reservation, { status: "succeeded", credits, usage: result.usage });
    return { output: output.data as z.infer<(typeof FEATURES)[K]["output"]>, creditsCharged: credits, model, provider: providerKey, requestId };
  } catch (e) {
    await meter.settle(reservation, { status: "failed", credits: 0, usage: { inputTokens: 0, outputTokens: 0 }, error: String(e) });
    if (e instanceof AIError) throw e;
    throw new AIError("Ask Bro is unavailable right now.", "provider_error");
  }
}
