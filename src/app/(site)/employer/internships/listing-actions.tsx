"use client";

import Link from "next/link";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { setInternshipStatusAction, deleteInternshipAction } from "@/lib/actions/employer";

export function ListingActions({ id, status, slug }: { id: string; status: string; slug: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Link href={`/employer/internships/${id}/edit`} className="rounded-field px-3 py-1.5 text-sm font-semibold hover:bg-paper-sunk">
        Edit
      </Link>
      <Link href={`/internships/${slug}`} className="rounded-field px-3 py-1.5 text-sm font-semibold hover:bg-paper-sunk">
        View
      </Link>
      {status === "published" && (
        <ConfirmAction action={() => setInternshipStatusAction(id, "closed")} variant="ghost" confirm={{ title: "Close this listing?", body: "It stops taking applications. Existing applicants stay in your pipeline.", confirmLabel: "Close listing" }}>
          Close
        </ConfirmAction>
      )}
      {status === "closed" && (
        <ConfirmAction action={() => setInternshipStatusAction(id, "published")} variant="ghost">
          Reopen
        </ConfirmAction>
      )}
      {status === "draft" && (
        <ConfirmAction action={() => setInternshipStatusAction(id, "published")} variant="ghost">
          Publish
        </ConfirmAction>
      )}
      <ConfirmAction
        action={() => deleteInternshipAction(id)}
        variant="ghost"
        className="text-rose"
        confirm={{ title: "Delete this listing?", body: "If anyone has applied, we'll close it instead so you keep their applications.", confirmLabel: "Delete", danger: true }}
      >
        Delete
      </ConfirmAction>
    </div>
  );
}
