"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { toggleSaveAction } from "@/lib/actions/student";
import { cn } from "@/lib/utils";

export function SaveButton({ id, saved, signedInStudent, withLabel }: { id: string; saved: boolean; signedInStudent: boolean; withLabel?: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(saved);
  const [, start] = useTransition();
  const router = useRouter();
  const click = () => {
    if (!signedInStudent) {
      toast("Sign in as a student to save internships.", { action: { label: "Sign in", onClick: () => router.push("/login") } });
      return;
    }
    start(async () => {
      setOptimistic(!optimistic);
      const res = await toggleSaveAction(id);
      if (res.error) toast.error(res.error);
      else toast.success(res.saved ? "Saved to your shortlist." : "Removed from saved.");
      router.refresh();
    });
  };
  return (
    <button
      type="button"
      onClick={click}
      aria-pressed={optimistic}
      aria-label={optimistic ? "Remove from saved" : "Save internship"}
      className={cn(
        "inline-flex items-center gap-2 rounded-field p-2 text-sm font-semibold transition-colors",
        optimistic ? "text-ink" : "text-ink-muted hover:bg-paper-sunk hover:text-ink",
        withLabel && "border border-line bg-paper-raised px-3.5",
      )}
    >
      <Bookmark size={19} className={cn(optimistic && "fill-marigold stroke-ink")} />
      {withLabel && (optimistic ? "Saved" : "Save")}
    </button>
  );
}
