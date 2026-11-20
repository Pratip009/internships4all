"use client";

import { useTransition } from "react";
import { Check, CheckCheck, Trash2, Circle } from "lucide-react";
import { setNotificationReadAction, deleteNotificationAction, markAllNotificationsReadAction } from "@/lib/actions/shared";
import { Button } from "@/components/ui/button";

export function NotificationActions({ id, read }: { id: string; read: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex shrink-0 gap-0.5">
      <button type="button" disabled={pending} onClick={() => start(() => setNotificationReadAction(id, !read))} aria-label={read ? "Mark as unread" : "Mark as read"} title={read ? "Mark as unread" : "Mark as read"} className="rounded-field p-1.5 text-ink-muted hover:bg-paper-sunk hover:text-ink">
        {read ? <Circle size={16} /> : <Check size={16} />}
      </button>
      <button type="button" disabled={pending} onClick={() => start(() => deleteNotificationAction(id))} aria-label="Delete notification" title="Delete" className="rounded-field p-1.5 text-ink-muted hover:bg-rose-soft hover:text-rose">
        <Trash2 size={16} />
      </button>
    </div>
  );
}

export function MarkAllRead() {
  const [pending, start] = useTransition();
  return (
    <Button variant="outline" size="sm" disabled={pending} onClick={() => start(() => markAllNotificationsReadAction())}>
      <CheckCheck size={16} /> Mark all as read
    </Button>
  );
}
