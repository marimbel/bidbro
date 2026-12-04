"use client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { SiteShell } from "@/components/site/site-shell";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { BlobImage } from "@/components/real/blob-image";
import { CATEGORIES, useProjects } from "@/lib/real/projects";
import { styleBySlug } from "@/lib/real/styles";
import { timeAgo } from "@/lib/utils";

export default function Projects() {
  const projects = useProjects();
  return (
    <SiteShell>
      <div className="mb-6 flex items-end justify-between gap-3">
        <div><h1 className="text-2xl font-semibold tracking-tight">My projects</h1><p className="mt-1 text-sm text-muted">Saved in this browser.</p></div>
        <Button asChild><Link href="/start"><Plus /> New project</Link></Button>
      </div>
      {!projects.length ? (
        <Card className="p-8 text-center"><p className="font-medium">No projects yet</p><p className="mt-1 text-sm text-muted">Start one by talking or typing — it takes a minute.</p>
          <div className="mt-4 flex justify-center gap-2"><Button asChild><Link href="/start">Start a project</Link></Button><Button asChild variant="secondary"><Link href="/inspiration">Get inspired</Link></Button></div></Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{projects.map((p) => {
          const cover = p.renders[0]?.id ?? p.photos[0]?.id;
          return (
            <li key={p.id}><Link href={`/project?id=${p.id}`} className="block overflow-hidden rounded-bb border border-line hover:border-secondary">
              <div className="aspect-[4/3] bg-bg">{cover ? <BlobImage id={cover} alt={p.title} /> : <div className="flex h-full items-center justify-center text-sm text-muted">No photos yet</div>}</div>
              <div className="p-4"><p className="font-semibold">{p.title}</p>
                <div className="mt-1 flex flex-wrap gap-1"><Badge>{CATEGORIES.find((c) => c[0] === p.category)?.[1]}</Badge>{p.style && <Badge tone="brand">{styleBySlug(p.style)?.name}</Badge>}</div>
                <p className="mt-2 text-xs text-muted">{p.renders.length} redesign{p.renders.length === 1 ? "" : "s"} · {p.pricing ? "price list ready" : "no price list yet"} · updated {timeAgo(p.updatedAt)}</p></div>
            </Link></li>);
        })}</ul>
      )}
    </SiteShell>
  );
}
