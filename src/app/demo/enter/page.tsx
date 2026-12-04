"use client";
// Starts (or continues) an isolated demo session and routes to the chosen experience. Client-side so it
// works on static hosting (GitHub Pages) as well as Vercel.
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Bro } from "@/components/brand/bro";
import { ensureDemoSession } from "@/lib/demo/session";

const DEST = { homeowner: "/home", contractor: "/pro", crew: "/crew", admin: "/admin" } as const;

function Enter() {
  const router = useRouter();
  const params = useSearchParams();
  useEffect(() => {
    const as = (params.get("as") ?? "contractor") as keyof typeof DEST;
    const persona = as in DEST ? as : "contractor";
    ensureDemoSession(persona);
    router.replace(DEST[persona]);
  }, [params, router]);
  return null;
}

export default function DemoEnter() {
  return (
    <main id="main" role="status" className="flex min-h-dvh flex-col items-center justify-center gap-3 text-sm text-muted">
      <Bro variant="head" mood="thinking" animated className="h-16 w-auto" title="Loading" />
      Starting your demo…
      <Suspense><Enter /></Suspense>
    </main>
  );
}
