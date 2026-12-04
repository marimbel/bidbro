"use client";
import Image from "next/image";
import { useState } from "react";
import { asset } from "@/lib/asset";

export function BeforeAfter({ before, after, beforeLabel = "Before", afterLabel = "After", className }: { before: string; after: string; beforeLabel?: string; afterLabel?: string; className?: string }) {
  const [pos, setPos] = useState(52);
  return (
    <div className={`relative aspect-[800/520] w-full select-none overflow-hidden rounded-bb border border-line bg-surface ${className ?? ""}`}>
      <Image src={asset(after)} alt={afterLabel} fill className="object-cover" unoptimized priority />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <Image src={asset(before)} alt={beforeLabel} fill className="object-cover" unoptimized />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(32,44,57,.25)]" style={{ left: `${pos}%` }}>
        <div className="absolute top-1/2 left-1/2 flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-xs font-semibold text-primary shadow">⇆</div>
      </div>
      <span className="absolute left-3 top-3 rounded bg-ink/70 px-2 py-0.5 text-xs font-medium text-white">{beforeLabel}</span>
      <span className="absolute right-3 top-3 rounded bg-primary/90 px-2 py-0.5 text-xs font-medium text-white">{afterLabel}</span>
      <label className="sr-only" htmlFor="ba-range">Compare before and after</label>
      <input id="ba-range" type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
    </div>
  );
}
