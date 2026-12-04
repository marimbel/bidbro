import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const b = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
const p = await ctx.newPage();
const BASE = process.env.BASE ?? "http://localhost:3000";
for (const [persona, path] of [["none", "/"], ["contractor", "/pro/"], ["contractor", "/pro/issues/"], ["contractor", "/pro/schedule/"], ["contractor", "/pro/customers/"], ["contractor", "/pro/time/"], ["homeowner", "/home/"], ["homeowner", "/home/estimates/"], ["crew", "/crew/"], ["crew", "/crew/more/"], ["crew", "/crew/report/"], ["none", "/demo/"]]) {
  if (persona !== "none") { await p.goto(`${BASE}/demo/enter/?as=${persona}`); await p.waitForURL((u) => !u.pathname.includes("/demo/")); }
  await p.goto(BASE + path, { waitUntil: "networkidle" });
  await p.addScriptTag({ content: axe });
  const r = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => `${v.impact} ${v.id} (${v.nodes.length}): ${v.nodes[0].target.join(" ")}`));
  console.log(path, r.length ? "\n  " + r.join("\n  ") : "✓ no WCAG A/AA violations");
}
await b.close();
