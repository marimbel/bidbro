// Phase 2 browser checks: forms, persisted schedule moves + notifications, offline outbox replay.
//   BASE=http://localhost:4000/bidbro node tests/e2e/phase2.mjs
import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const BASE = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const step = (n) => console.log("✓", n);
const as = async (persona, path) => { await page.goto(`${BASE}/demo/enter/?as=${persona}`); await page.waitForURL((u) => !u.pathname.includes("/demo/")); if (path) await page.goto(BASE + path); await page.waitForLoadState("networkidle"); };

// Customer + invite link
await as("contractor", "/pro/customers/");
await page.getByRole("button", { name: "New customer" }).click();
await page.getByLabel("Full name", { exact: true }).fill("Lena Ortiz");
await page.getByRole("textbox", { name: "Email" }).fill("lena@example.test");
await page.getByLabel("City", { exact: true }).fill("Hayward");
await page.getByRole("button", { name: "Add customer" }).click();
const link = await page.getByLabel("Invitation link", { exact: true }).inputValue();
assert.match(link, /\/home\/\?invite=[\w-]{20,}$/);
await page.getByRole("button", { name: "Done" }).click();
await page.getByRole("cell", { name: "Lena Ortiz" }).waitFor();
step("contractor adds an existing customer with a secure invite link");

// Project for that customer + task
await page.goto(`${BASE}/pro/projects/`);
await page.getByRole("button", { name: "New project" }).click();
await page.getByLabel("Customer", { exact: true }).selectOption({ label: "Lena Ortiz" });
await page.getByLabel("Project name", { exact: true }).fill("Ortiz hall bath");
await page.getByLabel("Job address", { exact: true }).fill("12 Elm St");
await page.locator("#f-city").fill("Hayward");
await page.getByLabel("Contract ($)", { exact: true }).fill("18500");
await page.getByRole("button", { name: "Create project" }).click();
await page.getByRole("link", { name: "Ortiz hall bath" }).click();
await page.getByRole("heading", { name: "Ortiz hall bath" }).waitFor();
await page.getByRole("button", { name: "Add task" }).click();
await page.getByLabel("Task", { exact: true }).fill("Demo existing tub surround");
await page.getByLabel("Assign to", { exact: true }).selectOption({ label: "Tyrell Brooks" });
await page.getByRole("button", { name: "Add task", exact: true }).last().click();
await page.getByText("Demo existing tub surround").waitFor();
step("contractor creates a project for that customer and assigns a task");

// Schedule drag → history + notification
await page.goto(`${BASE}/pro/schedule/`);
const before = await page.getByText("No changes yet").count();
assert.equal(before, 1);
const blocks = page.getByTestId("schedule-block");
const src = blocks.filter({ hasText: "OA-2614" }).first();
const target = page.locator("tbody tr").filter({ hasText: "Jordan Lee" }).locator("td").nth(6);
await src.dragTo(target);
await page.getByText(/Moved .* → Jordan Lee/).waitFor();
step("manager drags an assignment; move is saved and logged");
await page.reload(); await page.waitForLoadState("networkidle");
await page.getByText(/Moved .* → Jordan Lee/).waitFor();
step("schedule change persists across reloads");

// Crew: notification + offline clock-in replay
await as("crew");
await page.getByRole("button", { name: /Notifications, \d+ unread/ }).click();
await page.getByText("New task assigned").waitFor();
await page.keyboard.press("Escape");
step("employee sees task-assignment notification");
await ctx.setOffline(true);
await page.getByRole("button", { name: "Clock in" }).click();
await page.getByText(/1 change not synced/).waitFor();
await page.getByText(/Clock in recorded at .* not synced yet/).waitFor();
step("offline clock-in is queued and clearly marked unsynced");
await ctx.setOffline(false);
await page.getByText("On the clock").waitFor({ timeout: 10000 });
assert.equal(await page.getByText(/not synced/).count(), 0);
step("reconnecting replays the outbox (device time kept)");

assert.deepEqual(errors, [], "page errors: " + errors.join("\n"));
console.log("All Phase 2 checks passed");
await browser.close();
