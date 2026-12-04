// Usage: node scripts/shoot.mjs <persona|none> <path> <out.png> [width] [fullPage]
import { chromium } from "playwright-core";
const [persona, path, out, width = "1440", full = "1"] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: Number(width), height: Number(width) < 600 ? 860 : 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
const base = process.env.BASE ?? "http://localhost:3000";
if (persona !== "none") await page.goto(`${base}/demo/enter?as=${persona}`, { waitUntil: "networkidle" });
await page.goto(base + path, { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await page.screenshot({ path: out, fullPage: full === "1" });
if (errors.length) console.log("ERRORS:", errors.slice(0, 5).join("\n"));
await browser.close();
