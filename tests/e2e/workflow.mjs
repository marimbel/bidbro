// End-to-end check of the connected demo workflow across all three roles in one browser session.
//   BASE=http://localhost:3000 node tests/e2e/workflow.mjs
import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const BASE = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const step = (n) => console.log("✓", n);
const as = async (persona, path) => { await page.goto(`${BASE}/demo/enter?as=${persona}`); if (path) await page.goto(BASE + path); await page.waitForLoadState("networkidle"); };

// Crew: clock in, complete a task, upload a photo, report an issue
await as("crew");
await page.getByRole("button", { name: "Clock in" }).click();
await page.getByText("On the clock").waitFor();
step("employee clocks in");
await page.getByRole("button", { name: "Complete Install upper cabinets — north wall" }).click();
step("employee completes a task");
await page.getByRole("button", { name: "Progress photo" }).click();
await page.locator("#photo-input").setInputFiles({ name: "p.png", mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") });
await page.getByRole("button", { name: "Save photo" }).click();
await page.getByText(/Uploaded\.|Saved on this device/).waitFor();
step("employee uploads a progress photo");
await page.goto(`${BASE}/crew/report`);
await page.getByLabel("What's wrong?").fill("Outlet box behind fridge is loose");
await page.getByRole("button", { name: "Submit report" }).click();
await page.getByText(/Issue BB-\d+ reported/).waitFor();
step("employee reports an issue");

// Contractor: sees the new issue and the clocked-in employee
await as("contractor", "/pro/issues");
await page.getByText("Outlet box behind fridge is loose").first().click();
await page.getByLabel("Status").selectOption("in_progress");
step("contractor reviews the issue");
await page.goto(`${BASE}/pro/time`);
assert.ok(await page.getByText("Tyrell Brooks").first().isVisible());
step("manager sees time entries");

// Homeowner: internal data is invisible, approves the change order
await as("homeowner", "/home");
const homeText = await page.locator("main").innerText();
assert.ok(!homeText.includes("hinge plates"), "internal issue leaked to homeowner dashboard");
assert.ok(!homeText.includes("Outlet box"), "internal crew report leaked to homeowner");
await page.getByRole("button", { name: "Approve change" }).click();
await page.getByText(/all caught up/).waitFor();
await page.goto(`${BASE}/home/agreements`);
await page.getByText(/Approved by both parties/).waitFor();
step("homeowner approves the change order");
await page.goto(`${BASE}/home/messages`);
assert.ok(!(await page.locator("main").innerText()).includes("INTERNAL:"), "internal channel leaked to homeowner messages");
step("internal conversations hidden from homeowner");

// Contractor: scope + financials updated without overwriting history
await as("contractor", "/pro/analytics");
await page.getByText("$54,250").first().waitFor();
await page.goto(`${BASE}/pro/change-orders`);
await page.getByRole("cell", { name: "v2", exact: true }).waitFor();
const coText = await page.locator("main").innerText();
assert.ok(coText.includes("v1") && coText.includes("v2"), "scope history missing a version");
step("scope + contract value updated; v1 retained");

assert.deepEqual(errors, [], "page errors: " + errors.join("\n"));
console.log("All workflow checks passed");
await browser.close();
