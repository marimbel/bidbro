"use client";
import { useEffect, useState } from "react";
import { getPhoto } from "@/lib/offline/idb";

/** Object URL for a blob stored in IndexedDB (photos and AI renders). */
export function useBlobUrl(id?: string) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    let u: string | null = null;
    getPhoto(id).then((b) => { if (b) { u = URL.createObjectURL(b); setUrl(u); } });
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [id]);
  return url;
}

export function BlobImage({ id, alt, className }: { id: string; alt: string; className?: string }) {
  const url = useBlobUrl(id);
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt={alt} className={className ?? "h-full w-full object-cover"} /> : <div role="img" aria-label={alt} className="h-full w-full animate-pulse bg-lightblue/60" />;
}

export function Compare({ beforeId, afterId, label }: { beforeId: string; afterId: string; label: string }) {
  const before = useBlobUrl(beforeId), after = useBlobUrl(afterId);
  const [pos, setPos] = useState(50);
  if (!before || !after) return <div className="aspect-[4/3] animate-pulse rounded-bb bg-lightblue/60" />;
  return (
    <div className="relative aspect-[4/3] select-none overflow-hidden rounded-bb border border-line bg-bg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={after} alt={`${label} — AI redesign`} className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={before} alt={`${label} — before`} className="h-full w-full object-cover" />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }} />
      <span className="absolute left-2 top-2 rounded bg-ink/70 px-2 py-0.5 text-xs text-white">Before</span>
      <span className="absolute right-2 top-2 rounded bg-primary/90 px-2 py-0.5 text-xs text-white">AI redesign</span>
      <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label={`Compare before and after: ${label}`} className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
    </div>
  );
}
