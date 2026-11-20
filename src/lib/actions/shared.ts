"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { isValidObjectId } from "mongoose";
import { Application, Company, Message, Notification, Report, Internship, User } from "@/lib/models";
import { ActionError, actionUser } from "@/lib/session";
import { notify } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { REPORT_REASONS } from "@/lib/constants";
import type { ActionState } from "@/lib/validation";
import { safe } from "./_safe";

export async function sendMessageAction(applicationId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const body = String(fd.get("body") ?? "").trim();
  if (!body) return { ok: false, fieldErrors: { body: "Write a message first." } };
  if (body.length > 4000) return { ok: false, fieldErrors: { body: "Keep messages under 4000 characters." } };
  return safe(async () => {
    const me = await actionUser();
    if (!isValidObjectId(applicationId)) throw new ActionError("Conversation not found.");
    if (!(await rateLimit(`msg:${me.id}`, 30, 600))) throw new ActionError("You're sending messages too quickly. Wait a few minutes.");
    const app = await Application.findById(applicationId).populate<{ internship: { title: string } }>("internship", "title");
    if (!app) throw new ActionError("Conversation not found.");
    const company = await Company.findById(app.company).select("owner name").lean();
    const isStudent = me.role === "student" && String(app.student) === me.id;
    const isEmployer = me.role === "employer" && company && String(company.owner) === me.id;
    if (!isStudent && !isEmployer) throw new ActionError("You can't message on this application.");
    if (isStudent && app.status === "withdrawn") throw new ActionError("You withdrew this application.");

    await Message.create({ application: app._id, sender: me.id, senderRole: me.role, body });
    if (isStudent) app.unreadForEmployer += 1;
    else app.unreadForStudent += 1;
    await app.save();

    const recipient = isStudent ? company!.owner : app.student;
    await notify({
      user: recipient,
      type: "message",
      title: isStudent ? `${me.name} sent you a message` : `New message from ${company!.name}`,
      body: body.slice(0, 140),
      link: isStudent ? `/employer/applications/${app._id}#messages` : `/student/applications/${app._id}#messages`,
      email: { pref: isStudent ? "emailNewApplications" : "emailStatusUpdates", subject: `New message about ${app.internship.title}` },
    });
    revalidatePath(isStudent ? `/student/applications/${applicationId}` : `/employer/applications/${applicationId}`);
    return { ok: true };
  });
}

export async function markAllNotificationsReadAction() {
  const me = await actionUser();
  await Notification.updateMany({ user: me.id, read: false }, { read: true });
  revalidatePath("/notifications");
}

export async function setNotificationReadAction(id: string, read: boolean) {
  const me = await actionUser();
  if (!isValidObjectId(id)) return;
  await Notification.updateOne({ _id: id, user: me.id }, { read });
  revalidatePath("/notifications");
}

export async function deleteNotificationAction(id: string) {
  const me = await actionUser();
  if (!isValidObjectId(id)) return;
  await Notification.deleteOne({ _id: id, user: me.id });
  revalidatePath("/notifications");
}

const reportSchema = z.object({
  targetType: z.enum(["internship", "application", "company"]),
  target: z.string().refine(isValidObjectId, "Invalid target."),
  reason: z.enum(REPORT_REASONS as unknown as [string, ...string[]], { message: "Choose a reason." }),
  details: z.string().trim().max(2000).default(""),
});

export async function reportAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = reportSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  return safe(async () => {
    const me = await actionUser();
    if (!(await rateLimit(`report:${me.id}`, 10, 3600))) throw new ActionError("You've sent a lot of reports. Try again later.");
    const d = parsed.data;
    if (d.targetType === "internship" && !(await Internship.exists({ _id: d.target }))) throw new ActionError("Listing not found.");
    if (d.targetType === "application") {
      const app = await Application.findById(d.target).select("company").lean();
      const company = app && (await Company.findById(app.company).select("owner").lean());
      if (!company || String(company.owner) !== me.id) throw new ActionError("Application not found.");
    }
    const exists = await Report.findOne({ reporter: me.id, target: d.target });
    if (exists) return { ok: true, message: "You've already reported this. Our team is on it." };
    await Report.create({ ...d, reporter: me.id });
    const admins = await User.find({ role: "admin", status: "active" }).select("_id").lean();
    await Promise.all(admins.map((a) => notify({ user: a._id, type: "report", title: `New report: ${d.reason}`, link: "/admin/reports" })));
    return { ok: true, message: "Thanks — our team will review this within 48 hours." };
  });
}
