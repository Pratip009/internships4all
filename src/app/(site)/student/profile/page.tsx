import type { Metadata } from "next";
import { requireRole } from "@/lib/session";
import { StudentProfile } from "@/lib/models";
import { getTaxonomy } from "@/lib/taxonomy";
import { profileCompletion } from "@/lib/profile";
import { PageHeader } from "@/components/layout/dash-shell";
import { ProfileEditor } from "@/components/forms/profile-editor";
import type { ProfileInput } from "@/lib/actions/student";
import { serialize } from "@/lib/utils";
import { ResumeImport, ResumeScore } from "@/components/resume-import";
import type { ParsedResume, ResumeFeedback } from "@/lib/resume/schema";

export const metadata: Metadata = { title: "Your profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { welcome } = await searchParams;
  const user = await requireRole("student");
  const [p, categories, locations] = await Promise.all([StudentProfile.findOne({ user: user.id }).lean(), getTaxonomy("category"), getTaxonomy("location")]);
  const { percent } = profileCompletion(p, Boolean(user.image));
  const strip = <T extends object>(arr: T[] | undefined) => serialize((arr ?? []).map(({ _id, ...rest }: T & { _id?: unknown }) => rest)) as never;

  const initial: ProfileInput = {
    headline: p?.headline ?? "",
    about: p?.about ?? "",
    phone: p?.phone ?? "",
    location: p?.location ?? "",
    college: p?.college ?? "",
    graduationYear: p?.graduationYear ?? undefined,
    skills: p?.skills ?? [],
    achievements: p?.achievements ?? [],
    links: { linkedin: p?.links?.linkedin ?? "", github: p?.links?.github ?? "", portfolio: p?.links?.portfolio ?? "" },
    education: strip(p?.education),
    experience: strip(p?.experience),
    projects: strip(p?.projects),
    certifications: strip(p?.certifications),
    preferences: {
      workModes: (p?.preferences?.workModes ?? []) as ("remote" | "onsite" | "hybrid")[],
      locations: p?.preferences?.locations ?? [],
      categories: p?.preferences?.categories ?? [],
    },
  };

  return (
    <>
      <PageHeader
        title={welcome ? "Let's build your profile" : "Your profile"}
        description={welcome ? "Employers see this when you apply. Start with a photo, your skills and a resume — you can fill in the rest later." : `${percent}% complete. Employers see this profile with every application.`}
      />
      <div className="mb-10 space-y-4">
        <ResumeImport
          status={(p?.resumeImport?.status ?? "none") as never}
          parsed={(p?.resumeImport?.parsed ? serialize(p.resumeImport.parsed) : null) as ParsedResume | null}
          feedback={null}
          source={p?.resumeImport?.source ?? ""}
          error={p?.resumeImport?.error ?? ""}
          hasResume={Boolean(p?.resume?.url)}
        />
        {p?.resumeImport?.feedback && ["ready", "applied", "dismissed"].includes(p.resumeImport.status ?? "") && (
          <ResumeScore feedback={serialize(p.resumeImport.feedback) as ResumeFeedback} source={p.resumeImport.source ?? ""} />
        )}
      </div>
      <ProfileEditor
        key={p?.resumeImport?.appliedAt ? new Date(p.resumeImport.appliedAt).getTime() : "profile"}
        initial={initial}
        user={{ id: user.id, name: user.name, image: user.image }}
        resume={p?.resume?.url ? { name: p.resume.name || "Resume.pdf", uploadedAt: p.resume.uploadedAt?.toISOString() } : null}
        categories={categories}
        locations={locations}
      />
    </>
  );
}
