import { SiteShell } from "@/components/site/site-shell";
import { LEGAL_EMAIL, LEGAL_UPDATED } from "@/lib/legal";

export function Contact({ topic }: { topic: string }) {
  return LEGAL_EMAIL
    ? <>email <a className="text-primary underline" href={`mailto:${LEGAL_EMAIL}?subject=${encodeURIComponent(topic)}`}>{LEGAL_EMAIL}</a></>
    : <>use the contact address we&apos;ll publish here before public launch</>;
}

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl py-4 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 text-[15px] leading-relaxed">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted">Last updated {LEGAL_UPDATED} · BidBro is in beta.</p>
        {children}
      </article>
    </SiteShell>
  );
}
