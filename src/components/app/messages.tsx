"use client";
import { useState } from "react";
import { Lock, Send, Users } from "lucide-react";
import { Avatar, Badge, Button, Card } from "@/components/ui/primitives";
import { useDemo } from "@/lib/demo/store";
import * as D from "@/lib/demo/dataset";
import { userById } from "@/lib/demo/selectors";
import { cn, formatTime, timeAgo } from "@/lib/utils";

/**
 * Conversation access mirrors can_access_conversation(): callers pass only conversations the persona belongs to.
 * Internal channels are never listed for homeowners.
 */
export function Messages({ userId, compact = false }: { userId: string; compact?: boolean }) {
  const { state, dispatch } = useDemo();
  const convs = D.conversations.filter((c) => (c.members as readonly string[]).includes(userId));
  const [active, setActive] = useState(convs[0]?.id);
  const [text, setText] = useState("");
  const conv = convs.find((c) => c.id === active);
  const thread = state.messages.filter((m) => m.conversationId === active).sort((a, b) => +new Date(a.at) - +new Date(b.at));
  const internal = conv?.kind !== "customer";
  return (
    <Card className={cn("grid overflow-hidden", compact ? "grid-rows-[auto_1fr]" : "md:grid-cols-[280px_1fr]", "min-h-[540px]")}>
      <ul className={cn("border-line", compact ? "flex gap-1 overflow-x-auto border-b p-2" : "border-b md:border-b-0 md:border-r")} aria-label="Conversations">
        {convs.map((c) => {
          const last = state.messages.filter((m) => m.conversationId === c.id).at(-1);
          return (
            <li key={c.id} className={compact ? "shrink-0" : ""}>
              <button onClick={() => setActive(c.id)} aria-current={active === c.id ? "true" : undefined}
                className={cn("w-full px-4 py-3 text-left hover:bg-bg", compact && "rounded-bb px-3 py-1.5 text-sm", active === c.id && "bg-lightblue/60")}>
                <div className="flex items-center gap-1.5 text-sm font-medium">{c.kind === "customer" ? <Users className="size-3.5 text-success" /> : <Lock className="size-3.5 text-muted" />}<span className="truncate">{c.name}</span></div>
                {!compact && last && <p className="mt-0.5 truncate text-xs text-muted">{userById(last.senderId)?.fullName.split(" ")[0]}: {last.body}</p>}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex min-h-0 flex-col">
        {conv && <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
          <p className="text-sm font-semibold">{conv.name}</p>
          {internal ? <Badge><Lock className="size-3" /> Internal — never visible to customers</Badge> : <Badge tone="success">Customer-facing</Badge>}
          <span className="ml-auto text-xs text-muted">{conv.members.length} members</span>
        </div>}
        <ol className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
          {thread.map((m) => { const u = userById(m.senderId)!; const mine = m.senderId === userId; return (
            <li key={m.id} className={cn("flex gap-2.5", mine && "flex-row-reverse")}>
              <Avatar initials={u.initials} tone={u.accountType === "homeowner" ? "gold" : "brand"} className="size-7" />
              <div className={cn("max-w-[75%] rounded-bb px-3 py-2 text-sm", mine ? "bg-primary text-white" : "bg-bg")}>
                <p className={cn("text-[11px]", mine ? "text-white/75" : "text-muted")}>{u.fullName} · <time dateTime={m.at} title={new Date(m.at).toLocaleString()}>{timeAgo(m.at) === "just now" ? formatTime(m.at) : timeAgo(m.at)}</time></p>
                <p className="whitespace-pre-wrap">{m.body}</p>
              </div>
            </li>); })}
        </ol>
        <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); if (!text.trim() || !active) return; dispatch({ type: "message", conversationId: active, senderId: userId, body: text.trim() }); setText(""); }}>
          <label htmlFor="msg" className="sr-only">Message</label>
          <input id="msg" value={text} onChange={(e) => setText(e.target.value)} placeholder={internal ? "Message your team…" : "Message the customer…"} className="h-10 flex-1 rounded-bb border border-line px-3 text-sm" maxLength={8000} />
          <Button type="submit" size="icon" className="h-10 w-10" aria-label="Send" disabled={!text.trim()}><Send /></Button>
        </form>
      </div>
    </Card>
  );
}
