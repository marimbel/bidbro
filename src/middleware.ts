// Route guard. App areas require either a Supabase session or a demo persona cookie.
// This is a navigation convenience only — authorization is enforced by RLS and RPC checks in Postgres.
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const AREA_PERSONA: Record<string, string> = { "/home": "homeowner", "/pro": "contractor", "/crew": "crew", "/admin": "admin" };

export async function middleware(req: NextRequest) {
  const area = Object.keys(AREA_PERSONA).find((p) => req.nextUrl.pathname === p || req.nextUrl.pathname.startsWith(p + "/"));
  if (!area) return NextResponse.next();

  const res = NextResponse.next();
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list) => list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)),
      },
    });
    const { data } = await supabase.auth.getUser();
    if (data.user) return res; // area-level role checks happen in layouts against organization_members
  }

  if (req.cookies.get("bb_demo")?.value) return res;
  const url = req.nextUrl.clone();
  url.pathname = "/demo";
  url.searchParams.set("next", req.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/home/:path*", "/pro/:path*", "/crew/:path*", "/admin/:path*"] };
