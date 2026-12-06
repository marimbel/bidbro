import Link from "next/link";
import { cn } from "@/lib/utils";

export function InspirationTabs({ active }: { active: "styles" | "palettes" }) {
  return (
    <nav aria-label="Inspiration" className="mb-6 inline-flex rounded-bb bg-lightblue/60 p-1">
      {([["styles", "/inspiration", "Design styles"], ["palettes", "/inspiration/palettes", "Color palettes"]] as const).map(([k, href, label]) => (
        <Link key={k} href={href} aria-current={active === k ? "page" : undefined}
          className={cn("rounded-[6px] px-4 py-1.5 text-sm", active === k ? "bg-surface font-medium text-ink shadow-[var(--bb-shadow)]" : "text-ink/80 hover:text-ink")}>{label}</Link>
      ))}
    </nav>
  );
}
