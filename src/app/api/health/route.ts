// Readiness: reports which integrations are configured (never the secrets themselves).
import type { NextRequest } from "next/server";
import { MODELS, geminiConfigured } from "@/server/gemini";
import { json, preflight } from "@/server/guard";

export const OPTIONS = preflight;
export function GET(req: NextRequest) {
  return json(req, { ok: true, gemini: geminiConfigured(), models: { text: MODELS.text(), lite: MODELS.lite(), image: MODELS.image() },
    supabase: !!process.env.NEXT_PUBLIC_SUPABASE_URL, admin: !!process.env.ADMIN_TOKEN, time: new Date().toISOString() });
}
