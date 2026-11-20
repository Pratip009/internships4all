"use client";

import { useActionState } from "react";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { useActionToast } from "@/components/ui/use-action-toast";
import { verifyCompanyAction, setCompanySuspendedAction, toggleFeaturedCompanyAction, deleteCompanyAction, adminUpdateCompanyAction } from "@/lib/actions/admin";

export function CompanyControls({ id, name, status, suspended, featured }: { id: string; name: string; status: string; suspended: boolean; featured: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      {status !== "approved" && (
        <ConfirmAction action={() => verifyCompanyAction(id, "approved")} variant="primary" confirm={{ title: `Verify ${name}?`, body: "They'll be able to publish internships right away.", confirmLabel: "Verify company" }}>
          Verify
        </ConfirmAction>
      )}
      {status !== "rejected" && (
        <ConfirmAction action={(r) => verifyCompanyAction(id, "rejected", r)} confirm={{ title: "Request changes", reasonLabel: "What should they fix? (sent to the employer)", reasonRequired: true, confirmLabel: "Send request" }}>
          {status === "approved" ? "Revoke verification" : "Request changes"}
        </ConfirmAction>
      )}
      {status === "approved" && <ConfirmAction action={() => toggleFeaturedCompanyAction(id)}>{featured ? "Unfeature" : "Feature on homepage"}</ConfirmAction>}
      {suspended ? (
        <ConfirmAction action={() => setCompanySuspendedAction(id, false)}>Reactivate</ConfirmAction>
      ) : (
        <ConfirmAction action={() => setCompanySuspendedAction(id, true)} confirm={{ title: `Suspend ${name}?`, body: "Their live listings close and the employer account is blocked.", confirmLabel: "Suspend", danger: true }}>
          Suspend
        </ConfirmAction>
      )}
      <ConfirmAction action={() => deleteCompanyAction(id)} variant="danger" confirm={{ title: `Delete ${name}?`, body: "Deletes the company, all its listings and all applications to them. The employer's user account remains.", confirmLabel: "Delete permanently", danger: true }}>
        Delete
      </ConfirmAction>
    </div>
  );
}

type V = { name: string; tagline: string; description: string; website: string; industry: string; size: string; location: string; contactEmail: string; contactPhone: string };
export function CompanyEditForm({ id, v }: { id: string; v: V }) {
  const [state, action] = useActionState(adminUpdateCompanyAction.bind(null, id), {});
  useActionToast(state);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Input name="name" label="Name" defaultValue={v.name} required error={fe.name} />
      <Input name="tagline" label="Tagline" defaultValue={v.tagline} />
      <Textarea name="description" label="Description" defaultValue={v.description} rows={5} wrapperClassName="sm:col-span-2" />
      <Input name="website" label="Website" defaultValue={v.website} error={fe.website} />
      <Input name="industry" label="Industry" defaultValue={v.industry} />
      <Input name="size" label="Size" defaultValue={v.size} />
      <Input name="location" label="Location" defaultValue={v.location} />
      <Input name="contactEmail" label="Contact email" defaultValue={v.contactEmail} />
      <Input name="contactPhone" label="Contact phone" defaultValue={v.contactPhone} />
      <div>
        <SubmitButton variant="dark" pendingText="Saving…">
          Save changes
        </SubmitButton>
      </div>
    </form>
  );
}
