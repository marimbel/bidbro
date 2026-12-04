/**
 * Generates one photorealistic example image per design style with Gemini (≈ $0.03–0.07 each) and writes
 * public/styles/<slug>.png plus src/lib/real/style-images.json. Images carry Google's SynthID watermark.
 *   GEMINI_API_KEY=... npx tsx scripts/generate-style-images.ts [--force] [slug ...]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { STYLES } from "../src/lib/real/styles";

const key = process.env.GEMINI_API_KEY;
if (!key) { console.error("GEMINI_API_KEY is required"); process.exit(1); }
const model = process.env.GEMINI_MODEL_IMAGE ?? "gemini-nano-banana-2.1";
const force = process.argv.includes("--force");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const manifestPath = "src/lib/real/style-images.json";
const manifest: Record<string, { file: string; model: string; generatedAt: string }> = JSON.parse(readFileSync(manifestPath, "utf8"));

function findImage(node: unknown): { mime: string; data: string } | null {
  if (Array.isArray(node)) { for (const n of node) { const r = findImage(n); if (r) return r; } return null; }
  if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    const mt = (o.mime_type ?? o.mimeType) as string | undefined;
    if (typeof o.data === "string" && mt?.startsWith("image/") && o.data.length > 100) return { mime: mt, data: o.data };
    for (const v of Object.values(o)) { const r = findImage(v); if (r) return r; }
  }
  return null;
}

for (const st of STYLES) {
  if (only.length && !only.includes(st.slug)) continue;
  const file = `public/styles/${st.slug}.png`;
  if (existsSync(file) && !force) { console.log("skip", st.slug); continue; }
  const prompt = `Photorealistic interior design photograph: ${st.imagePrompt}. Professional architectural photography, natural light, ` +
    "wide angle, magazine quality, no people, no text, no logos or brand names.";
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ model, input: [{ type: "text", text: prompt }], response_format: { type: "image", mime_type: "image/png", image_size: "1K", aspect_ratio: "4:3" } }),
  });
  if (!res.ok) { console.error("fail", st.slug, res.status, (await res.text()).slice(0, 300)); continue; }
  const img = findImage(await res.json());
  if (!img) { console.error("no image", st.slug); continue; }
  writeFileSync(file, Buffer.from(img.data, "base64"));
  manifest[st.slug] = { file: `/styles/${st.slug}.png`, model, generatedAt: new Date().toISOString() };
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  console.log("ok", st.slug);
}
