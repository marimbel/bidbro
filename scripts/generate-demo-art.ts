// Generates illustrative (not photographic) kitchen scenes for the demo: npx tsx scripts/generate-demo-art.ts
// These are placeholders for pre-generated AI renders / real job photos — see DEMO_GUIDE.md.
import { mkdirSync, writeFileSync } from "node:fs";

type Scene = {
  wall: string; floor: string; floorLine: string; base: string; upper: string; counter: string; island?: string; islandTop?: string;
  backsplash: "subway" | "zellige" | "slab" | "none" | "bare"; splash: string; hardware: string; pendants: boolean; soffit?: boolean;
  window?: boolean; stage?: "studs" | "base_only" | "damage"; label: string;
};

const W = 800, H = 520;
const OUT = "#2a3542";

function scene(s: Scene) {
  const p: string[] = [];
  p.push(`<rect width="${W}" height="${H}" fill="${s.wall}"/>`);
  // floor in perspective
  p.push(`<polygon points="0,400 ${W},400 ${W},${H} 0,${H}" fill="${s.floor}"/>`);
  for (let i = 0; i < 9; i++) p.push(`<line x1="${i * 100}" y1="400" x2="${i * 100 - 60}" y2="${H}" stroke="${s.floorLine}" stroke-width="2"/>`);
  for (const y of [430, 468]) p.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${s.floorLine}" stroke-width="1.5" opacity=".7"/>`);

  if (s.stage === "studs") {
    for (let x = 40; x < W; x += 64) p.push(`<rect x="${x}" y="40" width="14" height="360" fill="#c99f6b" stroke="#9d7444" stroke-width="2"/>`);
    p.push(`<rect x="0" y="34" width="${W}" height="14" fill="#c99f6b"/><rect x="0" y="392" width="${W}" height="12" fill="#c99f6b"/>`);
    p.push(`<path d="M120 150 C220 130 300 170 380 150 S560 140 680 160" stroke="#d9a441" stroke-width="5" fill="none"/>`); // wiring
    p.push(`<rect x="250" y="300" width="80" height="100" fill="#8a8f96" opacity=".35"/><text x="290" y="355" font-size="14" text-anchor="middle" fill="${OUT}" font-family="sans-serif">debris</text>`);
    return wrap(p, s.label);
  }

  if (s.window) {
    p.push(`<rect x="330" y="70" width="170" height="130" fill="#cfe1ee" stroke="#fff" stroke-width="10"/><line x1="415" y1="70" x2="415" y2="200" stroke="#fff" stroke-width="6"/>`);
  }
  // backsplash
  const splashY = 210, splashH = 90;
  if (s.backsplash !== "none" && s.backsplash !== "bare") {
    p.push(`<rect x="40" y="${splashY}" width="720" height="${splashH}" fill="${s.splash}"/>`);
    if (s.backsplash === "subway") for (let r = 0; r < 6; r++) for (let c = 0; c < 26; c++) p.push(`<rect x="${40 + c * 28 + (r % 2 ? 14 : 0)}" y="${splashY + r * 15}" width="28" height="15" fill="none" stroke="#d7dde3" stroke-width="1.2"/>`);
    if (s.backsplash === "zellige") for (let r = 0; r < 4; r++) for (let c = 0; c < 32; c++) p.push(`<rect x="${40 + c * 22.5}" y="${splashY + r * 22.5}" width="22.5" height="22.5" fill="${s.splash}" stroke="#fff" stroke-width="1.5" opacity="${0.75 + ((r * 7 + c * 3) % 5) * 0.06}"/>`);
    if (s.backsplash === "slab") p.push(`<path d="M60 ${splashY + 20} C200 ${splashY + 60} 360 ${splashY} 520 ${splashY + 50} S700 ${splashY + 30} 760 ${splashY + 60}" stroke="#c9ccd1" stroke-width="2" fill="none"/>`);
  }
  // upper cabinets (skip window zone)
  if (s.stage !== "base_only" && s.stage !== "damage") {
    if (s.soffit) p.push(`<rect x="40" y="20" width="720" height="40" fill="#e9e3d6" stroke="${OUT}" stroke-width="2"/>`);
    for (const [x0, n] of [[40, 4], [500, 4]] as const) {
      for (let i = 0; i < n; i++) {
        const x = x0 + i * (x0 === 40 ? 72.5 : 65);
        const w = x0 === 40 ? 72.5 : 65;
        p.push(`<rect x="${x}" y="${s.soffit ? 60 : 40}" width="${w}" height="${s.soffit ? 130 : 150}" fill="${s.upper}" stroke="${OUT}" stroke-width="2"/>`);
        p.push(`<rect x="${x + 8}" y="${(s.soffit ? 60 : 40) + 8}" width="${w - 16}" height="${(s.soffit ? 130 : 150) - 16}" fill="none" stroke="${OUT}" stroke-opacity=".25" stroke-width="2"/>`);
        p.push(`<rect x="${x + w - 14}" y="${(s.soffit ? 60 : 40) + (s.soffit ? 100 : 118)}" width="4" height="16" fill="${s.hardware}"/>`);
      }
    }
  }
  // counter + base cabinets
  if (s.stage !== "damage") {
    if (s.stage !== "base_only") p.push(`<rect x="34" y="296" width="732" height="14" fill="${s.counter}" stroke="${OUT}" stroke-width="2"/>`);
    for (let i = 0; i < 9; i++) {
      const x = 40 + i * 80;
      p.push(`<rect x="${x}" y="310" width="80" height="84" fill="${s.base}" stroke="${OUT}" stroke-width="2"/>`);
      p.push(`<rect x="${x + 8}" y="318" width="64" height="18" fill="none" stroke="${OUT}" stroke-opacity=".25" stroke-width="2"/>`);
      p.push(`<rect x="${x + 8}" y="342" width="64" height="44" fill="none" stroke="${OUT}" stroke-opacity=".25" stroke-width="2"/>`);
      p.push(`<rect x="${x + 30}" y="325" width="20" height="4" fill="${s.hardware}"/>`);
    }
    p.push(`<rect x="34" y="394" width="732" height="8" fill="#20262d" opacity=".35"/>`);
  } else {
    // exposed floor with water damage, partial cabinets
    for (let i = 0; i < 3; i++) p.push(`<rect x="${40 + i * 80}" y="310" width="80" height="84" fill="${s.base}" stroke="${OUT}" stroke-width="2"/>`);
    p.push(`<rect x="300" y="300" width="460" height="100" fill="#d8c3a0" stroke="${OUT}" stroke-width="2"/>`);
    p.push(`<ellipse cx="470" cy="360" rx="120" ry="34" fill="#6d5236" opacity=".75"/><ellipse cx="455" cy="356" rx="70" ry="18" fill="#4c3925" opacity=".8"/>`);
    p.push(`<line x1="330" y1="300" x2="330" y2="400" stroke="#9c8058" stroke-width="2"/><line x1="560" y1="300" x2="560" y2="400" stroke="#9c8058" stroke-width="2"/>`);
    p.push(`<rect x="600" y="250" width="16" height="50" fill="#b8bec6" stroke="${OUT}" stroke-width="2"/>`);
  }
  // island
  if (s.island) {
    p.push(`<polygon points="190,430 610,430 640,500 160,500" fill="${s.island}" stroke="${OUT}" stroke-width="2"/>`);
    p.push(`<polygon points="180,418 620,418 632,432 168,432" fill="${s.islandTop}" stroke="${OUT}" stroke-width="2"/>`);
    for (let i = 0; i < 5; i++) p.push(`<line x1="${250 + i * 75}" y1="438" x2="${246 + i * 76}" y2="494" stroke="${OUT}" stroke-opacity=".25" stroke-width="2"/>`);
  }
  if (s.pendants) for (const x of [300, 400, 500]) {
    p.push(`<line x1="${x}" y1="0" x2="${x}" y2="352" stroke="${OUT}" stroke-width="2" opacity="${s.island ? 1 : 0}"/>`);
    if (s.island) p.push(`<path d="M${x - 24} 372 Q${x} 340 ${x + 24} 372 Z" fill="${s.hardware}" stroke="${OUT}" stroke-width="2"/>`);
  }
  return wrap(p, s.label);
}

function wrap(parts: string[], label: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${parts.join("")}` +
    `<g font-family="sans-serif" font-size="13"><rect x="12" y="${H - 34}" width="${label.length * 7 + 28}" height="22" rx="4" fill="#202c39" opacity=".72"/>` +
    `<text x="24" y="${H - 18}" fill="#fff">${label}</text></g></svg>`;
}

const base = { floor: "#c9b18f", floorLine: "#b29873", hardware: "#2f3a45", pendants: true, window: true } as const;
const scenes: Record<string, Scene> = {
  "designs/classic-shaker": { ...base, wall: "#eef1f3", base: "#f7f7f5", upper: "#f7f7f5", counter: "#eceeef", island: "#f7f7f5", islandTop: "#eceeef", backsplash: "subway", splash: "#ffffff", floor: "#cbb594", label: "Classic White Shaker · illustrative render" },
  "designs/warm-modern": { ...base, wall: "#f1ede6", base: "#b88a5e", upper: "#f4f2ee", counter: "#e8dfd1", island: "#9e7550", islandTop: "#e8dfd1", backsplash: "slab", splash: "#efe9df", hardware: "#b58b3c", label: "Warm Modern · illustrative render" },
  "designs/coastal-slate": { ...base, wall: "#eef2f4", base: "#f6f7f8", upper: "#f6f7f8", counter: "#f0f1f2", island: "#4f6d85", islandTop: "#f0f1f2", backsplash: "zellige", splash: "#a9c1d1", floor: "#d6c4a6", label: "Coastal Slate · illustrative render" },
  "photos/before-kitchen": { ...base, wall: "#efe6cf", base: "#b4874f", upper: "#b4874f", counter: "#d9cfae", backsplash: "none", splash: "#fff", pendants: false, soffit: true, hardware: "#8a7345", floor: "#b9a98c", label: "Before · illustrative (replace with photo)" },
  "photos/demo-complete": { ...base, wall: "#e3ddd1", base: "#ccc", upper: "#ccc", counter: "#ccc", backsplash: "bare", splash: "#fff", pendants: false, stage: "studs", floor: "#b5a184", label: "Demolition complete · illustrative" },
  "photos/subfloor-damage": { ...base, wall: "#e6e6e3", base: "#f7f7f5", upper: "#f7f7f5", counter: "#ddd", backsplash: "bare", splash: "#fff", pendants: false, stage: "damage", window: true, label: "Subfloor damage BB-1 · illustrative" },
  "photos/base-cabinets": { ...base, wall: "#e9e9e6", base: "#f7f7f5", upper: "#f7f7f5", counter: "#ddd", backsplash: "bare", splash: "#fff", pendants: false, stage: "base_only", label: "Base cabinets set · illustrative" },
};
mkdirSync("public/demo/designs", { recursive: true });
mkdirSync("public/demo/photos", { recursive: true });
for (const [name, s] of Object.entries(scenes)) writeFileSync(`public/demo/${name}.svg`, scene(s));
console.log("wrote", Object.keys(scenes).length, "scenes");
