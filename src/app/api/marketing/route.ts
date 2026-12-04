import { NextResponse, type NextRequest } from "next/server";
import { MarketingLeadSchema } from "@/lib/marketing";
import { checkRateLimit } from "@/lib/ai/rate-limit";

// Validates marketing form submissions. Storage/CRM delivery is not wired yet (see ROADMAP.md).
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!checkRateLimit(`marketing:${ip}`, 5, 60_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const parsed = MarketingLeadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid submission" }, { status: 400 });
  return NextResponse.json({ ok: true, stored: false });
}
