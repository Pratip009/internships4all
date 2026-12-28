import type { InternshipFormValues } from "@/components/forms/internship-form";
import type { InternshipDoc } from "@/lib/models";

const d = (v?: Date | null) => (v ? new Date(v).toISOString().slice(0, 10) : "");

export function toFormValues(i: Partial<InternshipDoc> | null): InternshipFormValues {
  const inTwoWeeks = new Date(Date.now() + 14 * 86_400_000);
  const hourly = i?.stipend?.period === "hour";
  return {
    title: i?.title ?? "",
    summary: i?.summary ?? "",
    description: i?.description ?? "",
    responsibilities: (i?.responsibilities ?? []).join("\n"),
    requirements: (i?.requirements ?? []).join("\n"),
    perks: (i?.perks ?? []).join("\n"),
    qualifications: i?.qualifications ?? "",
    category: i?.category ?? "",
    industry: i?.industry ?? "",
    jobType: i?.jobType ?? "internship",
    experienceLevel: i?.experienceLevel ?? "beginner",
    workMode: i?.workMode ?? "onsite",
    location: i?.location ?? "",
    openings: i?.openings ?? 1,
    durationMonths: i?.durationMonths ?? 3,
    startDate: d(i?.startDate),
    paid: i?.stipend?.paid === false ? "no" : "yes",
    // Amounts from before US hourly pay were in rupees, so the employer enters them again.
    stipendMin: hourly ? (i?.stipend?.min ?? 0) : 0,
    stipendMax: hourly ? (i?.stipend?.max ?? 0) : 0,
    academicCredit: i?.academicCredit ?? false,
    hoursPerWeek: i?.hoursPerWeek ?? 0,
    commute: i?.commute ?? "",
    workAuthorization: i?.workAuthorization ?? "",
    healthRequirements: i?.healthRequirements ?? [],
    grantEligible: i?.grantEligible ?? false,
    deadline: d(i?.deadline ?? inTwoWeeks),
    skills: i?.skills ?? [],
    questions: (i?.questions ?? []).map((q) => ({ _id: String((q as { _id?: unknown })._id ?? ""), prompt: q.prompt, required: q.required ?? true, kind: (q.kind ?? "long") as "short" | "long" | "yesno" })),
  };
}
