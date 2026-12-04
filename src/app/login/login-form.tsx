"use client";
import { useState } from "react";
import { BASE_PATH, IS_STATIC } from "@/lib/asset";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Button, Input, Label } from "@/components/ui/primitives";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const sb = supabaseBrowser();
    if (!sb) return;
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: IS_STATIC ? `${location.origin}${BASE_PATH}/pro/` : `${location.origin}/auth/callback` } });
    setStatus(error ? error.message : "Check your email for a sign-in link.");
  }
  return (
    <form onSubmit={submit} className="mt-4 grid gap-3">
      <div className="grid gap-1"><Label htmlFor="email">Work email</Label><Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <Button type="submit">Email me a sign-in link</Button>
      {status && <p role="status" className="text-sm text-muted">{status}</p>}
    </form>
  );
}
