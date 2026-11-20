"use client";

import { ConfirmAction } from "@/components/ui/confirm-action";
import { withdrawAction } from "@/lib/actions/student";

export function WithdrawButton({ applicationId }: { applicationId: string }) {
  return (
    <ConfirmAction
      action={() => withdrawAction(applicationId)}
      variant="ghost"
      className="text-rose"
      confirm={{
        title: "Withdraw this application?",
        body: "The employer will be told you've withdrawn. You can't re-apply to the same listing.",
        confirmLabel: "Withdraw application",
        danger: true,
      }}
    >
      Withdraw application
    </ConfirmAction>
  );
}
