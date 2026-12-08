import Link from "next/link";
import type { Metadata } from "next";
import { Contact, LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Page() {
  return (
    <LegalPage title="Privacy Policy">
      <p>BidBro helps you plan a home renovation: you can see your room redesigned with AI, get a materials price list and find local pros. This policy explains what happens to your information. The short version: your projects stay on your device, we don&apos;t use cookies, analytics, ads or session recording, and we don&apos;t sell or share your personal information.</p>

      <h2>What stays on your device</h2>
      <p>Projects you create, including descriptions, photos, AI redesigns and price lists, are saved only in your browser on this device (local storage and IndexedDB). BidBro doesn&apos;t have accounts for homeowners and doesn&apos;t keep copies of your projects on its servers. Clearing your browser data or using <em>Delete project</em> removes them. Looks you pick in the Design lab are saved the same way.</p>

      <h2>What leaves your device, and only when you ask</h2>
      <p>When you use an AI feature, your browser sends what that feature needs to BidBro&apos;s server on Google Cloud (United States), which passes it to Google&apos;s Gemini API and sends back the result:</p>
      <ul>
        <li><strong>Redesign:</strong> the photo you chose, the style and your description. Photos are resized and re-encoded first, which removes hidden metadata such as GPS location.</li>
        <li><strong>Price list:</strong> your description, project type, style, finish level, room size and ZIP code. Gemini uses Google Search to find retailer listings.</li>
        <li><strong>Find pros:</strong> what you&apos;re looking for and the Bay Area city you picked. We use the city&apos;s center, not your location.</li>
        <li><strong>Voice:</strong> in most browsers, speech-to-text is done by your browser&apos;s own service (for example Google in Chrome or Apple in Safari) under that company&apos;s privacy terms. If your browser can&apos;t do it, the recording is sent to our server and transcribed by Gemini, then discarded.</li>
      </ul>
      <p>BidBro&apos;s server doesn&apos;t save this content. Like any web server, Google Cloud records basic request logs (IP address, time, page requested, browser type) that we use for security and debugging and that are deleted automatically, and our server keeps your IP address in memory for up to an hour to enforce usage limits. Google processes Gemini requests under the Gemini API terms and may keep them for a limited time to detect abuse; depending on the service tier, Google may also use them to improve its products. Don&apos;t include information you don&apos;t want processed this way, such as photos showing people, documents or your address.</p>

      <h2>Content from Google</h2>
      <p>Price lists may show Google Search suggestions, and local results link to Google Maps. These are loaded from Google when shown, so Google receives the usual technical information (such as your IP address) under the <a className="text-primary underline" href="https://policies.google.com/privacy" rel="noreferrer">Google Privacy Policy</a>. Retailer and business links take you to sites with their own policies.</p>

      <h2>Businesses</h2>
      <p>Pro and vendor results come from Google Maps at the time you search. For our own outreach to local businesses we keep only Google&apos;s place ID and our contact status, never copies of listings. A business appears on BidBro with its own profile only after it claims it. Businesses can ask us not to contact them or to remove a profile: <Contact topic="Business listing request" />.</p>

      <h2>Selling, sharing and tracking</h2>
      <p>We don&apos;t sell or &ldquo;share&rdquo; personal information as California law defines those terms, we don&apos;t use it for targeted advertising, and we don&apos;t use third-party analytics, tracking pixels or session-recording tools. Google acts as our service provider for hosting and AI processing.</p>

      <h2>Children</h2>
      <p>BidBro is for adults planning home projects and isn&apos;t directed at children. You must be 18 or older to use it. We don&apos;t knowingly collect personal information from children under 13; if you believe a child has sent us information, <Contact topic="Child privacy" /> and we&apos;ll delete anything we hold.</p>

      <h2>Your choices and rights</h2>
      <p>Because your projects live on your device, you control them directly: view, edit or delete them anytime. Depending on where you live (including California and the EU/UK), you may have rights to know, access, correct or delete personal information and to not be discriminated against for using them. To make a request, <Contact topic="Privacy request" />. We&apos;ll respond within the time the law requires.</p>

      <h2>Contractor and crew accounts</h2>
      <p>Accounts for contractors and their crews aren&apos;t open yet. Before they launch, we&apos;ll update this policy to cover account, project, time-tracking and payment data.</p>

      <h2>Changes</h2>
      <p>We&apos;ll post updates here and change the date above. Significant changes will be noted on the home page. See also our <Link className="text-primary underline" href="/legal/terms">Terms of Service</Link>.</p>
    </LegalPage>
  );
}
