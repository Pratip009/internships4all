"use client";

import { Link2 } from "lucide-react";
import { toast } from "sonner";

export function ShareButton({ title }: { title: string }) {
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* cancelled */
      }
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied.");
  };
  return (
    <button type="button" onClick={share} className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
      <Link2 size={15} /> Share
    </button>
  );
}
