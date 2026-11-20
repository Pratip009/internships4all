import { Types } from "mongoose";
import { requireRole } from "@/lib/session";
import { Application } from "@/lib/models";
import { DashShell } from "@/components/layout/dash-shell";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("student");
  const unread = await Application.aggregate<{ n: number }>([{ $match: { student: new Types.ObjectId(user.id) } }, { $group: { _id: null, n: { $sum: "$unreadForStudent" } } }]);
  return (
    <DashShell
      title="Student"
      nav={[
        { href: "/student", label: "Overview", icon: "LayoutDashboard", exact: true },
        { href: "/student/applications", label: "Applications", icon: "Send", badge: unread[0]?.n || undefined },
        { href: "/student/saved", label: "Saved", icon: "Bookmark" },
        { href: "/student/alerts", label: "Job alerts", icon: "BellRing" },
        { href: "/student/profile", label: "Profile", icon: "UserRound" },
        { href: "/internships", label: "Find internships", icon: "Search" },
        { href: "/notifications", label: "Notifications", icon: "Bell" },
        { href: "/settings", label: "Settings", icon: "Settings" },
      ]}
    >
      {children}
    </DashShell>
  );
}
