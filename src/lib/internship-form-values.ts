import type { InternshipFormValues } from "@/components/forms/internship-form";
import type { InternshipDoc } from "@/lib/models";

const d = (v?: Date | null) => (v ? new Date(v).toISOString().slice(0, 10) : "");

export function toFormValues(i: Partial<InternshipDoc> | null): InternshipFormValues {
  const inTwoWeeks = new Date(Date.now() + 14 * 86_400_000);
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
    experienceLevel: i?.experienceLevel ?? "beginner",
    workMode: i?.workMode ?? "remote",
    location: i?.location ?? "",
    openings: i?.openings ?? 1,
    durationMonths: i?.durationMonths ?? 3,
    startDate: d(i?.startDate),
    paid: i?.stipend?.paid === false ? "no" : "yes",
    stipendMin: i?.stipend?.min ?? 0,
    stipendMax: i?.stipend?.max ?? 0,
    stipendPeriod: i?.stipend?.period ?? "month",
    deadline: d(i?.deadline ?? inTwoWeeks),
    skills: i?.skills ?? [],
    questions: (i?.questions ?? []).map((q) => ({ _id: String((q as { _id?: unknown })._id ?? ""), prompt: q.prompt, required: q.required ?? true, kind: (q.kind ?? "long") as "short" | "long" | "yesno" })),
  };
}
