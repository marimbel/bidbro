"use client";
import type { ReactNode } from "react";
import { BarChart3, Boxes, Briefcase, CalendarDays, ClipboardList, Clock, FileSignature, FileText, Gauge, Hammer, Kanban, Megaphone, MessagesSquare, Package,
  Receipt, ScrollText, Settings, AlertTriangle, Target, Users, Wallet, HardHat } from "lucide-react";
import { AppShell, type NavGroup } from "@/components/shell/app-shell";
import { DemoProvider, useDemo } from "@/lib/demo/store";
import { openIssues, pendingCOs } from "@/lib/demo/selectors";
import { U, marketplaceLeads } from "@/lib/demo/dataset";

function Shell({ children }: { children: ReactNode }) {
  const { state } = useDemo();
  const groups: NavGroup[] = [
    { items: [{ href: "/pro", label: "Overview", icon: Gauge }, { href: "/pro/messages", label: "Messages", icon: MessagesSquare, badge: 2 }] },
    { label: "Sales", collapsible: true, items: [
      { href: "/pro/leads", label: "Leads", icon: Target, badge: marketplaceLeads.length },
      { href: "/pro/customers", label: "Customers", icon: Users },
      { href: "/pro/pipeline", label: "Sales Pipeline", icon: Kanban },
      { href: "/pro/estimates", label: "Estimates", icon: FileText },
      { href: "/pro/promotions", label: "Promotions", icon: Megaphone },
    ] },
    { label: "Operations", collapsible: true, items: [
      { href: "/pro/projects", label: "Projects", icon: Briefcase },
      { href: "/pro/schedule", label: "Schedule", icon: CalendarDays },
      { href: "/pro/crew", label: "Crew", icon: HardHat },
      { href: "/pro/time", label: "Time Tracking", icon: Clock },
      { href: "/pro/reports", label: "Daily Reports", icon: ScrollText },
      { href: "/pro/issues", label: "Issues", icon: AlertTriangle, badge: openIssues(state).length },
    ] },
    { label: "Supply", collapsible: true, items: [
      { href: "/pro/materials", label: "Materials", icon: Package },
      { href: "/pro/equipment", label: "Equipment", icon: Hammer },
    ] },
    { label: "Money & agreements", collapsible: true, items: [
      { href: "/pro/contracts", label: "Contracts", icon: FileSignature },
      { href: "/pro/change-orders", label: "Change Orders", icon: ClipboardList, badge: pendingCOs(state).length },
      { href: "/pro/invoices", label: "Invoices", icon: Receipt },
      { href: "/pro/expenses", label: "Expenses", icon: Wallet },
      { href: "/pro/analytics", label: "Analytics", icon: BarChart3 },
    ] },
    { items: [{ href: "/pro/settings", label: "Settings", icon: Settings }, { href: "/pro/equipment#inventory", label: "Inventory", icon: Boxes }].slice(0, 1) },
  ];
  return (
    <AppShell groups={groups} homeHref="/pro" contextLabel="Pro" askBroContext="contractor"
      user={{ id: U.priya.id, name: U.priya.fullName, initials: U.priya.initials, subtitle: "Project Manager · Oak & Anchor" }}>
      {children}
    </AppShell>
  );
}

export default function ProLayout({ children }: { children: ReactNode }) {
  return <DemoProvider persona="contractor"><Shell>{children}</Shell></DemoProvider>;
}
