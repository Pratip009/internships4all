import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, Globe, MapPin, Users, CalendarDays } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Company, Internship } from "@/lib/models";
import { liveFilter, LIST_FIELDS } from "@/lib/queries/internships";
import { getCurrentUser } from "@/lib/session";
import { CompanyLogo } from "@/components/ui/avatar";
import { PlainText } from "@/components/ui/plain-text";
import { InternshipRow, ListingList } from "@/components/internship-row";
import { EmptyState } from "@/components/ui/empty";
import { ReportButton } from "@/components/report-button";

async function load(slug: string) {
  await connectDB();
  return Company.findOne({ slug, suspended: false }).lean();
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await load((await params).slug);
  return c ? { title: `${c.name} internships`, description: c.tagline || c.description.slice(0, 160) } : { title: "Company not found" };
}

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = await load((await params).slug);
  if (!c) notFound();
  const user = await getCurrentUser();
  const isOwner = user?.role === "employer" && String(c.owner) === user.id;
  if (c.verificationStatus !== "approved" && !isOwner && user?.role !== "admin") notFound();
  const listings = await Internship.find({ ...liveFilter(), company: c._id }).sort({ publishedAt: -1 }).select(LIST_FIELDS).populate("company", "name slug logo verificationStatus").lean();
  const links = [
    c.website && { href: c.website, label: "Website" },
    c.socials?.linkedin && { href: c.socials.linkedin, label: "LinkedIn" },
    c.socials?.twitter && { href: c.socials.twitter, label: "X" },
    c.socials?.instagram && { href: c.socials.instagram, label: "Instagram" },
  ].filter(Boolean) as { href: string; label: string }[];

  return (
    <main id="main" className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <CompanyLogo company={c} size={88} />
        <div>
          <h1 className="flex items-center gap-2 font-display text-4xl font-bold tracking-[-0.03em]">
            {c.name}
            {c.verificationStatus === "approved" && <BadgeCheck size={26} className="text-sky" aria-label="Verified company" />}
          </h1>
          {c.tagline && <p className="mt-1 text-lg text-ink-soft">{c.tagline}</p>}
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-muted">
            {c.industry && <span>{c.industry}</span>}
            {c.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={14} /> {c.location}
              </span>
            )}
            {c.size && (
              <span className="inline-flex items-center gap-1">
                <Users size={14} /> {c.size} people
              </span>
            )}
            {c.foundedYear && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={14} /> Since {c.foundedYear}
              </span>
            )}
          </p>
        </div>
      </header>
      {links.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold">
          {links.map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-sky hover:underline">
              <Globe size={14} /> {l.label}
            </a>
          ))}
        </div>
      )}
      {c.description && (
        <section className="mt-10">
          <h2 className="mb-3 font-display text-xl font-semibold">About</h2>
          <PlainText text={c.description} className="prose-brand" />
        </section>
      )}
      <section className="mt-12">
        <h2 className="mb-4 font-display text-xl font-semibold">
          Open internships <span className="text-ink-muted">{listings.length}</span>
        </h2>
        {listings.length ? (
          <ListingList>
            {listings.map((i) => (
              <InternshipRow key={String(i._id)} item={i} signedInStudent={user?.role === "student"} />
            ))}
          </ListingList>
        ) : (
          <EmptyState title="No open internships right now" body="Check back soon — new roles are posted every week." />
        )}
      </section>
      <div className="mt-10">
        <ReportButton targetType="company" target={String(c._id)} label="Report this company" signedIn={!!user} />
      </div>
    </main>
  );
}
