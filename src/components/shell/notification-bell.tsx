"use client";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { Bell, X } from "lucide-react";
import { useDemo } from "@/lib/demo/store";
import { cn, timeAgo } from "@/lib/utils";

export function NotificationBell({ userId }: { userId: string }) {
  const { state, dispatch } = useDemo();
  const mine = state.notifications.filter((n) => n.userId === userId);
  const unread = mine.filter((n) => !n.read).length;
  return (
    <Dialog.Root onOpenChange={(o) => { if (!o && unread) dispatch({ type: "notifications_read", userId }); }}>
      <Dialog.Trigger className="relative rounded-bb p-2 text-ink hover:bg-bg" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
        <Bell className="size-5" />
        {unread > 0 && <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-4 text-white">{unread}</span>}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/10" />
        <Dialog.Content className="fixed right-3 top-16 z-50 max-h-[70vh] w-[min(92vw,380px)] overflow-y-auto rounded-bb border border-line bg-surface shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <Dialog.Title className="text-sm font-semibold">Notifications</Dialog.Title>
            <Dialog.Description className="sr-only">Recent updates for you</Dialog.Description>
            <Dialog.Close className="rounded p-1 hover:bg-bg" aria-label="Close"><X className="size-4" /></Dialog.Close>
          </div>
          <ul className="divide-y divide-line">
            {!mine.length && <li className="px-4 py-6 text-center text-sm text-muted">You&apos;re all caught up.</li>}
            {mine.map((n) => (
              <li key={n.id}>
                <Dialog.Close asChild>
                  <Link href={n.link ?? "#"} className={cn("block px-4 py-3 text-sm hover:bg-bg", !n.read && "bg-lightblue/30")}>
                    <p className="font-medium">{!n.read && <span className="mr-1.5 inline-block size-2 rounded-full bg-primary align-middle" aria-label="unread" />}{n.title}</p>
                    {n.body && <p className="mt-0.5 text-muted">{n.body}</p>}
                    <p className="mt-0.5 text-xs text-muted">{timeAgo(n.at)}</p>
                  </Link>
                </Dialog.Close>
              </li>
            ))}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
