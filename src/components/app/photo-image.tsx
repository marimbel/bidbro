"use client";
// Renders seeded photos from /public and photos captured in this browser (stored in IndexedDB as "idb:<id>").
import { useEffect, useState } from "react";
import { asset } from "@/lib/asset";
import { getPhoto } from "@/lib/offline/idb";

export function PhotoImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(src.startsWith("idb:") ? null : asset(src));
  useEffect(() => {
    if (!src.startsWith("idb:")) { setUrl(asset(src)); return; }
    let revoke: string | null = null;
    getPhoto(src.slice(4)).then((b) => { if (b) { revoke = URL.createObjectURL(b); setUrl(revoke); } }).catch(() => setUrl(null));
    return () => { if (revoke) URL.revokeObjectURL(revoke); };
  }, [src]);
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt={alt} className={className ?? "absolute inset-0 h-full w-full object-cover"} /> : <div role="img" aria-label={alt} className="absolute inset-0 animate-pulse bg-lightblue/60" />;
}
