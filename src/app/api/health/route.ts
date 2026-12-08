// Readiness: reports which integrations are configured (never the secrets themselves).
import type { NextRequest } from "next/server";
import { MODELS, geminiConfigured } from "@/server/gemini";
import { json, preflight } from "@/server/guard";

export const OPTIONS = preflight;
export function GET(req: NextRequest) {
  // Public: only what the site needs to show "AI connected". No model names or which secrets exist.
  return json(req, { ok: true, gemini: geminiConfigured() });
}
