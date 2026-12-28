"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { initials } from "@/lib/utils";
import { LayoutDashboard, LogOut, Settings, UserRound } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { signOutAction } from "@/lib/actions/auth";

export function UserMenu({ name, email, image, role }: { name: string; email: string; image?: string | null; role: string | null }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const item = "flex w-full items-center gap-2.5 rounded-field px-3 py-2 text-[15px] text-ink hover:bg-paper-sunk";
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`${initials(name)} Account menu`} className="rounded-full ring-offset-2 ring-offset-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky">
        <Avatar src={image} name={name} size={36} />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-64 animate-pop rounded-panel border border-line bg-paper-raised p-2 shadow-lift">
          <div className="px-3 pb-2 pt-1.5">
            <p className="truncate font-semibold text-ink">{name}</p>
            <p className="truncate text-sm text-ink-muted">{email}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <Link href="/dashboard" className={item} onClick={() => setOpen(false)}>
            <LayoutDashboard size={17} /> Dashboard
          </Link>
          {role === "student" && (
            <Link href="/student/profile" className={item} onClick={() => setOpen(false)}>
              <UserRound size={17} /> My profile
            </Link>
          )}
          <Link href="/settings" className={item} onClick={() => setOpen(false)}>
            <Settings size={17} /> Account settings
          </Link>
          <div className="my-1 h-px bg-line" />
          <form action={signOutAction}>
            <button type="submit" className={item}>
              <LogOut size={17} /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
