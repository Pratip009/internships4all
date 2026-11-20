"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import type { ActionState } from "@/lib/validation";

/** Toast whenever a useActionState result changes. */
export function useActionToast(state: ActionState | undefined, opts: { success?: boolean; error?: boolean } = { success: true, error: true }) {
  const last = useRef(state);
  useEffect(() => {
    if (!state || state === last.current) return;
    last.current = state;
    if (state.error && opts.error !== false) toast.error(state.error);
    else if (state.message && opts.success !== false) toast.success(state.message);
  }, [state, opts.error, opts.success]);
}
