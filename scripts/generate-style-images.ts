/**
 * Generates photorealistic room images with Gemini for every design style (7 rooms) and palette (3 rooms).
 * Writes compressed WebP to public/styles/<slug>/<room>.webp and public/palettes/<slug>/<room>.webp,
 * and records them in src/lib/real/style-images.json. Images carry Google's SynthID watermark.
 *   GEMINI_API_KEY=... npx tsx scripts/generate-style-images.ts [--kind=styles|palettes|all] [--rooms=kitchen,bedroom] [--force] [slug ...]
 * Cost ≈ $0.034 per image (1K) — all styles ≈ 189 images ≈ $6.40; all palettes ≈ 48 images ≈ $1.60.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { STYLES } from "../src/lib/real/styles";
import { PALETTES } from "../src/lib/real/palettes";
import { PALETTE_ROOMS, ROOMS } from "../src/lib/real/rooms";

const key = process.env.GEMINI_API_KEY;
if (!key) { console.error("GEMINI_API_KEY is required"); process.exit(1); }
const model = process.env.GEMINI_MODEL_IMAGE ?? "gemini-nano-banana-2.1";
const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const kind = arg("kind") ?? "all";
const roomFilter = arg("rooms")?.split(",").filter(Boolean);
const force = process.argv.includes("--force");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const manifestPath = "src/lib/real/style-images.json";
type Manifest = { styles: Record<string, Record<string, string>>; palettes: Record<string, Record<string, string>> };
const manifest: Manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
manifest.styles ??= {}; manifest.palettes ??= {};

type Job = { group: "styles" | "palettes"; slug: string; room: string; prompt: string };
const jobs: Job[] = [];
const PHOTO = "Photorealistic interior design photograph, professional architectural photography, natural light, wide angle, magazine quality, no people, no text, no logos or brand names.";
if (kind !== "palettes") for (const st of STYLES) for (const r of ROOMS) {
  jobs.push({ group: "styles", slug: st.slug, room: r.slug, prompt: `${PHOTO} A ${r.prompt}, designed in ${st.name} interior style. ${st.description} Signature materials: ${st.materials.join(", ")}. Hallmarks: ${st.features.join(", ")}. Color palette: ${st.palette.join(", ")}.` });
}
if (kind !== "styles") for (const p of PALETTES) for (const room of PALETTE_ROOMS) {
  const r = ROOMS.find((x) => x.slug === room)!;
  jobs.push({ group: "palettes", slug: p.slug, room, prompt: `${PHOTO} A ${r.prompt}, decorated in a "${p.name}" color palette (${p.mood.toLowerCase()}): ${p.colors.map((c) => `${c.name} ${c.hex} for ${c.role.toLowerCase()}`).join("; ")}. Make the palette clearly visible.` });
}
const todo = jobs.filter((j) => (!only.length || only.includes(j.slug)) && (!roomFilter || roomFilter.includes(j.room))
  && (force || !existsSync(`public/${j.group}/${j.slug}/${j.room}.webp`)));
console.log(`${todo.length} images to generate (${jobs.length} total defined)`);

function findImage(node: unknown): string | null {
  if (Array.isArray(node)) { for (const n of node) { const r = findImage(n); if (r) return r; } return null; }
  if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    const mt = (o.mime_type ?? o.mimeType) as string | undefined;
    if (typeof o.data === "string" && mt?.startsWith("image/") && o.data.length > 100) return o.data;
    for (const v of Object.values(o)) { const r = findImage(v); if (r) return r; }
  }
  return null;
}

async function run(j: Job) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key! },
        body: JSON.stringify({ model, input: [{ type: "text", text: j.prompt }], response_format: { type: "image", mime_type: "image/png", image_size: "1K", aspect_ratio: "4:3" } }),
        signal: AbortSignal.timeout(180_000),
      });
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      if (!res.ok) { console.error("fail", j.group, j.slug, j.room, res.status, (await res.text()).slice(0, 300)); return; }
      const data = findImage(await res.json());
      if (!data) throw new Error("no image in response");
      mkdirSync(`public/${j.group}/${j.slug}`, { recursive: true });
      const file = `public/${j.group}/${j.slug}/${j.room}.webp`;
      await sharp(Buffer.from(data, "base64")).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 78 }).toFile(file);
      (manifest[j.group][j.slug] ??= {})[j.room] = `/${j.group}/${j.slug}/${j.room}.webp`;
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
      console.log("ok", j.group, j.slug, j.room);
      return;
    } catch (e) {
      console.warn(`retry ${attempt}/3`, j.slug, j.room, String(e));
      await new Promise((r) => setTimeout(r, 4000 * attempt));
    }
  }
}

const queue = [...todo];
await Promise.all(Array.from({ length: 3 }, async () => { while (queue.length) await run(queue.shift()!); }));
console.log("done");
