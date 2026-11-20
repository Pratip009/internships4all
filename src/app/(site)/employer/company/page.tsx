import type { Metadata } from "next";
import { requireRole } from "@/lib/session";
import { Company } from "@/lib/models";
import { getTaxonomy } from "@/lib/taxonomy";
import { PageHeader } from "@/components/layout/dash-shell";
import { CompanyForm } from "@/components/forms/company-form";
import { VerifyStatus } from "@/components/ui/status";
import { serialize } from "@/lib/utils";

export const metadata: Metadata = { title: "Company profile" };

export default async function CompanyPage() {
  const user = await requireRole("employer");
  const [company, industries] = await Promise.all([Company.findOne({ owner: user.id }).lean(), getTaxonomy("industry")]);
  return (
    <>
      <PageHeader
        title="Company profile"
        description="This is what students see on your listings and company page."
        actions={company && <VerifyStatus status={company.verificationStatus} />}
      />
      <div className="max-w-3xl">
        <CompanyForm company={company ? (serialize(company) as never) : null} industries={industries} defaultEmail={user.email} />
      </div>
    </>
  );
}
