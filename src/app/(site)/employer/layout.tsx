import Link from "next/link";
import { requireRole } from "@/lib/session";
import { Company, Application } from "@/lib/models";
import { DashShell } from "@/components/layout/dash-shell";

export default async function EmployerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("employer");
  const company = await Company.findOne({ owner: user.id }).select("verificationStatus verificationNote suspended").lean();
  const fresh = company ? await Application.countDocuments({ company: company._id, status: "submitted" }) : 0;
  return (
    <DashShell
      title="Employer"
      nav={[
        { href: "/employer", label: "Overview", icon: "LayoutDashboard", exact: true },
        { href: "/employer/internships", label: "Internships", icon: "Briefcase", badge: fresh || undefined },
        { href: "/employer/interviews", label: "Interviews", icon: "CalendarClock" },
        { href: "/employer/company", label: "Company profile", icon: "Building2" },
        { href: "/notifications", label: "Notifications", icon: "Bell" },
        { href: "/settings", label: "Settings", icon: "Settings" },
      ]}
    >
      {company?.suspended ? (
        <div className="mb-6 rounded-panel bg-rose-soft px-5 py-4 text-sm text-rose">Your company account is suspended. Listings are hidden. Contact support to resolve this.</div>
      ) : !company || company.verificationStatus === "incomplete" ? (
        <div className="mb-6 rounded-panel bg-marigold-soft px-5 py-4 text-sm text-[#6B1F0D]">
          Set up your company profile to start posting.{" "}
          <Link href="/employer/company" className="font-semibold underline underline-offset-4">
            Set up company
          </Link>
        </div>
      ) : company.verificationStatus === "pending" ? (
        <div className="mb-6 rounded-panel bg-sky-soft px-5 py-4 text-sm text-sky">We're verifying your company — usually within one business day. You can draft listings meanwhile.</div>
      ) : company.verificationStatus === "rejected" ? (
        <div className="mb-6 rounded-panel bg-rose-soft px-5 py-4 text-sm text-rose">
          Verification needs changes: {company.verificationNote}{" "}
          <Link href="/employer/company" className="font-semibold underline underline-offset-4">
            Update company
          </Link>
        </div>
      ) : null}
      {children}
    </DashShell>
  );
}
