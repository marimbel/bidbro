// Photo → redesigned photo with Gemini image editing. Keeps the room's geometry; changes finishes and furnishings.
import type { NextRequest } from "next/server";
import { VisualizeRequest } from "@/lib/real/schemas";
import { GeminiError, MODELS, generateImage } from "@/server/gemini";
import { envInt, gate, json, preflight } from "@/server/guard";
import { buildVisualizePrompt } from "@/lib/real/prompts";

export const runtime = "nodejs";
export const maxDuration = 120;
export const OPTIONS = preflight;

export async function POST(req: NextRequest) {
  const blocked = gate(req, "visualize", envInt("VISUALIZE_PER_HOUR", 6), envInt("DAILY_IMAGE_CAP", 100), 8 * 1024 * 1024);
  if (blocked) return blocked;
  const parsed = VisualizeRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json(req, { error: "Upload a JPEG, PNG or WebP photo under 5 MB." }, 400);
  const prompt = buildVisualizePrompt(parsed.data);
  try {
    const { images } = await generateImage({ prompt, images: [parsed.data.image], size: "1K" });
    return json(req, { image: images[0], prompt, model: MODELS.image(), watermark: "SynthID" });
  } catch (e) {
    const err = e instanceof GeminiError ? e : new GeminiError("Image generation failed.");
    return json(req, { error: err.message }, err.status);
  }
}
