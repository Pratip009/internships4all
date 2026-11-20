"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { GraduationCap, Building2 } from "lucide-react";
import { registerAction } from "@/lib/actions/auth";
import { Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { cn } from "@/lib/utils";

export function RegisterForm({ defaultRole }: { defaultRole: "student" | "employer" }) {
  const [state, action] = useActionState(registerAction, {});
  const [role, setRole] = useState(defaultRole);
  const [pw, setPw] = useState("");
  const fe = state.fieldErrors ?? {};
  const strength = [pw.length >= 8, /[A-Za-z]/.test(pw) && /\d/.test(pw), pw.length >= 12 || /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;
  return (
    <form action={action} className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">I'm joining as</legend>
        <div className="grid grid-cols-2 gap-2">
          {[
            { v: "student" as const, label: "A student", icon: GraduationCap },
            { v: "employer" as const, label: "An employer", icon: Building2 },
          ].map((o) => (
            <label key={o.v} className={cn("flex cursor-pointer items-center gap-2.5 rounded-field border px-3.5 py-3 text-[15px] font-semibold transition-colors", role === o.v ? "border-ink bg-ink text-white" : "border-line bg-paper-raised hover:border-ink/40")}>
              <input type="radio" name="role" value={o.v} checked={role === o.v} onChange={() => setRole(o.v)} className="sr-only" />
              <o.icon size={18} className={role === o.v ? "text-marigold" : "text-ink-muted"} />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
      <Input name="name" label={role === "employer" ? "Your name" : "Full name"} autoComplete="name" required maxLength={120} error={fe.name} />
      <Input name="email" type="email" label={role === "employer" ? "Work email" : "Email"} autoComplete="email" required error={fe.email} />
      <div>
        <Input name="password" type="password" label="Password" autoComplete="new-password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} error={fe.password} hint="At least 8 characters, with a letter and a number." />
        <div className="mt-2 flex gap-1" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className={cn("h-1 flex-1 rounded-full", i < strength ? (strength === 3 ? "bg-moss" : "bg-marigold") : "bg-line")} />
          ))}
        </div>
      </div>
      <label className="flex items-start gap-2.5 text-sm text-ink-soft">
        <input type="checkbox" name="terms" className="mt-0.5 h-4 w-4 accent-ink" required />
        <span>
          I agree to the{" "}
          <Link href="/p/terms" className="font-medium text-sky hover:underline" target="_blank">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/p/privacy" className="font-medium text-sky hover:underline" target="_blank">
            privacy policy
          </Link>
          .
        </span>
      </label>
      {fe.terms && <p className="text-sm text-rose">{fe.terms}</p>}
      <FormMessage state={state} />
      <SubmitButton size="lg" className="w-full" pendingText="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}
