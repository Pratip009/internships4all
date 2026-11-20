"use client";

import { useActionState } from "react";
import { adminUpdateStudentAction } from "@/lib/actions/admin";
import { Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { useActionToast } from "@/components/ui/use-action-toast";

export function StudentEditForm({ id, v }: { id: string; v: { name: string; headline: string; phone: string; location: string; college: string } }) {
  const [state, action] = useActionState(adminUpdateStudentAction.bind(null, id), {});
  useActionToast(state);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Input name="name" label="Name" defaultValue={v.name} required error={fe.name} />
      <Input name="headline" label="Headline" defaultValue={v.headline} />
      <Input name="phone" label="Phone" defaultValue={v.phone} />
      <Input name="location" label="Location" defaultValue={v.location} />
      <Input name="college" label="College" defaultValue={v.college} wrapperClassName="sm:col-span-2" />
      <div>
        <SubmitButton variant="dark" pendingText="Saving…">
          Save changes
        </SubmitButton>
      </div>
    </form>
  );
}
