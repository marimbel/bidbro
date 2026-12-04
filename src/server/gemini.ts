// Gemini API client (server only). Model IDs come from env so they can change without code edits.
// Text + grounding use generateContent; image editing uses the Interactions API as documented for the image models.
import "server-only";

const BASE = "https://generativelanguage.googleapis.com/v1beta";

export const MODELS = {
  text: () => process.env.GEMINI_MODEL_TEXT ?? "gemini-3.8-flash",
  lite: () => process.env.GEMINI_MODEL_LITE ?? "gemini-3.5-flash-lite",
  image: () => process.env.GEMINI_MODEL_IMAGE ?? "gemini-nano-banana-2.1",
};

export class GeminiError extends Error {
  constructor(message: string, public status = 502) { super(message); }
}

export const geminiConfigured = () => !!process.env.GEMINI_API_KEY;

async function post(path: string, body: unknown, timeoutMs: number): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError("Gemini is not configured on the server (GEMINI_API_KEY missing).", 503);
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  if (!res.ok) {
    // Never echo the key; surface Google's message for debugging.
    let msg = `Gemini request failed (${res.status})`;
    try { msg += `: ${JSON.parse(text)?.error?.message ?? ""}`; } catch { /* non-JSON */ }
    throw new GeminiError(msg, res.status === 429 ? 429 : 502);
  }
  return JSON.parse(text);
}

export type Part = { text: string } | { inline_data: { mime_type: string; data: string } };

export type GenerateOptions = {
  model: string;
  system?: string;
  parts: Part[];
  tools?: unknown[];
  toolConfig?: unknown;
  json?: boolean;           // ask for application/json (only when no grounding tool is used)
  maxOutputTokens?: number;
  timeoutMs?: number;
};

export async function generateContent(o: GenerateOptions) {
  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts: o.parts }],
    generationConfig: { maxOutputTokens: o.maxOutputTokens ?? 2048, ...(o.json ? { responseMimeType: "application/json" } : {}) },
  };
  if (o.system) body.systemInstruction = { parts: [{ text: o.system }] };
  if (o.tools) body.tools = o.tools;
  if (o.toolConfig) body.toolConfig = o.toolConfig;
  const raw = (await post(`/models/${encodeURIComponent(o.model)}:generateContent`, body, o.timeoutMs ?? 60_000)) as GenerateResponse;
  const cand = raw.candidates?.[0];
  const text = (cand?.content?.parts ?? []).map((p) => p.text ?? "").join("");
  if (!text && cand?.finishReason && cand.finishReason !== "STOP") throw new GeminiError(`Gemini stopped without an answer (${cand.finishReason}).`);
  return { text, grounding: cand?.groundingMetadata, usage: raw.usageMetadata, raw };
}

type GenerateResponse = {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string; groundingMetadata?: GroundingMetadata }[];
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
};
export type GroundingMetadata = {
  groundingChunks?: { web?: { uri?: string; title?: string }; maps?: { uri?: string; title?: string; placeId?: string; text?: string } }[];
  searchEntryPoint?: { renderedContent?: string };
  webSearchQueries?: string[];
  googleMapsWidgetContextToken?: string;
};

/** Image editing / generation. Returns base64 images found anywhere in the response (format-tolerant). */
export async function generateImage(o: { prompt: string; images?: { mimeType: string; data: string }[]; aspectRatio?: string; size?: "1K" | "2K" }) {
  const input: unknown[] = [{ type: "text", text: o.prompt }, ...(o.images ?? []).map((i) => ({ type: "image", mime_type: i.mimeType, data: i.data }))];
  const raw = await post("/interactions", {
    model: MODELS.image(),
    input,
    response_format: { type: "image", mime_type: "image/png", image_size: o.size ?? "1K", ...(o.aspectRatio ? { aspect_ratio: o.aspectRatio } : {}) },
  }, 120_000);
  const images = findImages(raw);
  if (!images.length) throw new GeminiError("Gemini returned no image (it may have declined the request).");
  return { images, raw };
}

/** Walks any JSON shape and collects base64 image payloads ({mime_type|mimeType, data}). */
export function findImages(node: unknown, out: { mimeType: string; data: string }[] = []) {
  if (Array.isArray(node)) node.forEach((n) => findImages(n, out));
  else if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    const mt = (o.mime_type ?? o.mimeType) as string | undefined;
    if (typeof o.data === "string" && mt?.startsWith("image/") && o.data.length > 100) out.push({ mimeType: mt, data: o.data });
    else Object.values(o).forEach((v) => findImages(v, out));
  }
  return out;
}

/** Extracts the first JSON object/array from model text (handles ```json fences and prose around it). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.search(/[[{]/);
  if (start < 0) throw new GeminiError("Gemini did not return JSON.");
  const open = candidate[start], close = open === "{" ? "}" : "]";
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < candidate.length; i++) {
    const c = candidate[i];
    if (inStr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return JSON.parse(candidate.slice(start, i + 1));
  }
  throw new GeminiError("Gemini returned incomplete JSON.");
}
