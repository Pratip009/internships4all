import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Internship, Application, StudentProfile } from "@/lib/models";
import { requireUser } from "@/lib/session";
import { profileCompletion } from "@/lib/profile";
import { CompanyLogo } from "@/components/ui/avatar";
import { ApplyForm } from "@/components/apply-form";
import { ButtonLink } from "@/components/ui/button";
import { serialize } from "@/lib/utils";
import { aiEnabled } from "@/lib/ai";

export const metadata: Metadata = { title: "Apply", robots: { index: false } };

export default async function ApplyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser();
  await connectDB();
  const i = await Internship.findOne({ slug }).populate<{ company: { name: string; logo?: { url?: string }; suspended?: boolean } }>("company", "name logo suspended").lean();
  if (!i) notFound();

  if (user.role !== "student") {
    return (
      <main id="main" className="mx-auto max-w-xl px-4 py-20 sm:px-6">
        <h1 className="font-display text-2xl font-bold">Applications are for student accounts</h1>
        <p className="mt-2 text-ink-muted">You're signed in as {user.role === "employer" ? "an employer" : "an admin"}. Sign in with a student account to apply.</p>
        <ButtonLink href={`/internships/${slug}`} variant="outline" className="mt-6">
          Back to listing
        </ButtonLink>
      </main>
    );
  }
  const existing = await Application.findOne({ internship: i._id, student: user.id }).select("_id").lean();
  if (existing) redirect(`/student/applications/${existing._id}`);

  const end = new Date(i.deadline);
  end.setHours(23, 59, 59, 999);
  if (i.status !== "published" || end < new Date() || i.company?.suspended) {
    return (
      <main id="main" className="mx-auto max-w-xl px-4 py-20 sm:px-6">
        <h1 className="font-display text-2xl font-bold">This internship has stopped taking applications</h1>
        <p className="mt-2 text-ink-muted">Save similar roles so you don't miss the next one.</p>
        <ButtonLink href="/internships" className="mt-6">
          Browse open internships
        </ButtonLink>
      </main>
    );
  }

  const profile = await StudentProfile.findOne({ user: user.id }).lean();
  const { percent, missing } = profileCompletion(profile, Boolean(user.image));

  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href={`/internships/${slug}`} className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} /> Back to listing
      </Link>
      <div className="mt-6 flex items-center gap-4">
        <CompanyLogo company={i.company} size={56} />
        <div>
          <p className="text-ink-muted">Applying to {i.company?.name}</p>
          <h1 className="font-display text-3xl font-bold tracking-[-0.02em]">{i.title}</h1>
        </div>
      </div>

      {percent < 70 && (
        <div className="mt-8 rounded-panel border border-marigold bg-marigold-soft/60 p-4">
          <p className="font-semibold">Your profile is {percent}% complete</p>
          <p className="mt-1 text-sm text-ink-soft">
            Employers see your full profile with this application. Next up: {missing.slice(0, 2).map((m) => m.label.toLowerCase()).join(", ")}.{" "}
            <Link href="/student/profile" className="font-semibold text-ink underline underline-offset-4">
              Finish profile
            </Link>
          </p>
        </div>
      )}

      <div className="mt-10">
        <ApplyForm
          internshipId={String(i._id)}
          studentId={user.id}
          aiEnabled={aiEnabled()}
          profileResume={profile?.resume?.url ? { name: profile.resume.name || "Resume.pdf" } : null}
          questions={serialize(i.questions.map((q) => ({ _id: String(q._id), prompt: q.prompt, required: q.required, kind: q.kind as "short" | "long" | "yesno" })))}
        />
      </div>
    </main>
  );
}
