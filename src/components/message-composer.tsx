"use client";

import { useActionState, useEffect, useRef } from "react";
import { SendHorizonal } from "lucide-react";
import { sendMessageAction } from "@/lib/actions/shared";
import { SubmitButton } from "@/components/ui/submit-button";
import { controlClass } from "@/components/ui/field";
import { cn } from "@/lib/utils";

export function MessageComposer({ applicationId }: { applicationId: string }) {
  const [state, action] = useActionState(sendMessageAction.bind(null, applicationId), {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="flex items-end gap-2">
      <label className="sr-only" htmlFor="msg-body">
        Message
      </label>
      <textarea
        id="msg-body"
        name="body"
        rows={2}
        maxLength={4000}
        required
        placeholder="Write a message…"
        className={cn(controlClass, "min-h-[44px] flex-1 resize-y py-2.5")}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) form.current?.requestSubmit();
        }}
      />
      <SubmitButton variant="dark" className="h-11" pendingText="">
        <SendHorizonal size={17} />
        <span className="sr-only sm:not-sr-only">Send</span>
      </SubmitButton>
      {(state.error || state.fieldErrors?.body) && <p className="sr-only" role="alert">{state.error || state.fieldErrors?.body}</p>}
    </form>
  );
}
