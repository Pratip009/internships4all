import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { ActionState } from "@/lib/validation";

export function FormMessage({ state }: { state: ActionState | undefined }) {
  if (!state) return null;
  if (state.error)
    return (
      <div role="alert" className="flex items-start gap-2.5 rounded-field bg-rose-soft px-3.5 py-3 text-sm text-rose">
        <AlertCircle size={18} className="mt-px shrink-0" />
        <span>{state.error}</span>
      </div>
    );
  if (state.message)
    return (
      <div role="status" className="flex items-start gap-2.5 rounded-field bg-moss-soft px-3.5 py-3 text-sm text-moss">
        <CheckCircle2 size={18} className="mt-px shrink-0" />
        <span>{state.message}</span>
      </div>
    );
  return null;
}
