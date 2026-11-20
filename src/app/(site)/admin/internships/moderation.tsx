"use client";

import { useActionState } from "react";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { useActionToast } from "@/components/ui/use-action-toast";
import { moderateInternshipAction, toggleFeaturedInternshipAction, adminDeleteInternshipAction, adminUpdateInternshipAction } from "@/lib/actions/admin";

export function ModerationButtons({ id, status, featured, compact }: { id: string; status: string; featured: boolean; compact?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {(status === "pending" || status === "rejected") && (
        <ConfirmAction action={() => moderateInternshipAction(id, "published")} variant="primary">
          Approve
        </ConfirmAction>
      )}
      {status === "pending" && (
        <ConfirmAction action={(r) => moderateInternshipAction(id, "rejected", r)} confirm={{ title: "Reject listing", reasonLabel: "What should the employer change?", reasonRequired: true, confirmLabel: "Reject" }}>
          Reject
        </ConfirmAction>
      )}
      {status === "published" && (
        <>
          <ConfirmAction action={() => toggleFeaturedInternshipAction(id)}>{featured ? "Unfeature" : "Feature"}</ConfirmAction>
          <ConfirmAction action={(r) => moderateInternshipAction(id, "closed", r)} confirm={{ title: "Take this listing down?", reasonLabel: "Reason (sent to the employer)", reasonRequired: true, confirmLabel: "Remove listing", danger: true }}>
            Remove
          </ConfirmAction>
        </>
      )}
      {!compact && (
        <ConfirmAction
          action={() => adminDeleteInternshipAction(id)}
          variant="danger"
          confirm={{ title: "Delete listing?", body: "If it has applications it will be closed and hidden instead, so students keep their history.", confirmLabel: "Delete", danger: true }}
        >
          Delete
        </ConfirmAction>
      )}
    </div>
  );
}

type V = { title: string; summary: string; description: string; category: string; location: string; deadline: string };
export function AdminInternshipForm({ id, v }: { id: string; v: V }) {
  const [state, action] = useActionState(adminUpdateInternshipAction.bind(null, id), {});
  useActionToast(state);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Input name="title" label="Title" defaultValue={v.title} required error={fe.title} wrapperClassName="sm:col-span-2" />
      <Input name="summary" label="Summary" defaultValue={v.summary} wrapperClassName="sm:col-span-2" />
      <Textarea name="description" label="Description" defaultValue={v.description} rows={8} error={fe.description} wrapperClassName="sm:col-span-2" />
      <Input name="category" label="Field" defaultValue={v.category} />
      <Input name="location" label="Location" defaultValue={v.location} />
      <Input name="deadline" type="date" label="Deadline" defaultValue={v.deadline} error={fe.deadline} />
      <div className="sm:col-span-2">
        <SubmitButton variant="dark" pendingText="Saving…">
          Save changes
        </SubmitButton>
      </div>
    </form>
  );
}
