import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { extractJson, findImages } from "@/server/gemini";
import { rateLimit, takeDailyBudget } from "@/server/guard";
import { isSafeLink, isTrustedSupplier, priceLines } from "@/lib/real/pricing";
import { buildVisualizePrompt } from "@/lib/real/prompts";
import { STYLES } from "@/lib/real/styles";

describe("gemini helpers", () => {
  it("extracts JSON from fenced or chatty model text", () => {
    expect(extractJson('Here you go:\n```json\n{"a":[1,{"b":"}"}]}\n```')).toEqual({ a: [1, { b: "}" }] });
    expect(extractJson('Sure! {"x": "a \\"quoted\\" }"} trailing')).toEqual({ x: 'a "quoted" }' });
    expect(() => extractJson("no json here")).toThrow();
  });
  it("finds base64 images in any response shape", () => {
    const data = "A".repeat(200);
    expect(findImages({ steps: [{ content: [{ type: "image", mime_type: "image/png", data }] }] })).toEqual([{ mimeType: "image/png", data }]);
    expect(findImages({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/jpeg", data } }] } }] })).toHaveLength(1);
    expect(findImages({ text: "no image" })).toEqual([]);
  });
});

describe("pricing math", () => {
  const line = (offers: { url: string; price: number }[], extra = {}) => ({ category: "Flooring", item: "LVP", spec: "", quantity: 100, unit: "sq ft", wastePct: 10, notes: "",
    offers: offers.map((o) => ({ supplier: "S", productName: "P", priceUnit: "sq ft", ...o })), ...extra });
  it("computes waste, per-offer totals and low/high ranges in cents; drops unsafe links", () => {
    const r = priceLines([
      line([{ url: "https://www.homedepot.com/p/1", price: 2.49 }, { url: "https://www.lowes.com/pd/2", price: 3.1 }, { url: "javascript:alert(1)", price: 0.01 }]),
      line([], { item: "Underlayment" }),
    ]);
    expect(r.lines[0].extendedQuantity).toBe(110);
    expect(r.lines[0].offers.map((o) => o.extendedCents)).toEqual([27390, 34100]);
    expect(r.totals).toEqual({ lowCents: 27390, highCents: 34100, linesWithoutPrice: 1 });
  });
  it("flags unknown retailers and rejects search-redirect links", () => {
    expect(isTrustedSupplier("https://www.flooranddecor.com/x")).toBe(true);
    expect(isTrustedSupplier("https://homedepot.com.evil.example/x")).toBe(false);
    expect(isSafeLink("https://vertexaisearch.cloud.google.com/grounding-api-redirect/abc")).toBe(false);
  });
});

describe("prompts, styles and guards", () => {
  it("visualize prompt keeps the room's geometry and adds the style", () => {
    const p = buildVisualizePrompt({ style: "Japandi", roomType: "kitchen", instructions: "keep the window" });
    expect(p).toMatch(/Japandi/); expect(p).toMatch(/same camera angle/); expect(p).toMatch(/keep the window/);
  });
  it("has all requested styles with unique slugs and 5-color palettes", () => {
    expect(STYLES.length).toBe(27);
    expect(new Set(STYLES.map((s) => s.slug)).size).toBe(27);
    expect(STYLES.every((s) => s.palette.length === 5 && s.palette.every((c) => /^#[0-9A-F]{6}$/i.test(c)))).toBe(true);
  });
  it("rate limits per key and enforces a daily budget", () => {
    expect([1, 2, 3].map(() => rateLimit("t:1", 2, 1000, 0))).toEqual([true, true, false]);
    expect(rateLimit("t:1", 2, 1000, 1001)).toBe(true);
    const d = new Date("2026-12-04T10:00:00Z");
    expect([1, 2].map(() => takeDailyBudget("img-test", 1, d))).toEqual([true, false]);
    expect(takeDailyBudget("img-test", 1, new Date("2026-12-05T00:00:01Z"))).toBe(true);
  });
});

describe("API routes (Gemini mocked)", () => {
  const realFetch = global.fetch;
  beforeEach(() => { process.env.GEMINI_API_KEY = "test-key"; process.env.ADMIN_TOKEN = "a-very-long-admin-token-123"; });
  afterEach(() => { global.fetch = realFetch; vi.restoreAllMocks(); });
  const req = (path: string, body: unknown, headers: Record<string, string> = {}) =>
    new NextRequest(`http://localhost/api/${path}`, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${Math.floor(Math.random() * 250)}`, ...headers } });
  const mockGemini = (payload: unknown) => {
    const spy = vi.fn(async () => new Response(JSON.stringify(payload), { status: 200 }));
    global.fetch = spy as unknown as typeof fetch;
    return spy;
  };

  it("pricing: sends the search tool, validates JSON and returns computed totals with search suggestions", async () => {
    const modelJson = { lines: [{ category: "Tile", item: "Porcelain floor tile", quantity: 50, unit: "sq ft", wastePct: 10, offers: [{ supplier: "Home Depot", productName: "12x24 Porcelain", url: "https://www.homedepot.com/p/123", price: 3.98, priceUnit: "sq ft" }] }], assumptions: ["50 sq ft floor"] };
    const spy = mockGemini({ candidates: [{ content: { parts: [{ text: "```json\n" + JSON.stringify(modelJson) + "\n```" }] }, groundingMetadata: { searchEntryPoint: { renderedContent: "<div>chips</div>" }, groundingChunks: [{ web: { uri: "https://www.homedepot.com/p/123", title: "homedepot.com" } }] } }] });
    const { POST } = await import("@/app/api/pricing/route");
    const res = await POST(req("pricing", { description: "Retile the hall bathroom floor", category: "bathroom", zip: "94541", lengthFt: 5, widthFt: 10 }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.totals.lowCents).toBe(Math.round(398 * 55));
    expect(body.searchSuggestionsHtml).toBe("<div>chips</div>");
    const sent = JSON.parse((spy.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent.tools).toEqual([{ google_search: {} }]);
    expect((spy.mock.calls[0] as unknown as [string])[0]).toContain(":generateContent");
  });

  it("pricing: rejects bad input before calling Gemini", async () => {
    const spy = mockGemini({});
    const { POST } = await import("@/app/api/pricing/route");
    const res = await POST(req("pricing", { description: "short", category: "x", zip: "9454" }));
    expect(res.status).toBe(400);
    expect(spy).not.toHaveBeenCalled();
  });

  it("pros: uses Maps grounding with the city's coordinates and de-duplicates places", async () => {
    const spy = mockGemini({ candidates: [{ content: { parts: [{ text: "1. A — tile" }] }, groundingMetadata: { groundingChunks: [
      { maps: { title: "A Tile Co", uri: "https://maps.google.com/?cid=1", placeId: "p1" } }, { maps: { title: "A Tile Co", uri: "https://maps.google.com/?cid=1", placeId: "p1" } },
      { maps: { title: "B Builders", uri: "https://maps.google.com/?cid=2", placeId: "p2" } }] } }] });
    const { POST } = await import("@/app/api/pros/route");
    const res = await POST(req("pros", { query: "tile showroom", city: "Oakland" }));
    const body = await res.json();
    expect(body.places.map((p: { placeId: string }) => p.placeId)).toEqual(["p1", "p2"]);
    const sent = JSON.parse((spy.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent.tools[0]).toHaveProperty("googleMaps");
    expect(sent.toolConfig.retrievalConfig.latLng).toEqual({ latitude: 37.8044, longitude: -122.2712 });
  });

  it("visualize: returns the generated image from the Interactions API", async () => {
    const data = "B".repeat(500);
    const spy = mockGemini({ steps: [{ model_output: { content: [{ type: "image", mime_type: "image/png", data }] } }] });
    const { POST } = await import("@/app/api/visualize/route");
    const res = await POST(req("visualize", { image: { mimeType: "image/jpeg", data: "C".repeat(500) }, style: "Japandi", roomType: "kitchen" }));
    expect(res.status).toBe(200);
    expect((await res.json()).image).toEqual({ mimeType: "image/png", data });
    expect((spy.mock.calls[0] as unknown as [string])[0]).toContain("/interactions");
  });

  it("returns 503 with a clear message when the key is missing, and blocks disallowed origins", async () => {
    delete process.env.GEMINI_API_KEY;
    const { POST } = await import("@/app/api/pros/route");
    const res = await POST(req("pros", { query: "roofer" }));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/not configured/);
    const bad = await POST(req("pros", { query: "roofer" }, { origin: "https://evil.example" }));
    expect(bad.status).toBe(403);
  });

  it("prospects: requires the admin token (constant-time compare)", async () => {
    mockGemini({ candidates: [{ content: { parts: [{ text: "x" }] }, groundingMetadata: { groundingChunks: [{ maps: { title: "Roof Co", uri: "https://maps.google.com/?cid=9", placeId: "r9" } }] } }] });
    const { POST } = await import("@/app/api/prospects/route");
    expect((await POST(req("prospects", { trade: "Roofer", city: "Hayward" }))).status).toBe(401);
    expect((await POST(req("prospects", { trade: "Roofer", city: "Hayward" }, { "x-admin-token": "wrong-token-wrong-token-12" }))).status).toBe(401);
    const ok = await POST(req("prospects", { trade: "Roofer", city: "Hayward" }, { "x-admin-token": process.env.ADMIN_TOKEN! }));
    expect((await ok.json()).places[0].placeId).toBe("r9");
  });

  it("intake: extracts fields and leaves unknowns null", async () => {
    mockGemini({ candidates: [{ content: { parts: [{ text: JSON.stringify({ title: "Kitchen remodel", category: "kitchen", zip: "94541", lengthFt: 12, widthFt: 14, budget: "30_60k" }) }] } }] });
    const { POST } = await import("@/app/api/intake/route");
    const body = await (await POST(req("intake", { transcript: "redo our 12 by 14 kitchen in Hayward 94541 around 40k" }))).json();
    expect(body).toMatchObject({ category: "kitchen", lengthFt: 12, budget: "30_60k", style: null, city: null });
  });
});

describe("guard hardening", () => {
  const req = (h: Record<string, string>) => ({ headers: new Headers(h), method: "POST" }) as unknown as import("next/server").NextRequest;
  it("uses the proxy-appended (right-most) X-Forwarded-For entry, so a forged header can't dodge limits", async () => {
    const { clientIp } = await import("@/server/guard");
    expect(clientIp(req({ "x-forwarded-for": "1.2.3.4, 203.0.113.9" }))).toBe("203.0.113.9");
    expect(clientIp(req({ "x-forwarded-for": "203.0.113.9" }))).toBe("203.0.113.9");
    expect(clientIp(req({}))).toBe("unknown");
  });
  it("rejects oversized bodies before parsing", async () => {
    const { tooLarge } = await import("@/server/guard");
    expect(tooLarge(req({ "content-length": "9000000" }), 8 * 1024 * 1024)).toBe(true);
    expect(tooLarge(req({ "content-length": "1000" }), 8 * 1024 * 1024)).toBe(false);
  });
});
