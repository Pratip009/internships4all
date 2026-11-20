import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { User, type UserDoc } from "@/lib/models";
import type { Role } from "@/lib/constants";

export type CurrentUser = Pick<UserDoc, "name" | "email" | "image" | "role" | "status" | "emailVerified" | "notificationPrefs" | "providers"> & {
  id: string;
};

/** The signed-in user, freshly read from the database (once per request). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  if (!session?.user?.id) return null;
  await connectDB();
  const u = await User.findById(session.user.id)
    .select("name email image role status emailVerified notificationPrefs providers")
    .lean();
  if (!u || u.status === "blocked") return null;
  return { ...u, id: String(u._id) } as CurrentUser;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(role: Role) {
  const user = await requireUser();
  if (!user.role) redirect("/onboarding");
  if (user.role !== role) redirect("/dashboard");
  return user;
}

/** For server actions: returns the user or throws a friendly error instead of redirecting. */
export async function actionUser(role?: Role) {
  const user = await getCurrentUser();
  if (!user) throw new ActionError("Your session has ended. Sign in again.");
  if (role && user.role !== role) throw new ActionError("You don't have access to do that.");
  return user;
}

export class ActionError extends Error {}

export function dashboardPath(role: Role | null | undefined) {
  if (role === "student") return "/student";
  if (role === "employer") return "/employer";
  if (role === "admin") return "/admin";
  return "/onboarding";
}
