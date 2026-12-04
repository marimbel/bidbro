"use client";
import { Check } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { useDemo } from "@/lib/demo/store";
import { cn, formatDate } from "@/lib/utils";

export default function CrewTasks() {
  const { state, dispatch } = useDemo();
  const mine = state.tasks.filter((t) => t.assignedTo === state.crewUserId).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="space-y-3">
      <h1 className="text-lg font-semibold">My tasks</h1>
      {mine.map((t) => (
        <Card key={t.id} className="p-4">
          <div className="flex items-start gap-3">
            <button aria-label={t.status === "done" ? `Mark ${t.title} not done` : `Complete ${t.title}`} disabled={t.status === "blocked"}
              onClick={() => dispatch({ type: "task_status", taskId: t.id, status: t.status === "done" ? "in_progress" : "done", actorId: state.crewUserId })}
              className={cn("flex size-11 shrink-0 items-center justify-center rounded-full border-2 disabled:opacity-40", t.status === "done" ? "border-success bg-success text-white" : "border-line")}>{t.status === "done" && <Check className="size-6" />}</button>
            <div className="min-w-0 flex-1">
              <p className={cn("font-medium", t.status === "done" && "text-muted line-through")}>{t.title}</p>
              <p className="text-xs text-muted">{formatDate(t.date + "T12:00:00", { weekday: "short", month: "short", day: "numeric" })} · {t.phase} · {t.hours}h</p>
              {t.instructions && <p className="mt-2 rounded-bb bg-bg p-2 text-sm">{t.instructions}</p>}
            </div>
            {t.status === "blocked" && <Badge tone="danger">Blocked</Badge>}
          </div>
        </Card>
      ))}
    </div>
  );
}
