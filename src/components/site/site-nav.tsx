"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [["/inspiration", "Inspiration"], ["/start", "Start a project"], ["/pros", "Find local pros"], ["/for-pros", "For pros"]] as const;

export function SiteNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="hidden gap-5 text-sm md:flex">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined} className={cn("text-muted hover:text-ink", path.startsWith(href) && "font-medium text-ink")}>{label}</Link>
      ))}
    </nav>
  );
}
