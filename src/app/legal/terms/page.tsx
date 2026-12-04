import Link from "next/link";
export const metadata = { title: "Terms of Service" };
export default function Page() {
  return (
    <main id="main" className="mx-auto max-w-2xl px-4 py-12">
      <Link href="/" className="text-sm text-primary underline">← BidBro</Link>
      <h1 className="mt-4 text-2xl font-semibold">Terms of Service</h1>
      <p className="mt-4 rounded-bb border border-dashed border-gold bg-gold/10 p-4 text-sm text-gold-ink">
        PLACEHOLDER — requires review by qualified legal counsel before launch. This demonstration site does not yet have a binding Terms of Service.
      </p>
      <p className="mt-4 text-sm text-muted">Topics to cover: data collected (account, project, photos, time entries, optional location with consent), AI processing by third-party providers, retention and deletion, employee data handled on behalf of contractor organizations, payments via Stripe, and user rights by jurisdiction.</p>
    </main>
  );
}
