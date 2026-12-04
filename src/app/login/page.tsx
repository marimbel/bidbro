import Link from "next/link";
import { BidBroWordmark } from "@/components/brand/bro";
import { Card } from "@/components/ui/primitives";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default function Login() {
  const configured = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <Link href="/" className="mb-6 self-center text-ink" aria-label="BidBro home"><BidBroWordmark height={30} /></Link>
      <Card className="p-6">
        <h1 className="text-lg font-semibold">Sign in</h1>
        {configured ? <LoginForm /> : (
          <div className="mt-3 space-y-3 text-sm text-muted">
            <p>Authentication isn&apos;t configured on this deployment yet (Supabase keys missing).</p>
            <p>You can still <Link href="/demo" className="font-medium text-primary underline">explore the full demo</Link>.</p>
          </div>
        )}
      </Card>
    </main>
  );
}
