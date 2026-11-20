"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Bell, BellRing, Bookmark, Briefcase, Building2, CalendarClock, FileText, Flag, GraduationCap, Inbox, LayoutDashboard,
  Search, Send, Settings, SlidersHorizontal, Tags, UserRound, Users, type LucideIcon,
} from "lucide-react";

const ICONS = {
  Bell, BellRing, Bookmark, Briefcase, Building2, CalendarClock, FileText, Flag, GraduationCap, Inbox, LayoutDashboard,
  Search, Send, Settings, SlidersHorizontal, Tags, UserRound, Users,
} satisfies Record<string, LucideIcon>;
import { cn } from "@/lib/utils";

export type DashNavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number; exact?: boolean };

export function DashShell({ nav, title, children }: { nav: DashNavItem[]; title: string; children: ReactNode }) {
  const pathname = usePathname();
  const isActive = (i: DashNavItem) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(i.href + "/"));
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      {/* Mobile: horizontal scrolling tabs */}
      <nav className="-mx-4 mb-2 flex gap-1 overflow-x-auto border-b border-line px-4 py-2 lg:hidden" aria-label={title}>
        {nav.map((i) => (
          <Link key={i.href} href={i.href} aria-current={isActive(i) ? "page" : undefined} className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium", isActive(i) ? "bg-ink text-white" : "text-ink-soft hover:bg-paper-sunk")}>
            {i.label}
            {!!i.badge && <span className="rounded-full bg-marigold px-1.5 text-[11px] font-bold text-ink">{i.badge}</span>}
          </Link>
        ))}
      </nav>
      <div className="flex gap-10 py-6 lg:py-10">
        <aside className="sticky top-24 hidden h-fit w-56 shrink-0 lg:block">
          <p className="mb-3 px-3 font-display text-sm font-semibold text-ink-muted">{title}</p>
          <nav className="space-y-0.5" aria-label={title}>
            {nav.map((i) => {
              const Icon = ICONS[i.icon];
              const active = isActive(i);
              return (
                <Link
                  key={i.href}
                  href={i.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex items-center gap-3 rounded-field px-3 py-2.5 text-[15px] font-medium transition-colors", active ? "bg-ink text-white" : "text-ink-soft hover:bg-paper-sunk hover:text-ink")}
                >
                  <Icon size={18} className={active ? "text-marigold" : ""} />
                  <span className="flex-1">{i.label}</span>
                  {!!i.badge && <span className={cn("rounded-full px-1.5 text-[11px] font-bold", active ? "bg-marigold text-ink" : "bg-marigold-soft text-[#7A5B00]")}>{i.badge}</span>}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-[28px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
