"use client";
import { FileText } from "lucide-react";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";
import { Table } from "@/components/app/common";

const DOCS = [
  ["Signed agreement v1 (PDF)", "Contract", "Signed"], ["Change order #1", "Change order", "Pending your approval"], ["Building permit (demo)", "Permit", "On file"],
  ["Cabinet manufacturer warranty", "Warranty", "After install"], ["Countertop care guide", "Warranty", "After install"], ["Lien release — deposit", "Payment", "Received"],
];

export default function Documents() {
  return (
    <>
      <PageHeader title="Documents" description="Agreements, permits and warranties stay available even if your subscription ends." />
      <Card><Table head={["Document", "Type", "Status"]} rows={DOCS.map(([n, t, s]) => [<span key="n" className="flex items-center gap-2"><FileText className="size-4 text-muted" />{n}</span>, t, <Badge key="s">{s}</Badge>])} /></Card>
      <p className="mt-3 text-xs text-muted">Demo: files are placeholders. Production files live in private storage and open through short-lived signed links.</p>
    </>
  );
}
