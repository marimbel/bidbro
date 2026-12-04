import { NextResponse, type NextRequest } from "next/server";
import { AIError, runFeature } from "@/lib/ai";

export async function POST(req: NextRequest) {
  const demoSessionId = req.cookies.get("bb_demo")?.value;
  if (!demoSessionId) return NextResponse.json({ error: "Sign in or start a demo to use Ask Bro." }, { status: 401 });
  // Production: resolve the Supabase user, organization and credit account here (see API.md).
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  try {
    const result = await runFeature("ask_bro", body as never, { demoSessionId });
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof AIError) {
      const status = e.code === "rate_limited" ? 429 : e.code === "insufficient_credits" ? 402 : 502;
      return NextResponse.json({ error: e.message, code: e.code }, { status });
    }
    if (e && typeof e === "object" && "issues" in e) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    return NextResponse.json({ error: "Ask Bro is unavailable" }, { status: 500 });
  }
}
