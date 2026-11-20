"use client";

import { ConfirmAction } from "@/components/ui/confirm-action";
import { setUserStatusAction, deleteUserAction } from "@/lib/actions/admin";

export function UserActions({ id, status, name }: { id: string; status: string; name: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {status === "blocked" ? (
        <ConfirmAction action={() => setUserStatusAction(id, "active")}>Unblock</ConfirmAction>
      ) : (
        <ConfirmAction action={(r) => setUserStatusAction(id, "blocked", r)} confirm={{ title: `Block ${name}?`, body: "They'll be signed out and can't sign in until unblocked.", confirmLabel: "Block account", reasonLabel: "Reason (internal)", danger: true }}>
          Block
        </ConfirmAction>
      )}
      <ConfirmAction
        action={() => deleteUserAction(id)}
        variant="danger"
        confirm={{ title: `Delete ${name}?`, body: "Permanently deletes the account and all their data, including files. This can't be undone.", confirmLabel: "Delete permanently", danger: true }}
      >
        Delete
      </ConfirmAction>
    </div>
  );
}
