"use client";

import { Trash2 } from "lucide-react";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { deleteSavedSearchAction } from "@/lib/actions/alerts";

export function DeleteAlert({ id }: { id: string }) {
  return (
    <ConfirmAction action={() => deleteSavedSearchAction(id)} variant="ghost" confirm={{ title: "Delete this alert?", confirmLabel: "Delete", danger: true }}>
      <Trash2 size={15} />
      <span className="sr-only">Delete alert</span>
    </ConfirmAction>
  );
}
