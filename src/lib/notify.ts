import "server-only";
import type { Types } from "mongoose";
import { Notification, User } from "@/lib/models";
import { sendEmail } from "@/lib/email/send";
import type { EmailBlock } from "@/lib/email/layout";
import { appUrl } from "@/lib/utils";

type PrefKey = "emailStatusUpdates" | "emailNewApplications" | "emailInternshipAlerts" | "emailDeadlineReminders";

/**
 * Create an in-app notification and (optionally) mirror it by email,
 * respecting the user's email preferences. Never throws.
 */
export async function notify(opts: {
  user: Types.ObjectId | string;
  type: string;
  title: string;
  body?: string;
  link?: string;
  email?: { pref?: PrefKey; subject: string; blocks?: EmailBlock[] };
}) {
  try {
    await Notification.create({ user: opts.user, type: opts.type, title: opts.title, body: opts.body ?? "", link: opts.link ?? "" });
    if (opts.email) {
      const u = await User.findById(opts.user).select("email name notificationPrefs status").lean();
      if (!u || u.status === "blocked") return;
      if (opts.email.pref && u.notificationPrefs && u.notificationPrefs[opts.email.pref] === false) return;
      await sendEmail(u.email, opts.email.subject, {
        preview: opts.body ?? opts.title,
        heading: opts.title,
        blocks: opts.email.blocks ?? [
          ...(opts.body ? [{ kind: "p" as const, text: opts.body }] : []),
          ...(opts.link ? [{ kind: "button" as const, label: "Open", href: appUrl() + opts.link }] : []),
        ],
      });
    }
  } catch (e) {
    console.error("[notify] failed", e);
  }
}
