"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, Camera, CheckCircle2, ClipboardList, FileSignature, Flag, LogIn, LogOut, Milestone, Package, ScrollText, type LucideIcon } from "lucide-react";
import { Badge, Card, type Tone } from "@/components/ui/primitives";
import { Bro } from "@/components/brand/bro";
import { cn, timeAgo, titleCase } from "@/lib/utils";
import { userById } from "@/lib/demo/selectors";
import type { Activity } from "@/lib/demo/state";

export function StatTile({ label, value, sub, href, tone, icon: Icon }: { label: string; value: ReactNode; sub?: ReactNode; href: string; tone?: "danger" | "warning" | "success"; icon?: LucideIcon }) {
  return (
    <Link href={href} className="group block rounded-bb">
      <Card className="h-full p-4 transition-colors group-hover:border-secondary">
        <div className="flex items-center justify-between text-xs text-muted">{label}{Icon && <Icon className="size-4" aria-hidden />}</div>
        <div className={cn("mt-1.5 text-2xl font-semibold tabular tracking-tight", tone === "danger" && "text-danger", tone === "warning" && "text-warning", tone === "success" && "text-success")}>{value}</div>
        {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
      </Card>
    </Link>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  open: "danger", assigned: "info", in_progress: "info", blocked: "danger", awaiting_review: "warning", resolved: "success", closed: "neutral",
  todo: "neutral", done: "success", proposed: "warning", approved: "success", rejected: "danger", draft: "neutral", published: "success", sent: "info",
  paid: "success", overdue: "danger", on_track: "success", at_risk: "warning", off_track: "danger", scheduled: "info", estimating: "neutral",
  submitted: "info", accepted: "success", declined: "neutral", signed: "success", low: "neutral", medium: "warning", high: "danger", critical: "danger",
  available: "success", maintenance: "warning", ordered: "info", won: "success", lost: "neutral",
};
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Badge tone={STATUS_TONE[status] ?? "neutral"} dot>{label ?? titleCase(status)}</Badge>;
}

const ACT_ICON: Record<string, LucideIcon> = { arrival: LogIn, departure: LogOut, task_completed: CheckCircle2, photo: Camera, issue_opened: AlertTriangle, issue_resolved: CheckCircle2,
  change_order: FileSignature, daily_report: ScrollText, milestone: Milestone, decision_approved: Flag, delivery: Package, contract: FileSignature };

export function ActivityFeed({ items, limit = 12, showVisibility = true }: { items: Activity[]; limit?: number; showVisibility?: boolean }) {
  if (!items.length) return <EmptyState title="No activity yet" />;
  return (
    <ol className="space-y-3" aria-label="Project activity">
      {items.slice(0, limit).map((a) => {
        const Icon = ACT_ICON[a.kind] ?? ClipboardList;
        return (
          <li key={a.id} className="flex gap-3 text-sm">
            <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-lightblue text-primary"><Icon className="size-3.5" aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <p className="text-ink">{a.title}</p>
              <p className="text-xs text-muted">{userById(a.actor)?.fullName} · {timeAgo(a.at)}
                {showVisibility && <span className={cn("ml-2", a.customerVisible ? "text-success" : "text-muted")}>{a.customerVisible ? "Customer-visible" : "Internal"}</span>}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center py-8 text-center">
      <Bro variant="head" mood="neutral" className="h-14 w-auto opacity-80" title="" aria-hidden />
      <p className="mt-2 text-sm font-medium">{title}</p>
      {body && <p className="mt-1 max-w-xs text-xs text-muted">{body}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Table({ head, rows, empty = "Nothing here yet", caption }: { head: ReactNode[]; rows: ReactNode[][]; empty?: string; caption?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead><tr className="border-b border-line text-left text-xs text-muted">{head.map((h, i) => <th key={i} scope="col" className="whitespace-nowrap px-4 py-2 font-medium">{h}</th>)}</tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={head.length} className="px-4 py-6 text-center text-muted">{empty}</td></tr>}
          {rows.map((r, i) => <tr key={i} className="border-b border-line last:border-0 hover:bg-bg/60">{r.map((c, j) => <td key={j} className="px-4 py-2.5 align-middle">{c}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

export function PhaseNote({ phase, children }: { phase: number; children: ReactNode }) {
  return <p className="mt-3 rounded-bb border border-dashed border-line bg-bg px-3 py-2 text-xs text-muted"><span className="font-semibold text-ink">Planned — Phase {phase}:</span> {children}</p>;
}
