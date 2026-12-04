"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Collapsible from "@radix-ui/react-collapsible";
import { ChevronDown, Menu, X, type LucideIcon } from "lucide-react";
import { BidBroWordmark } from "@/components/brand/bro";
import { cn } from "@/lib/utils";
import { DemoBar } from "./demo-bar";
import { AskBro } from "@/components/ask-bro/ask-bro";
import { NotificationBell } from "./notification-bell";

export type NavItem = { href: string; label: string; icon: LucideIcon; badge?: string | number };
export type NavGroup = { label?: string; items: NavItem[]; collapsible?: boolean };

function NavLinks({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || (href.split("/").length > 2 && pathname.startsWith(href + "/"));
  return (
    <nav aria-label="Main" className="flex flex-col gap-4 px-3 py-3">
      {groups.map((g, gi) => {
        const items = (
          <ul className="flex flex-col gap-0.5">
            {g.items.map((it) => (
              <li key={it.href}>
                <Link href={it.href} onClick={onNavigate} aria-current={isActive(it.href) ? "page" : undefined}
                  className={cn("flex h-8 items-center gap-2.5 rounded-bb px-2.5 text-[13px] text-muted transition-colors hover:bg-lightblue/50 hover:text-ink",
                    isActive(it.href) && "bg-lightblue font-medium text-primary hover:bg-lightblue")}>
                  <it.icon className="size-4 shrink-0" aria-hidden />
                  <span className="truncate">{it.label}</span>
                  {it.badge != null && it.badge !== 0 && <span className="ml-auto rounded-full bg-primary px-1.5 text-[10px] font-semibold leading-4 text-white">{it.badge}</span>}
                </Link>
              </li>
            ))}
          </ul>
        );
        if (!g.label) return <div key={gi}>{items}</div>;
        const open = g.items.some((i) => isActive(i.href)) || !g.collapsible;
        return (
          <Collapsible.Root key={gi} defaultOpen={open || gi < 3}>
            <Collapsible.Trigger className="group flex w-full items-center justify-between px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted hover:text-ink">
              {g.label}
              <ChevronDown className="size-3.5 transition-transform group-data-[state=closed]:-rotate-90" aria-hidden />
            </Collapsible.Trigger>
            <Collapsible.Content>{items}</Collapsible.Content>
          </Collapsible.Root>
        );
      })}
    </nav>
  );
}

export function AppShell({ groups, children, homeHref, contextLabel, user, askBroContext }: {
  groups: NavGroup[]; children: ReactNode; homeHref: string; contextLabel: string;
  user: { id: string; name: string; initials: string; subtitle: string }; askBroContext: "homeowner" | "contractor";
}) {
  const [open, setOpen] = useState(false);
  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b border-line px-4">
        <Link href={homeHref} className="text-ink" aria-label="BidBro home"><BidBroWordmark height={26} /></Link>
        <span className="rounded bg-lightblue px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">{contextLabel}</span>
      </div>
      <div className="flex-1 overflow-y-auto"><NavLinks groups={groups} onNavigate={() => setOpen(false)} /></div>
      <div className="flex items-center gap-2.5 border-t border-line p-3">
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-lightblue text-xs font-semibold text-primary">{user.initials}</span>
        <div className="min-w-0 text-xs"><div className="truncate font-medium text-ink">{user.name}</div><div className="truncate text-muted">{user.subtitle}</div></div>
      </div>
    </div>
  );
  return (
    <div className="flex min-h-dvh flex-col">
      <DemoBar />
      <div className="flex flex-1">
        <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-line bg-surface lg:block">{sidebar}</aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur lg:px-6">
            <Dialog.Root open={open} onOpenChange={setOpen}>
              <Dialog.Trigger className="rounded-bb p-1.5 text-ink hover:bg-bg lg:hidden" aria-label="Open navigation"><Menu className="size-5" /></Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/30" />
                <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-72 bg-surface shadow-xl">
                  <Dialog.Title className="sr-only">Navigation</Dialog.Title>
                  <Dialog.Close className="absolute right-3 top-3.5 rounded p-1 hover:bg-bg" aria-label="Close navigation"><X className="size-4" /></Dialog.Close>
                  {sidebar}
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <div className="lg:hidden"><BidBroWordmark height={22} /></div>
            <div className="ml-auto flex items-center gap-1.5"><NotificationBell userId={user.id} /><AskBro context={askBroContext} /></div>
          </header>
          <main id="main" className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 lg:px-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
