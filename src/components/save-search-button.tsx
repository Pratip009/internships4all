"use client";

import { useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { BellPlus } from "lucide-react";
import { toast } from "sonner";
import { saveSearchAction } from "@/lib/actions/alerts";

export function SaveSearchButton() {
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const params = new URLSearchParams(sp.toString());
  params.delete("page");
  params.delete("sort");
  const query = params.toString();
  if (!query) return null;
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await saveSearchAction(query);
          if (r.error) toast.error(r.error);
          else toast.success(r.message ?? "Alert created.", { action: { label: "Manage", onClick: () => (window.location.href = "/student/alerts") } });
        })
      }
      className="inline-flex h-9 items-center gap-1.5 rounded-field border border-line bg-paper-raised px-3 text-sm font-semibold hover:border-ink/40 disabled:opacity-60"
    >
      <BellPlus size={15} /> Alert me
    </button>
  );
}
