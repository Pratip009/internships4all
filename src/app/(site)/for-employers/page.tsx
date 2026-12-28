import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { RouteTracker } from "@/components/ui/route-tracker";

export const metadata: Metadata = { title: "Hire interns", description: "Post internships, review complete student profiles and manage your hiring pipeline." };

const steps = [
  { title: "Create your company page", body: "Add your details and logo. Our team verifies every company, usually within a business day." },
  { title: "Post an internship", body: "Describe the role, set the hourly pay, add screening questions. Matching students are alerted right away." },
  { title: "Review and shortlist", body: "See complete profiles, tailored resumes and answers side by side. Rate, add notes, filter by skills." },
  { title: "Interview and hire", body: "Send interview invitations with date, time and link. Candidates are emailed and notified at every step." },
];

export default function ForEmployers() {
  return (
    <main id="main">
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-24">
        <div>
          <h1 className="font-display text-[44px] font-extrabold leading-[1] tracking-[-0.04em] sm:text-[60px]">Hire interns who are ready on day one.</h1>
          <p className="mt-6 max-w-lg text-lg text-ink-soft">Post free, reach students with complete profiles, and run your whole pipeline — from applicant to hire — in one place.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/register?role=employer" size="lg">
              Create employer account
            </ButtonLink>
            <ButtonLink href="/login" size="lg" variant="outline">
              Sign in
            </ButtonLink>
          </div>
        </div>
        <div className="rounded-[28px] border border-line bg-paper-raised p-8 shadow-lift">
          <p className="text-sm text-ink-muted">Your pipeline, per candidate</p>
          <div className="mt-6 space-y-6">
            {[
              { n: "Ananya R.", s: "interview" },
              { n: "Kabir M.", s: "shortlisted" },
              { n: "Sana Q.", s: "viewed" },
            ].map((c) => (
              <div key={c.n}>
                <p className="mb-1 font-semibold">{c.n}</p>
                <RouteTracker status={c.s} compact />
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="font-display text-3xl font-bold tracking-[-0.02em]">How hiring works</h2>
        <ol className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title}>
              <span className="font-display text-5xl font-extrabold text-marigold">{i + 1}</span>
              <h3 className="mt-2 font-display text-lg font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
