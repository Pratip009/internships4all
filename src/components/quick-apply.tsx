"use client";

import { useActionState } from "react";
import { Zap } from "lucide-react";
import { applyAction } from "@/lib/actions/student";
import { SubmitButton } from "@/components/ui/submit-button";
import { useActionToast } from "@/components/ui/use-action-toast";

/** One-click apply using the profile resume. Only offered when the listing has no required questions. */
export function QuickApply({ internshipId }: { internshipId: string }) {
  const [state, action] = useActionState(applyAction.bind(null, internshipId), {});
  useActionToast(state, { error: true, success: false });
  return (
    <form action={action} className="flex-1">
      <input type="hidden" name="resumeChoice" value="profile" />
      <SubmitButton size="lg" className="w-full" pendingText="Applying…">
        <Zap size={17} /> Quick apply
      </SubmitButton>
    </form>
  );
}
