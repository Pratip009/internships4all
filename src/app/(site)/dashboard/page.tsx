import { redirect } from "next/navigation";
import { requireUser, dashboardPath } from "@/lib/session";

export default async function Dashboard() {
  const user = await requireUser();
  redirect(dashboardPath(user.role as never));
}
