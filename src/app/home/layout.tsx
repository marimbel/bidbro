"use client";
import type { ReactNode } from "react";
import { Calculator, FileSignature, FolderOpen, Home, MessagesSquare, Palette, Settings, Users, LayoutGrid } from "lucide-react";
import { AppShell, type NavGroup } from "@/components/shell/app-shell";
import { DemoProvider, useDemo } from "@/lib/demo/store";
import { U } from "@/lib/demo/dataset";

function Shell({ children }: { children: ReactNode }) {
  const { state } = useDemo();
  const approvals = state.changeOrders.filter((c) => c.status === "proposed" && !c.customerApproved).length
    + state.decisions.filter((d) => d.status === "proposed" && !d.approvedBy.includes("customer")).length;
  const groups: NavGroup[] = [{ items: [
    { href: "/home", label: "Home", icon: Home },
    { href: "/home/projects", label: "My Projects", icon: LayoutGrid },
    { href: "/home/design", label: "Design Studio", icon: Palette },
    { href: "/home/estimates", label: "Estimates", icon: Calculator },
    { href: "/home/contractors", label: "Contractors", icon: Users },
    { href: "/home/messages", label: "Messages", icon: MessagesSquare },
    { href: "/home/agreements", label: "Agreements", icon: FileSignature, badge: approvals },
    { href: "/home/documents", label: "Documents", icon: FolderOpen },
    { href: "/home/settings", label: "Settings", icon: Settings },
  ] }];
  return (
    <AppShell groups={groups} homeHref="/home" contextLabel="Home" askBroContext="homeowner" user={{ id: U.dana.id, name: U.dana.fullName, initials: U.dana.initials, subtitle: "Homeowner · Home Plus" }}>
      {children}
    </AppShell>
  );
}

export default function HomeLayout({ children }: { children: ReactNode }) {
  return <DemoProvider persona="homeowner"><Shell>{children}</Shell></DemoProvider>;
}
