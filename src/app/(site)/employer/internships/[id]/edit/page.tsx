import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireRole } from "@/lib/session";
import { Company, Internship } from "@/lib/models";
import { getTaxonomy } from "@/lib/taxonomy";
import { PageHeader } from "@/components/layout/dash-shell";
import { InternshipForm } from "@/components/forms/internship-form";
import { ListingStatus } from "@/components/ui/status";
import { toFormValues } from "@/lib/internship-form-values";
import { aiEnabled } from "@/lib/ai";

export const metadata: Metadata = { title: "Edit internship" };

export default async function EditInternship({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  if (!isValidObjectId(id)) notFound();
  const user = await requireRole("employer");
  const company = await Company.findOne({ owner: user.id }).select("verificationStatus suspended").lean();
  const i = company && (await Internship.findOne({ _id: id, company: company._id }).lean());
  if (!i) notFound();
  const [categories, locations] = await Promise.all([getTaxonomy("category"), getTaxonomy("location")]);
  return (
    <>
      <PageHeader
        title={i.title}
        description={
          <span className="flex flex-wrap items-center gap-3">
            <ListingStatus status={i.status} />
            <Link href={`/internships/${i.slug}`} className="text-sky hover:underline">
              Preview listing
            </Link>
            <Link href={`/employer/internships/${i._id}/applications`} className="text-sky hover:underline">
              {i.applicationsCount} applicant{i.applicationsCount === 1 ? "" : "s"}
            </Link>
          </span>
        }
      />
      {saved && <p className="mb-6 rounded-field bg-moss-soft px-4 py-3 text-sm text-moss">Saved. You can keep editing or publish when ready.</p>}
      {i.moderationNote && i.status === "rejected" && <p className="mb-6 rounded-field bg-rose-soft px-4 py-3 text-sm text-rose">Reviewer note: {i.moderationNote}</p>}
      <InternshipForm id={String(i._id)} initial={toFormValues(i)} status={i.status} categories={categories} locations={locations} aiEnabled={aiEnabled()} canPublish={company!.verificationStatus === "approved" && !company!.suspended} />
    </>
  );
}
