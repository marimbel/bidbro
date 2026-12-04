import Link from "next/link";
import { BidBroWordmark, Bro } from "@/components/brand/bro";
import { Button, Card } from "@/components/ui/primitives";

/** Contractor and crew apps need real accounts (Supabase). Until accounts launch, show an honest gate instead of sample data. */
export function AccountGate({ app }: { app: "BidBro Pro" | "BidBro Crew" }) {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center bg-bg px-4">
      <Link href="/" className="mb-6 text-ink" aria-label="BidBro home"><BidBroWordmark height={30} /></Link>
      <Card className="w-full max-w-md p-6 text-center">
        <Bro variant="head" mood="wink" className="mx-auto h-16 w-auto" title="" aria-hidden />
        <h1 className="mt-3 text-lg font-semibold">{app} is coming soon</h1>
        <p className="mt-2 text-sm text-muted">{app === "BidBro Pro"
          ? "Scheduling, crew time tracking, issues, change orders and job costing for contractors — with real accounts, not sample data."
          : "The mobile app for field crews: clock in, tasks, progress photos and reports."} We&apos;re opening it to Bay Area pros first.</p>
        <div className="mt-5 flex justify-center gap-2"><Button asChild><Link href="/for-pros">Request early access</Link></Button><Button asChild variant="secondary"><Link href="/">Home</Link></Button></div>
      </Card>
    </main>
  );
}
