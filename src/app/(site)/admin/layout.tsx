import { requireRole } from "@/lib/session";
import { Company, Internship, Report } from "@/lib/models";
import { DashShell } from "@/components/layout/dash-shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("admin");
  const [pendingCompanies, pendingListings, openReports] = await Promise.all([
    Company.countDocuments({ verificationStatus: "pending" }),
    Internship.countDocuments({ status: "pending" }),
    Report.countDocuments({ status: "open" }),
  ]);
  return (
    <DashShell
      title="Admin"
      nav={[
        { href: "/admin", label: "Overview", icon: "LayoutDashboard", exact: true },
        { href: "/admin/students", label: "Students", icon: "GraduationCap" },
        { href: "/admin/companies", label: "Companies", icon: "Building2", badge: pendingCompanies || undefined },
        { href: "/admin/internships", label: "Internships", icon: "Briefcase", badge: pendingListings || undefined },
        { href: "/admin/applications", label: "Applications", icon: "Inbox" },
        { href: "/admin/reports", label: "Reports", icon: "Flag", badge: openReports || undefined },
        { href: "/admin/taxonomy", label: "Categories", icon: "Tags" },
        { href: "/admin/content", label: "Website content", icon: "FileText" },
        { href: "/admin/settings", label: "Platform settings", icon: "SlidersHorizontal" },
      ]}
    >
      {children}
    </DashShell>
  );
}
