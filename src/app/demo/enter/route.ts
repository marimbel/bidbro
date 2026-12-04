// Starts (or continues) an isolated demo session and routes to the chosen experience.
import { NextResponse, type NextRequest } from "next/server";

const DEST = { homeowner: "/home", contractor: "/pro", crew: "/crew", admin: "/admin" } as const;

export function GET(req: NextRequest) {
  const as = (req.nextUrl.searchParams.get("as") ?? "contractor") as keyof typeof DEST;
  const dest = DEST[as] ?? "/pro";
  const res = NextResponse.redirect(new URL(dest, req.url));
  if (!req.cookies.get("bb_demo")) {
    res.cookies.set("bb_demo", crypto.randomUUID(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24, path: "/" });
  }
  res.cookies.set("bb_persona", as, { sameSite: "lax", maxAge: 60 * 60 * 24, path: "/" });
  return res;
}
