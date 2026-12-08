import Link from "next/link";
import type { Metadata } from "next";
import { Contact, LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Terms of Service" };

export default function Page() {
  return (
    <LegalPage title="Terms of Service">
      <p>These terms apply when you use BidBro. By using it you agree to them and to our <Link className="text-primary underline" href="/legal/privacy">Privacy Policy</Link>. You must be 18 or older.</p>

      <h2>BidBro is a free beta</h2>
      <p>BidBro is free right now and has no subscriptions or charges. If we add paid plans, we&apos;ll show the price, how often you&apos;re billed, renewal terms and how to cancel before you agree to anything, and you&apos;ll be able to cancel online. Features may change or stop, and usage limits apply to AI features.</p>

      <h2>AI results are inspiration, not plans or quotes</h2>
      <ul>
        <li><strong>Redesigns</strong> are AI-generated images (watermarked by Google&apos;s SynthID). They show a possible look, not a buildable design, and may not reflect real dimensions, structure, codes or products.</li>
        <li><strong>Price lists</strong> are estimates for materials only, assembled automatically from retailer listings found through Google Search. Prices, availability and quantities can be wrong or out of date; confirm everything with the retailer. They exclude labor, tax, delivery and permits and aren&apos;t a bid or quote.</li>
        <li><strong>Local pros</strong> come from Google Maps. BidBro doesn&apos;t vet, license, insure or endorse them. Before hiring, check the contractor&apos;s license at <a className="text-primary underline" href="https://www.cslb.ca.gov/" rel="noreferrer">cslb.ca.gov</a>, get written bids and confirm insurance.</li>
      </ul>
      <p>BidBro isn&apos;t affiliated with Home Depot, Lowe&apos;s or other retailers; their names identify where a listing came from. Nothing on BidBro is professional architectural, engineering, legal or financial advice.</p>

      <h2>Your content</h2>
      <p>You keep ownership of photos and text you add. Only upload content you have the right to use, and don&apos;t upload photos of other people without their permission, images of children, or personal documents. To run a feature you ask for, you let us and our provider (Google) process that content for that purpose only. Don&apos;t use BidBro to create anything illegal, infringing, deceptive or harmful, including passing off AI images as photos of finished work.</p>

      <h2>Acceptable use</h2>
      <p>Don&apos;t try to get around usage limits, overload or attack the service, scrape it, access it with automated tools, or use it to build a competing dataset.</p>

      <h2>Copyright complaints</h2>
      <p>BidBro doesn&apos;t publish homeowners&apos; uploads. If you believe something on the site infringes your copyright or trademark, <Contact topic="Copyright notice" /> with the work, where it appears, your contact details and a statement that you believe in good faith the use isn&apos;t authorized. We&apos;ll review it and remove infringing material.</p>

      <h2>Disclaimers and limits</h2>
      <p>BidBro is provided &ldquo;as is&rdquo; without warranties of any kind, to the extent the law allows. We aren&apos;t responsible for decisions you make based on AI results, for retailers&apos; or businesses&apos; products and services, or for indirect or consequential losses. Some places don&apos;t allow these limits, so they may not apply to you; nothing here limits rights you have under consumer law.</p>

      <h2>Changes and contact</h2>
      <p>We may update these terms; the date above shows the latest version, and continued use means you accept them. These terms are governed by California law. Questions: <Contact topic="Terms question" />.</p>
    </LegalPage>
  );
}
