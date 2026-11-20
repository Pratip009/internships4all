"use client";

import { useActionState, useEffect, useState } from "react";
import { Flag } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Select, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { reportAction } from "@/lib/actions/shared";
import { REPORT_REASONS } from "@/lib/constants";

export function ReportButton({ targetType, target, label = "Report", signedIn }: { targetType: "internship" | "application" | "company"; target: string; label?: string; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(reportAction, {});
  useEffect(() => {
    if (state.ok) {
      const t = setTimeout(() => setOpen(false), 1800);
      return () => clearTimeout(t);
    }
  }, [state]);
  return (
    <>
      <button type="button" onClick={() => (signedIn ? setOpen(true) : (window.location.href = "/login"))} className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-rose">
        <Flag size={15} /> {label}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Report this listing">
        <form action={action} className="space-y-4">
          <input type="hidden" name="targetType" value={targetType} />
          <input type="hidden" name="target" value={target} />
          <Select name="reason" label="What's wrong?" required defaultValue="">
            <option value="" disabled>
              Choose a reason
            </option>
            {REPORT_REASONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </Select>
          <Textarea name="details" label="Details" optional rows={4} maxLength={2000} hint="Anything that helps us check, like what you were asked to pay." />
          <FormMessage state={state} />
          <div className="flex justify-end">
            <SubmitButton variant="danger" pendingText="Sending…">
              Send report
            </SubmitButton>
          </div>
        </form>
      </Dialog>
    </>
  );
}
