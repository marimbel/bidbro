import type { Metadata } from "next";
import { SiteShell } from "@/components/site/site-shell";
import { DesignLab } from "@/components/design/design-lab";

export const metadata: Metadata = { title: "Design lab", description: "Try BidBro's site themes, hero layouts and mascot looks." };

export default function Page() {
  return <SiteShell wide><DesignLab /></SiteShell>;
}
