"use client";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button, Card, PageHeader, Progress } from "@/components/ui/primitives";
import { StatusBadge } from "@/components/app/common";
import * as D from "@/lib/demo/dataset";
import { asset } from "@/lib/asset";

export default function MyProjects() {
  const p = D.projects[0];
  return (
    <>
      <PageHeader title="My Projects" description="Home Plus: up to 5 active projects." actions={<Button asChild><Link href="/home/projects/new"><Plus /> New project</Link></Button>} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Link href="/home" className="group rounded-bb">
          <Card className="overflow-hidden transition-colors group-hover:border-secondary">
            <div className="relative aspect-[800/520]"><Image src={asset("/demo/designs/classic-shaker.svg")} alt="" fill className="object-cover" unoptimized /></div>
            <div className="p-4"><div className="flex items-center justify-between"><p className="font-semibold">{p.title}</p><StatusBadge status={p.status} /></div>
              <p className="text-xs text-muted">{p.address}, {p.city}</p><Progress value={p.percentComplete} className="mt-3" label="Progress" /></div>
          </Card>
        </Link>
        <Link href="/home/projects/new" className="flex min-h-56 flex-col items-center justify-center gap-2 rounded-bb border-2 border-dashed border-line text-sm text-muted hover:border-secondary hover:text-ink"><Plus className="size-6" />Start a new project</Link>
      </div>
    </>
  );
}
