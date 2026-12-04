import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
const p = await ctx.newPage();
for (const [persona, path] of [["none", "/"], ["contractor", "/pro"], ["contractor", "/pro/issues"], ["homeowner", "/home"], ["homeowner", "/home/estimates"], ["crew", "/crew"], ["crew", "/crew/report"], ["none", "/demo"]]) {
  if (persona !== "none") await p.goto(`http://localhost:3000/demo/enter?as=${persona}`);
  await p.goto("http://localhost:3000" + path, { waitUntil: "networkidle" });
  await p.addScriptTag({ content: axe });
  const r = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => `${v.impact} ${v.id} (${v.nodes.length}): ${v.nodes[0].target.join(" ")}`));
  console.log(path, r.length ? "\n  " + r.join("\n  ") : "✓ no WCAG A/AA violations");
}
await b.close();
