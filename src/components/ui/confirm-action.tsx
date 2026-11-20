"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button, type ButtonVariant } from "./button";
import { Dialog } from "./dialog";
import { Textarea } from "./field";
import type { ActionState } from "@/lib/validation";

/**
 * A button that runs a server action, optionally after a confirmation dialog
 * (with an optional reason box). Shows a toast with the result.
 */
export function ConfirmAction({
  action,
  children,
  variant = "outline",
  size = "sm",
  confirm,
  className,
}: {
  action: (reason: string) => Promise<ActionState | void>;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  className?: string;
  confirm?: { title: string; body?: ReactNode; confirmLabel: string; reasonLabel?: string; reasonRequired?: boolean; danger?: boolean };
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  const run = () =>
    start(async () => {
      const res = await action(reason);
      if (res?.error) toast.error(res.error);
      else {
        if (res?.message) toast.success(res.message);
        setOpen(false);
        setReason("");
        router.refresh();
      }
    });

  return (
    <>
      <Button variant={variant} size={size} className={className} disabled={pending} onClick={() => (confirm ? setOpen(true) : run())}>
        {pending && !confirm && <Loader2 size={14} className="animate-spin" />}
        {children}
      </Button>
      {confirm && (
        <Dialog open={open} onClose={() => setOpen(false)} title={confirm.title}>
          <div className="space-y-4">
            {confirm.body && <div className="text-[15px] text-ink-soft">{confirm.body}</div>}
            {confirm.reasonLabel && <Textarea label={confirm.reasonLabel} value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={500} />}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant={confirm.danger ? "danger" : "dark"} onClick={run} disabled={pending || (confirm.reasonRequired && !reason.trim())}>
                {pending && <Loader2 size={16} className="animate-spin" />}
                {confirm.confirmLabel}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
