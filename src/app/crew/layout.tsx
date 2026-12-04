"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { AlertTriangle, CloudOff, ListChecks, Menu, MessageCircle, Sun, CheckCircle2 } from "lucide-react";
import { DemoProvider, useDemo } from "@/lib/demo/store";
import { DemoBar } from "@/components/shell/demo-bar";
import { Bro } from "@/components/brand/bro";
import { userById } from "@/lib/demo/selectors";
import { cn } from "@/lib/utils";
import { useOnline } from "@/lib/use-online";
import { NotificationBell } from "@/components/shell/notification-bell";
import { asset } from "@/lib/asset";

const TABS = [
  { href: "/crew", label: "Today", icon: Sun },
  { href: "/crew/tasks", label: "Tasks", icon: ListChecks },
  { href: "/crew/report", label: "Report", icon: AlertTriangle },
  { href: "/crew/messages", label: "Chat", icon: MessageCircle },
  { href: "/crew/more", label: "More", icon: Menu },
];

function CrewShell({ children }: { children: ReactNode }) {
  const { state } = useDemo();
  const pathname = usePathname();
  const online = useOnline();
  const me = userById(state.crewUserId)!;
  const pending = state.outbox.filter((o) => o.status === "queued").length;
  const conflicts = state.outbox.filter((o) => o.status === "conflict").length;

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register(asset("/sw.js"), { scope: asset("/") }).catch(() => {});
    const link = document.createElement("link");
    link.rel = "manifest"; link.href = asset("/crew.webmanifest");
    document.head.appendChild(link);
    return () => { link.remove(); };
  }, []);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-bg shadow-[0_0_0_1px_var(--bb-border)]">
      <DemoBar compact />
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-surface px-4 py-2.5">
        <Bro variant="head" className="h-8 w-auto" title="" aria-hidden />
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{me.fullName}</p><p className="truncate text-xs text-muted">{me.title} · Oak &amp; Anchor</p></div>
        <NotificationBell userId={state.crewUserId} />
        {!online ? <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-1 text-xs font-medium text-warning"><CloudOff className="size-3.5" /> Offline{pending ? ` · ${pending}` : ""}</span>
          : conflicts ? <span className="rounded-full bg-danger-soft px-2 py-1 text-xs font-medium text-danger">{conflicts} conflict{conflicts > 1 ? "s" : ""}</span>
          : pending ? <span className="rounded-full bg-info-soft px-2 py-1 text-xs font-medium text-info">Syncing {pending}…</span>
          : <span className="inline-flex items-center gap-1 text-xs text-success"><CheckCircle2 className="size-3.5" /> Synced</span>}
      </header>
      {!online && <p role="status" className="bg-warning-soft px-4 py-2 text-xs text-warning">You&apos;re offline. Clock events, photos and reports are saved on this device and marked “not synced” until you reconnect.</p>}
      <main id="main" className="flex-1 px-4 pb-24 pt-4">{children}</main>
      <nav aria-label="Crew" className="fixed inset-x-0 bottom-0 z-30 mx-auto grid max-w-md grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        {TABS.map((t) => { const active = t.href === "/crew" ? pathname === "/crew" : pathname.startsWith(t.href); return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined} className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium", active ? "text-primary" : "text-muted")}>
            <t.icon className="size-6" aria-hidden />{t.label}
          </Link>); })}
      </nav>
    </div>
  );
}

export default function CrewLayout({ children }: { children: ReactNode }) {
  return <DemoProvider persona="crew"><CrewShell>{children}</CrewShell></DemoProvider>;
}
