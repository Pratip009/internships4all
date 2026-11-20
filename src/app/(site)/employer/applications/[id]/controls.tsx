"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Star } from "lucide-react";
import { updateApplicationStatusAction, scheduleInterviewAction, addNoteAction, setRatingAction, markViewedAction } from "@/lib/actions/employer";
import { Select, Textarea, Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormMessage } from "@/components/ui/form-message";
import { useActionToast } from "@/components/ui/use-action-toast";
import { STATUS_META, EMPLOYER_SETTABLE } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function MarkViewed({ id }: { id: string }) {
  const router = useRouter();
  useEffect(() => {
    markViewedAction(id).then(() => router.refresh());
  }, [id, router]);
  return null;
}

export function StatusControl({ id, status }: { id: string; status: string }) {
  const [state, action] = useActionState(updateApplicationStatusAction.bind(null, id), {});
  useActionToast(state);
  if (status === "withdrawn") return <p className="text-sm text-ink-muted">The candidate withdrew this application.</p>;
  return (
    <form action={action} className="space-y-3">
      <Select name="status" label="Move to" defaultValue={EMPLOYER_SETTABLE.includes(status as never) ? status : "viewed"}>
        {EMPLOYER_SETTABLE.filter((s) => s !== "interview").map((s) => (
          <option key={s} value={s}>
            {STATUS_META[s].label}
          </option>
        ))}
      </Select>
      <Textarea name="note" rows={2} label="Message to candidate" optional maxLength={500} placeholder="Included in their notification" />
      <SubmitButton variant="dark" className="w-full" pendingText="Updating…">
        Update status
      </SubmitButton>
      <p className="text-xs text-ink-muted">To invite to interview, use Schedule interview — it sends date, time and link.</p>
    </form>
  );
}

export function InterviewScheduler({ id, existing }: { id: string; existing?: { at?: string; durationMins?: number; mode?: string; link?: string; location?: string; instructions?: string } }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(scheduleInterviewAction.bind(null, id), {});
  useActionToast(state);
  const [mode, setMode] = useState(existing?.mode || "video");
  useEffect(() => {
    if (state.ok) setOpen(false);
  }, [state]);
  const at = existing?.at ? new Date(existing.at) : null;
  const pad = (n: number) => String(n).padStart(2, "0");
  const fe = state.fieldErrors ?? {};
  return (
    <>
      <Button variant="primary" className="w-full" onClick={() => setOpen(true)}>
        <CalendarPlus size={17} /> {at ? "Reschedule interview" : "Schedule interview"}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={at ? "Reschedule interview" : "Schedule an interview"}>
        <form action={action} className="space-y-4">
          <input type="hidden" name="tz" value="+05:30" />
          <div className="grid grid-cols-2 gap-3">
            <Input name="date" type="date" label="Date" required defaultValue={at ? `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}` : ""} min={new Date().toISOString().slice(0, 10)} error={fe.date} />
            <Input name="time" type="time" label="Time (IST)" required defaultValue={at ? `${pad(at.getHours())}:${pad(at.getMinutes())}` : "11:00"} error={fe.time} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select name="mode" label="Format" value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="video">Video call</option>
              <option value="phone">Phone call</option>
              <option value="in-person">In person</option>
            </Select>
            <Select name="durationMins" label="Length" defaultValue={String(existing?.durationMins ?? 30)}>
              {[15, 30, 45, 60, 90].map((m) => (
                <option key={m} value={m}>
                  {m} minutes
                </option>
              ))}
            </Select>
          </div>
          {mode === "video" && <Input name="link" type="url" label="Meeting link" required defaultValue={existing?.link} placeholder="https://meet.google.com/…" error={fe.link} />}
          {mode === "in-person" && <Input name="location" label="Address" required defaultValue={existing?.location} error={fe.location} />}
          <Textarea name="instructions" label="Instructions" optional rows={3} defaultValue={existing?.instructions} placeholder="Who they'll meet, what to prepare." maxLength={1500} />
          <FormMessage state={state.error ? state : undefined} />
          <SubmitButton className="w-full" pendingText="Sending invitation…">
            {at ? "Save and notify candidate" : "Send invitation"}
          </SubmitButton>
        </form>
      </Dialog>
    </>
  );
}

export function NoteForm({ id }: { id: string }) {
  const [state, action] = useActionState(addNoteAction.bind(null, id), {});
  useActionToast(state, { success: false, error: true });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-2">
      <Textarea name="text" rows={3} maxLength={2000} placeholder="Only your team can see notes." aria-label="New note" error={state.fieldErrors?.text} />
      <SubmitButton variant="outline" size="sm" pendingText="Adding…">
        Add note
      </SubmitButton>
    </form>
  );
}

export function Rating({ id, value }: { id: string; value: number }) {
  const [v, setV] = useState(value);
  const [hover, setHover] = useState(0);
  const [, start] = useTransition();
  return (
    <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={v === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onMouseEnter={() => setHover(n)}
          onClick={() => {
            const next = v === n ? 0 : n;
            setV(next);
            start(async () => {
              await setRatingAction(id, next);
            });
          }}
          className="p-0.5"
        >
          <Star size={20} className={cn((hover || v) >= n ? "fill-marigold stroke-marigold" : "stroke-line")} />
        </button>
      ))}
    </div>
  );
}
