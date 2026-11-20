import type { Metadata } from "next";
import Link from "next/link";
import { format, isToday, isYesterday } from "date-fns";
import { requireUser } from "@/lib/session";
import { Notification } from "@/lib/models";
import { EmptyState } from "@/components/ui/empty";
import { Pagination } from "@/components/ui/pagination";
import { NotificationActions, MarkAllRead } from "./actions";
import { cn, toInt } from "@/lib/utils";
import { Bell } from "lucide-react";

export const metadata: Metadata = { title: "Notifications" };

export default async function Notifications({ searchParams }: { searchParams: Promise<{ filter?: string; page?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const page = toInt(sp.page, 1);
  const filter = { user: user.id, ...(sp.filter === "unread" && { read: false }) };
  const [items, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * 30).limit(30).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: user.id, read: false }),
  ]);
  const groups = new Map<string, typeof items>();
  for (const n of items) {
    const k = isToday(n.createdAt) ? "Today" : isYesterday(n.createdAt) ? "Yesterday" : format(n.createdAt, "d MMMM yyyy");
    groups.set(k, [...(groups.get(k) ?? []), n]);
  }
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-[-0.02em]">Notifications</h1>
          <p className="mt-1 text-ink-muted">{unread ? `${unread} unread` : "You're all caught up."}</p>
        </div>
        {unread > 0 && <MarkAllRead />}
      </div>
      <nav className="mb-6 flex gap-1">
        {[["", "All"], ["unread", "Unread"]].map(([k, l]) => (
          <Link key={k} href={k ? `?filter=${k}` : "?"} className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium", (sp.filter ?? "") === k ? "bg-ink text-white" : "text-ink-soft hover:bg-paper-sunk")}>
            {l}
          </Link>
        ))}
      </nav>
      {items.length ? (
        <div className="space-y-8">
          {[...groups.entries()].map(([day, list]) => (
            <section key={day}>
              <h2 className="mb-2 text-sm font-semibold text-ink-muted">{day}</h2>
              <ul className="divide-y divide-line rounded-panel border border-line bg-paper-raised">
                {list.map((n) => (
                  <li key={String(n._id)} className={cn("flex items-start gap-3 px-4 py-3.5", !n.read && "bg-marigold-soft/30")}>
                    <span className={cn("mt-2 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-marigold")} />
                    <div className="min-w-0 flex-1">
                      {n.link ? (
                        <Link href={n.link} className="font-medium hover:underline">
                          {n.title}
                        </Link>
                      ) : (
                        <p className="font-medium">{n.title}</p>
                      )}
                      {n.body && <p className="mt-0.5 text-sm text-ink-muted">{n.body}</p>}
                      <p className="mt-1 text-xs text-ink-muted">{format(n.createdAt, "h:mm a")}</p>
                    </div>
                    <NotificationActions id={String(n._id)} read={n.read} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Bell size={28} />} title={sp.filter === "unread" ? "No unread notifications" : "No notifications yet"} body="Application updates, messages and new matches will show up here." />
      )}
      <Pagination page={page} pages={Math.ceil(total / 30)} basePath="/notifications" params={sp} />
    </main>
  );
}
