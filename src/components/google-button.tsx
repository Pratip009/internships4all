import { googleSignInAction } from "@/lib/actions/auth";
import { SubmitButton } from "@/components/ui/submit-button";

export function GoogleButton({ next, label = "Continue with Google", pending = "Opening Google…" }: { next?: string; label?: string; pending?: string }) {
  return (
    <form action={googleSignInAction}>
      <input type="hidden" name="next" value={next ?? "/dashboard"} />
      <SubmitButton variant="outline" size="lg" className="w-full" pendingText={pending}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <path d="M12 12h8" stroke="currentColor" strokeWidth="2.2" />
        </svg>
        {label}
      </SubmitButton>
    </form>
  );
}

export function Divider({ label = "or with email" }: { label?: string }) {
  return (
    <div className="my-6 flex items-center gap-3 text-sm text-ink-muted">
      <span className="h-px flex-1 bg-line" />
      {label}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
