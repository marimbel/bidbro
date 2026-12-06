"use client";
import { useState } from "react";
export function CopyHex({ hex }: { hex: string }) {
  const [done, setDone] = useState(false);
  return <button onClick={() => { navigator.clipboard?.writeText(hex); setDone(true); setTimeout(() => setDone(false), 1200); }}
    className="font-mono text-xs text-muted hover:text-ink" aria-label={`Copy ${hex}`}>{done ? "Copied" : hex}</button>;
}
