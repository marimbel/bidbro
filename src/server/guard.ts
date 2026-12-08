// Request guards for public AI endpoints: CORS allow-list, per-IP rate limits and a global daily budget.
// In-memory counters are per instance; Cloud Run is deployed with a small max-instances so the caps stay meaningful.
import "server-only";
import { NextResponse, type NextRequest } from "next/server";

const allowed = () => (process.env.ALLOWED_ORIGINS ?? "https://marimbel.github.io,http://localhost:3000,http://localhost:4000").split(",").map((s) => s.trim());

export function corsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get("origin");
  const h: Record<string, string> = { "access-control-allow-methods": "POST, GET, OPTIONS", "access-control-allow-headers": "content-type, x-admin-token", vary: "Origin" };
  if (origin && allowed().includes(origin)) h["access-control-allow-origin"] = origin;
  return h;
}

export const preflight = (req: NextRequest) => new NextResponse(null, { status: 204, headers: corsHeaders(req) });

export function json(req: NextRequest, body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { ...corsHeaders(req), "cache-control": "no-store" } });
}

/** Cross-origin browsers must come from an allowed origin; same-origin (Cloud Run-served UI) has no Origin or matches host. */
export function originOk(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  if (allowed().includes(origin)) return true;
  try { return new URL(origin).host === req.headers.get("host"); } catch { return false; }
}

const windows = new Map<string, { start: number; count: number }>();
export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()) {
  const w = windows.get(key);
  if (!w || now - w.start >= windowMs) { windows.set(key, { start: now, count: 1 }); return true; }
  if (w.count >= limit) return false;
  w.count++;
  return true;
}

const daily = new Map<string, { day: string; used: number }>();
/** Global spend guard per feature per UTC day (e.g. image generations). */
export function takeDailyBudget(feature: string, cap: number, now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  const d = daily.get(feature);
  if (!d || d.day !== day) { daily.set(feature, { day, used: 1 }); return true; }
  if (d.used >= cap) return false;
  d.used++;
  return true;
}

/**
 * Client IP for rate limiting. Clients can send their own X-Forwarded-For, and Google's front end *appends*
 * the real address, so the trustworthy value is the right-most entry (TRUSTED_PROXY_HOPS=1 on Cloud Run).
 * Taking the first entry would let anyone dodge the per-IP limits by sending a fake header.
 */
export function clientIp(req: NextRequest) {
  const parts = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const hops = envInt("TRUSTED_PROXY_HOPS", 1);
  return parts[parts.length - hops] ?? parts[0] ?? "unknown";
}

/** Reject oversized bodies before parsing them (Cloud Run itself caps requests at 32 MB when no length is sent) (photos are capped at ~5 MB; base64 adds a third). */
export function tooLarge(req: NextRequest, maxBytes: number) {
  const len = Number(req.headers.get("content-length"));
  return Number.isFinite(len) && len > maxBytes;
}

/** Common gate for AI routes. Returns a response to send, or null to continue. */
export function gate(req: NextRequest, feature: string, perHour: number, dailyCap: number, maxBytes = 256 * 1024) {
  if (!originOk(req)) return json(req, { error: "Origin not allowed" }, 403);
  if (tooLarge(req, maxBytes)) return json(req, { error: "Request is too large." }, 413);
  if (!rateLimit(`${feature}:${clientIp(req)}`, perHour, 3_600_000)) return json(req, { error: "You've hit the hourly limit for this feature. Try again later." }, 429);
  if (!takeDailyBudget(feature, dailyCap)) return json(req, { error: "BidBro's daily AI budget for this feature is used up. Please try again tomorrow." }, 429);
  return null;
}

export const envInt = (name: string, fallback: number) => {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
};
