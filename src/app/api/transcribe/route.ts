// Speech → text fallback for browsers without the Web Speech API. Audio is processed once and not stored.
import type { NextRequest } from "next/server";
import { GeminiError, MODELS, generateContent } from "@/server/gemini";
import { envInt, gate, json, preflight } from "@/server/guard";

export const runtime = "nodejs";
export const maxDuration = 60;
export const OPTIONS = preflight;
const TYPES = ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/x-m4a", "audio/aac"];

export async function POST(req: NextRequest) {
  const blocked = gate(req, "transcribe", envInt("TRANSCRIBE_PER_HOUR", 40), envInt("DAILY_TRANSCRIBE_CAP", 2000), 11 * 1024 * 1024);
  if (blocked) return blocked;
  const form = await req.formData().catch(() => null);
  const file = form?.get("audio");
  if (!(file instanceof Blob)) return json(req, { error: "No audio received." }, 400);
  const type = file.type.split(";")[0];
  if (!TYPES.includes(type)) return json(req, { error: "Unsupported audio format." }, 415);
  if (file.size > 10 * 1024 * 1024) return json(req, { error: "Recording is too long (max ~2 minutes)." }, 413);
  try {
    const data = Buffer.from(await file.arrayBuffer()).toString("base64");
    const out = await generateContent({ model: MODELS.lite(), parts: [
      { text: "Transcribe this speech verbatim in its original language. Return only the transcript text, no commentary." },
      { inline_data: { mime_type: type, data } }], maxOutputTokens: 1500, timeoutMs: 55_000 });
    return json(req, { text: out.text.trim() });
  } catch (e) {
    const err = e instanceof GeminiError ? e : new GeminiError("Transcription failed.");
    return json(req, { error: err.message }, err.status);
  }
}
