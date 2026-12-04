"use client";
import { CloudOff, AlertTriangle, Trash2 } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import { useDemo } from "@/lib/demo/store";
import { formatTime } from "@/lib/utils";

/** Unsynced crew actions captured offline. Conflicts must be resolved by a person; nothing is overwritten silently. */
export function OutboxPanel() {
  const { state, dispatch } = useDemo();
  if (!state.outbox.length) return null;
  const queued = state.outbox.filter((o) => o.status === "queued");
  const conflicts = state.outbox.filter((o) => o.status === "conflict");
  return (
    <Card className="border-warning/40 p-4" aria-live="polite">
      {queued.length > 0 && (<>
        <p className="flex items-center gap-2 text-sm font-semibold text-warning"><CloudOff className="size-4" /> {queued.length} change{queued.length > 1 ? "s" : ""} not synced</p>
        <ul className="mt-2 space-y-1 text-sm">{queued.map((o) => <li key={o.id} className="flex justify-between"><span>{o.label}</span><span className="tabular text-muted">{formatTime(o.recordedAt)}</span></li>)}</ul>
        <p className="mt-2 text-xs text-muted">Saved on this device. They sync automatically when you&apos;re back online, keeping the times they happened.</p>
      </>)}
      {conflicts.length > 0 && (<>
        <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-danger"><AlertTriangle className="size-4" /> {conflicts.length} couldn&apos;t be applied</p>
        <ul className="mt-2 space-y-2 text-sm">{conflicts.map((o) => (
          <li key={o.id} className="rounded-bb bg-danger-soft p-2">
            <p className="font-medium">{o.label} · {formatTime(o.recordedAt)}</p><p className="text-xs text-danger">{o.error}</p>
            <Button size="sm" variant="secondary" className="mt-2" onClick={() => dispatch({ type: "outbox_discard", id: o.id })}><Trash2 /> Discard</Button>
          </li>))}</ul>
        <p className="mt-2 text-xs text-muted">The server&apos;s version was kept. Tell your supervisor if a time needs fixing, or request a correction.</p>
      </>)}
    </Card>
  );
}
