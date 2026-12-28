"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn, signOut, unstable_update } from "@/auth";
import { connectDB } from "@/lib/db";
import { User, StudentProfile, Token } from "@/lib/models";
import { createToken, consumeToken } from "@/lib/tokens";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { sendVerificationEmail, sendPasswordResetEmail, sendPasswordChangedEmail, sendWelcomeEmail } from "@/lib/email/send";
import { getSettings } from "@/lib/settings";
import { ActionError, actionUser, dashboardPath } from "@/lib/session";
import { deleteUserCascade } from "@/lib/cascade";
import { emailField, passwordField, invalid, reqStr, type ActionState } from "@/lib/validation";
import { safeRedirectPath } from "@/lib/utils";
import { signupSource } from "@/lib/signup-source";
import { safe } from "./_safe";

const TOO_MANY = "Too many attempts. Wait a few minutes and try again.";

const registerSchema = z.object({
  name: reqStr("Name", 120),
  email: emailField,
  password: passwordField,
  role: z.enum(["student", "employer"], { message: "Choose student or employer." }),
  terms: z.literal("on", { message: "Accept the terms to continue." }),
});

export async function registerAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return invalid(parsed.error);
  const { name, email, password, role } = parsed.data;

  const res = await safe(async () => {
    await connectDB();
    if (!(await rateLimit(`register:${await clientIp()}`, 8, 3600))) throw new ActionError(TOO_MANY);
    const settings = await getSettings();
    if (role === "student" && !settings.allowStudentSignups) throw new ActionError("Student sign-ups are paused right now.");
    if (role === "employer" && !settings.allowEmployerSignups) throw new ActionError("Employer sign-ups are paused right now.");

    const existing = await User.findOne({ email }).select("+password");
    if (existing) {
      if (!existing.emailVerified && existing.password) {
        const token = await createToken(existing._id, "verify");
        await sendVerificationEmail(existing.email, existing.name, token);
        return { ok: true, data: { email } };
      }
      return { ok: false, fieldErrors: { email: "An account with this email exists. Sign in instead." }, error: "That email is already registered." };
    }
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 12), role, providers: ["credentials"], ...(await signupSource()) });
    if (role === "student") await StudentProfile.create({ user: user._id });
    const token = await createToken(user._id, "verify");
    await sendVerificationEmail(email, name, token);
    return { ok: true, data: { email } };
  });
  if (res.ok) redirect(`/check-email?email=${encodeURIComponent(email)}`);
  return res;
}

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = emailField.safeParse(fd.get("email"));
  const password = String(fd.get("password") ?? "");
  const next = safeRedirectPath(fd.get("next"));
  if (!email.success || !password) return { ok: false, error: "Enter your email and password." };

  await connectDB();
  if (!(await rateLimit(`login:${await clientIp()}:${email.data}`, 10, 900))) return { ok: false, error: TOO_MANY };

  try {
    await signIn("credentials", { email: email.data, password, redirectTo: next });
    return { ok: true };
  } catch (e) {
    if (e instanceof AuthError) {
      const code = (e as AuthError & { code?: string }).code;
      if (code === "unverified")
        return { ok: false, error: "Confirm your email first. We can send a new link.", data: { unverified: true, email: email.data } };
      if (code === "blocked") return { ok: false, error: "This account has been blocked. Contact support if you think this is a mistake." };
      if (code === "google_only") return { ok: false, error: "This account uses Google sign-in. Continue with Google, or reset your password to add one." };
      return { ok: false, error: "That email and password don't match." };
    }
    throw e;
  }
}

export async function googleSignInAction(fd: FormData) {
  await signIn("google", { redirectTo: safeRedirectPath(fd.get("next")) });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

export async function resendVerificationAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = emailField.safeParse(fd.get("email"));
  if (!email.success) return { ok: false, error: "Enter a valid email address." };
  return safe(async () => {
    await connectDB();
    if (!(await rateLimit(`verify:${email.data}`, 3, 3600))) throw new ActionError(TOO_MANY);
    const user = await User.findOne({ email: email.data });
    if (user && !user.emailVerified) {
      const token = await createToken(user._id, "verify");
      await sendVerificationEmail(user.email, user.name, token);
    }
    return { ok: true, message: "If that account needs confirming, a new link is on its way." };
  });
}

export async function verifyEmailAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const token = String(fd.get("token") ?? "");
  const res = await safe(async () => {
    await connectDB();
    const userId = await consumeToken(token, "verify");
    if (!userId) throw new ActionError("This link has expired or was already used. Request a new one below.");
    const user = await User.findByIdAndUpdate(userId, { emailVerified: new Date() }, { new: true });
    if (user) sendWelcomeEmail(user.email, user.name).catch(() => {});
  });
  if (res.ok) redirect("/login?verified=1");
  return res;
}

export async function forgotPasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = emailField.safeParse(fd.get("email"));
  if (!email.success) return { ok: false, fieldErrors: { email: "Enter a valid email address." } };
  return safe(async () => {
    await connectDB();
    if (!(await rateLimit(`forgot:${await clientIp()}`, 6, 3600)) || !(await rateLimit(`forgot:${email.data}`, 3, 3600)))
      throw new ActionError(TOO_MANY);
    const user = await User.findOne({ email: email.data, status: "active" });
    if (user) {
      const token = await createToken(user._id, "reset");
      await sendPasswordResetEmail(user.email, user.name, token);
    }
    return { ok: true, message: "If an account exists for that email, a reset link is on its way. It expires in 1 hour." };
  });
}

const resetSchema = z
  .object({ token: z.string().min(10), password: passwordField, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match." });

export async function resetPasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = resetSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return invalid(parsed.error);
  const res = await safe(async () => {
    await connectDB();
    const userId = await consumeToken(parsed.data.token, "reset");
    if (!userId) throw new ActionError("This reset link has expired or was already used. Request a new one.");
    const user = await User.findById(userId);
    if (!user) throw new ActionError("Account not found.");
    user.password = await bcrypt.hash(parsed.data.password, 12);
    user.passwordChangedAt = new Date();
    user.emailVerified ??= new Date(); // they proved ownership of the inbox
    if (!user.providers.includes("credentials")) user.providers.push("credentials");
    await user.save();
    await Token.deleteMany({ user: user._id, type: "reset" });
    sendPasswordChangedEmail(user.email, user.name).catch(() => {});
  });
  if (res.ok) redirect("/login?reset=1");
  return res;
}

export async function chooseRoleAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const role = z.enum(["student", "employer"]).safeParse(fd.get("role"));
  if (!role.success) return { ok: false, error: "Choose how you'll use the platform." };
  const res = await safe(async () => {
    const me = await actionUser();
    if (me.role) return;
    const settings = await getSettings();
    if (role.data === "student" && !settings.allowStudentSignups) throw new ActionError("Student sign-ups are paused right now.");
    if (role.data === "employer" && !settings.allowEmployerSignups) throw new ActionError("Employer sign-ups are paused right now.");
    await User.updateOne({ _id: me.id, role: null }, { role: role.data });
    if (role.data === "student") await StudentProfile.updateOne({ user: me.id }, { $setOnInsert: { user: me.id } }, { upsert: true });
    await unstable_update({});
  });
  if (res.ok) redirect(role.data === "employer" ? "/employer/company?welcome=1" : "/student/profile?welcome=1");
  return res;
}

const changePwSchema = z
  .object({ current: z.string().optional().default(""), password: passwordField, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match." });

export async function changePasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = changePwSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return invalid(parsed.error);
  return safe(async () => {
    const me = await actionUser();
    const user = await User.findById(me.id).select("+password");
    if (!user) throw new ActionError("Account not found.");
    if (user.password && !(await bcrypt.compare(parsed.data.current, user.password)))
      return { ok: false, fieldErrors: { current: "That isn't your current password." } };
    user.password = await bcrypt.hash(parsed.data.password, 12);
    user.passwordChangedAt = new Date();
    if (!user.providers.includes("credentials")) user.providers.push("credentials");
    await user.save();
    sendPasswordChangedEmail(user.email, user.name).catch(() => {});
    return { ok: true, message: "Password updated." };
  });
}

export async function updateAccountAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const name = reqStr("Name", 120).safeParse(fd.get("name"));
  if (!name.success) return invalid(name.error);
  return safe(async () => {
    const me = await actionUser();
    const prefs = {
      emailStatusUpdates: fd.get("emailStatusUpdates") === "on",
      emailNewApplications: fd.get("emailNewApplications") === "on",
      emailInternshipAlerts: fd.get("emailInternshipAlerts") === "on",
      emailDeadlineReminders: fd.get("emailDeadlineReminders") === "on",
    };
    await User.updateOne({ _id: me.id }, { name: name.data, notificationPrefs: prefs });
    await unstable_update({});
    return { ok: true, message: "Settings saved." };
  });
}

export async function deleteAccountAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const res = await safe(async () => {
    const me = await actionUser();
    if (String(fd.get("confirm") ?? "").trim().toLowerCase() !== me.email) throw new ActionError("Type your email exactly to confirm.");
    if (me.role === "admin") throw new ActionError("Admin accounts can't be deleted from here.");
    await deleteUserCascade(me.id);
  });
  if (res.ok) await signOut({ redirectTo: "/?deleted=1" });
  return res;
}

export async function goToDashboard() {
  const me = await actionUser();
  redirect(dashboardPath(me.role as never));
}

