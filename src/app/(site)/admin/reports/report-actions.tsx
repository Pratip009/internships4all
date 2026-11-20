"use client";

import { ConfirmAction } from "@/components/ui/confirm-action";
import { resolveReportAction } from "@/lib/actions/admin";

export function ReportActions({ id }: { id: string }) {
  return (
    <div className="flex gap-2">
      <ConfirmAction action={(r) => resolveReportAction(id, "resolved", r)} variant="dark" confirm={{ title: "Mark as resolved", body: "Take action on the item first (remove, suspend, block). The reporter is told it was handled.", reasonLabel: "What you did (sent to the reporter)", confirmLabel: "Resolve" }}>
        Resolve
      </ConfirmAction>
      <ConfirmAction action={(r) => resolveReportAction(id, "dismissed", r)} confirm={{ title: "Dismiss report", reasonLabel: "Why (sent to the reporter)", confirmLabel: "Dismiss" }}>
        Dismiss
      </ConfirmAction>
    </div>
  );
}
