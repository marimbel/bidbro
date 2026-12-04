// Admin-only prospect discovery: finds Bay Area businesses by trade via Maps grounding for outreach.
// Only place IDs + our outreach status may be stored (Google Maps terms); names/links are shown live with attribution.
import type { NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { ProspectRequest } from "@/lib/real/schemas";
import { cityByName } from "@/lib/real/places";
import { GeminiError } from "@/server/gemini";
import { json, preflight, rateLimit } from "@/server/guard";
import { runMapsSearch } from "@/server/maps";

export const runtime = "nodejs";
export const maxDuration = 60;
export const OPTIONS = preflight;

function authorized(req: NextRequest) {
  const want = process.env.ADMIN_TOKEN, got = req.headers.get("x-admin-token");
  if (!want || !got || want.length < 16) return false;
  const a = Buffer.from(want), b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return json(req, { error: "Admin token required." }, 401);
  if (!rateLimit("prospects", 60, 3_600_000)) return json(req, { error: "Hourly prospecting limit reached." }, 429);
  const parsed = ProspectRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json(req, { error: "Choose a trade and a city." }, 400);
  const city = cityByName(parsed.data.city);
  if (!city) return json(req, { error: "Choose a Bay Area city from the list." }, 400);
  const prompt = `List up to 20 established ${parsed.data.trade} businesses in or near ${city.name}, California from Google Maps. ` +
    "One short line each: specialty and whether they appear to serve residential clients. Do not invent businesses.";
  try {
    const r = await runMapsSearch(prompt, city.lat, city.lng, 2500);
    return json(req, { places: r.places, summary: r.summary });
  } catch (e) {
    const err = e instanceof GeminiError ? e : new GeminiError("Prospect search failed.");
    return json(req, { error: err.message }, err.status);
  }
}
