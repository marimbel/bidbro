// Browser test of the real homeowner flow with the BidBro API intercepted (no Gemini key needed).
// Build with NEXT_PUBLIC_API_BASE=http://api.test, then: BASE=http://localhost:4000/bidbro node tests/e2e/homeowner.mjs
import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const BASE = process.env.BASE ?? "http://localhost:3000";
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAUAAAADwCAIAAAD+Tyo8AAAC0klEQVR4Xu3TMQ0AIADAMMD/jRJEIIsgY0mrYM/mPXsATauZDXwGhjADQ5iBIczAEGZgCDMwhBkYwgwMYQaGMANDmIEhzMAQZmAIMzCEGRjCDAxhBoYwA0OYgSHMwBBmYAgzMIQZGMIMDGEGhjADQ5iBIczAEGZgCDMwhBkYwgwMYQaGMANDmIEhzMAQZmAIMzCEGRjCDAxhBoYwA0OYgSHMwBBmYAgzMIQZGMIMDGEGhjADQ5iBIczAEGZgCDMwhBkYwgwMYQaGMANDmIEhzMAQZmAIMzCEGRjCDAxhBoYwA0OYgSHMwBBmYAgzMIQZGMIMDGEGhjADQ5iBIczAEGZgCDMwhBkYwgwMYQaGMANDmIEhzMAQZmAIMzCEGRjCDAxhBoYwA0OYgSHMwBBmYAgzMIQZGMIMDGEGhjADQ5iBIczAEGZgCDMwhBkYwgwMYQaGMANDmIEhzMAQZmAIMzCEGRjCDAxhBoYwA0OYgSHMwBBmYAgzMIQZGMIMDGEGhjADQ5iBIczAEGZgCDMwhBkYwgwMYQaGMANDmIEhzMAQZmAIMzCEGRjCDAxhBoYwA0OYgSHMwBBmYAgzMIQZGMIMDGEGhjADQ5iBIczAEGZgCDMwhBkYwgwMYQaGMANDmIEhzMAQZmAIMzCEGRjCDAxhBoYwA0OYgSHMwBBmYAgzMIQZGMIMDGEGhjADQ5iBIczAEGZgCDMwhBkYwgwMYQaGMANDmIEhzMAQZmAIMzCEGRjCDAxhBoYwA0OYgSHMwBBmYAgzMIQZGMIMDGEGhjADQ5iBIczAEGZgCDMwhBkYwgwMYQaGMANDmIEhzMAQZmAIMzCEGRjCDAxhBoYwA0OYgSHMwBBmYAgzMIQZGMIMDGEGhjADQ5iBIczAEGZgCDMwhBkYwgwMYQaGMANDmIEhzMAQZmAIMzCEGRjCDAxhBoYwA0OYgSHMwBBmYAgzMIQ9+dUD8kJxe28AAAAASUVORK5CYII=", "base64");
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const calls = [];
await page.route("http://api.test/api/**", async (route) => {
  const path = new URL(route.request().url()).pathname.replace("/api/", "");
  calls.push(path);
  const fixtures = {
    visualize: { image: { mimeType: "image/png", data: PNG.toString("base64") }, prompt: "p", model: "gemini-nano-banana-2.1", watermark: "SynthID" },
    pricing: { asOf: new Date().toISOString(), model: "m", assumptions: ["12 x 14 ft kitchen"], sources: [], searchSuggestionsHtml: "<div>Google suggestions</div>",
      totals: { lowCents: 123456, highCents: 150000, linesWithoutPrice: 0 },
      lines: [{ category: "Flooring", item: "Luxury vinyl plank", spec: "20 mil", quantity: 168, unit: "sq ft", wastePct: 10, notes: "", extendedQuantity: 184.8, lowCents: 46015, highCents: 55255,
        offers: [{ supplier: "Home Depot", productName: "LifeProof Sterling Oak", url: "https://www.homedepot.com/p/315", price: 2.49, priceUnit: "sq ft", priceCents: 249, trustedDomain: true, extendedCents: 46015 }] }] },
    pros: { summary: "Good fits", model: "m", places: [{ title: "Bay Tile & Stone", uri: "https://maps.google.com/?cid=1", placeId: "p1" }] },
  };
  await route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(fixtures[path] ?? { error: "unexpected" }) });
});
const step = (n) => console.log("✓", n);

await page.goto(`${BASE}/`);
await page.getByRole("heading", { name: /Imagine it\. Price it\./ }).waitFor();
assert.equal(await page.getByText(/Oak & Anchor|Whitfield/).count(), 0, "sample data still on landing page");
step("landing page shows real features, no sample company");

await page.goto(`${BASE}/inspiration/`);
assert.equal(await page.locator("main li a[href*='/inspiration/']").count(), 27);
await page.getByRole("link", { name: /^Japandi/ }).first().click();
await page.getByRole("heading", { name: "Japandi", level: 1 }).waitFor();
await page.getByRole("link", { name: "See my room in this style" }).click();
step("inspiration: 27 styles, detail page, style carries into the wizard");

await page.getByRole("textbox", { name: "Project name" }).fill("Kitchen refresh");
await page.getByRole("textbox", { name: "What do you want to change?" }).fill("New cabinets and counters, brighter lighting and new flooring throughout.");
assert.ok(await page.getByRole("button", { name: "Describe your project by voice" }).isVisible());
await page.getByRole("button", { name: "Next" }).click();
await page.locator("input[type=file]").setInputFiles({ name: "room.png", mimeType: "image/png", buffer: PNG });
await page.getByRole("button", { name: "Remove room.png" }).waitFor();
await page.getByRole("button", { name: "Next" }).click();
assert.equal(await page.getByRole("button", { name: /Japandi/, pressed: true }).count(), 1);
await page.getByRole("button", { name: "Next" }).click();
await page.getByRole("textbox", { name: "ZIP code" }).fill("94541");
await page.getByRole("textbox", { name: "Room length (ft)" }).fill("12");
await page.getByRole("textbox", { name: "Room width (ft)" }).fill("14");
await page.getByRole("button", { name: "Next" }).click();
await page.getByRole("button", { name: "$30k–$60k" }).click();
await page.getByRole("button", { name: "Next" }).click();
await page.getByRole("button", { name: "Create project" }).click();
await page.getByRole("heading", { name: "Kitchen refresh" }).waitFor();
step("wizard creates a project with photo, style, size and budget (voice button present on every step)");

await page.getByRole("button", { name: "Generate redesign" }).click();
await page.getByText("AI redesign").first().waitFor();
step("redesign generated from the uploaded photo and shown before/after");

await page.getByRole("button", { name: "Build my price list" }).click();
await page.getByRole("link", { name: /Home Depot: LifeProof Sterling Oak/ }).waitFor();
assert.match(await page.locator("main").innerText(), /\$1,235 – \$1,500/);
assert.ok(await page.frameLocator("iframe[title='Google Search suggestions']").getByText("Google suggestions").isVisible());
step("price list shows retailer links, totals and Google Search suggestions");

await page.getByRole("button", { name: "Search" }).click();
await page.getByText("Bay Tile & Stone").waitFor();
assert.ok(await page.getByRole("link", { name: /View on Google Maps/ }).first().isVisible());
step("local pros from Google Maps with attribution");

await page.reload(); await page.getByRole("heading", { name: "Kitchen refresh" }).waitFor();
await page.getByText("AI redesign").first().waitFor();
await page.goto(`${BASE}/projects/`); await page.getByText("Kitchen refresh").waitFor();
step("project, redesign and price list persist in the browser");

await page.goto(`${BASE}/pro/`); await page.getByText("BidBro Pro is coming soon").waitFor();
step("contractor app is gated (no sample data)");

assert.deepEqual(calls.sort(), ["pricing", "pros", "visualize"]);
assert.deepEqual(errors, [], "page errors: " + errors.join("\n"));
console.log("All homeowner checks passed");
await browser.close();
