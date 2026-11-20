import type { Metadata } from "next";
import { requireUser } from "@/lib/session";
import { User } from "@/lib/models";
import { AccountForm, PasswordForm, DeleteForm } from "./forms";

export const metadata: Metadata = { title: "Settings" };

export default async function Settings() {
  const user = await requireUser();
  const withPw = await User.findById(user.id).select("+password").lean();
  const prefs = {
    emailStatusUpdates: user.notificationPrefs?.emailStatusUpdates ?? true,
    emailNewApplications: user.notificationPrefs?.emailNewApplications ?? true,
    emailInternshipAlerts: user.notificationPrefs?.emailInternshipAlerts ?? true,
    emailDeadlineReminders: user.notificationPrefs?.emailDeadlineReminders ?? true,
  };
  const section = "border-t border-line pt-10";
  return (
    <main id="main" className="mx-auto max-w-3xl space-y-10 px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-[-0.02em]">Settings</h1>
      <AccountForm name={user.name} email={user.email} role={user.role ?? ""} prefs={prefs} />
      <section className={section}>
        <h2 className="mb-1 font-display text-xl font-semibold">Password</h2>
        <p className="mb-5 text-sm text-ink-muted">Signed in with: {user.providers?.length ? user.providers.map((p) => (p === "google" ? "Google" : "Email and password")).join(", ") : "Email and password"}</p>
        <PasswordForm hasPassword={Boolean(withPw?.password)} />
      </section>
      {user.role !== "admin" && (
        <section className={section}>
          <h2 className="mb-1 font-display text-xl font-semibold text-rose">Delete account</h2>
          <p className="mb-5 max-w-lg text-sm text-ink-muted">
            {user.role === "employer"
              ? "Deletes your company, all listings and every application you've received. This can't be undone."
              : "Deletes your profile, resume and all your applications. This can't be undone."}
          </p>
          <DeleteForm email={user.email} />
        </section>
      )}
    </main>
  );
}
