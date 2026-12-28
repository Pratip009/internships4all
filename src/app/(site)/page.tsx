import Link from "next/link";
import { Search, MapPin, BadgeCheck, ShieldCheck, MessageSquareText, Sparkles } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Internship, Company, Testimonial, Faq } from "@/lib/models";
import { studentMatcher } from "@/lib/queries/match-context";
import { liveFilter, LIST_FIELDS } from "@/lib/queries/internships";
import { getCurrentUser } from "@/lib/session";
import { getTaxonomy } from "@/lib/taxonomy";
import { InternshipRow, ListingList } from "@/components/internship-row";
import { RouteTracker } from "@/components/ui/route-tracker";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { CompanyLogo, Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty";
import { MIN_ROLES_TO_SHOW_COUNT } from "@/lib/constants";
import { expandFields } from "@/lib/taxonomy-defaults";
import { SearchSuggest } from "@/components/search-suggest";

export default async function Home() {
  await connectDB();
  const user = await getCurrentUser();
  const [fresh, liveCount, companyCount, featuredCompanies, testimonials, faqs, categories, catCounts] = await Promise.all([
    Internship.find(liveFilter()).sort({ featured: -1, publishedAt: -1 }).limit(6).select(LIST_FIELDS).populate("company", "name slug logo verificationStatus").lean(),
    Internship.countDocuments(liveFilter()),
    Company.countDocuments({ verificationStatus: "approved", suspended: false }),
    Company.find({ featured: true, verificationStatus: "approved", suspended: false }).limit(8).select("name slug logo tagline industry").lean(),
    Testimonial.find({ active: true }).sort({ order: 1 }).limit(3).lean(),
    Faq.find({ active: true }).sort({ order: 1 }).limit(4).lean(),
    getTaxonomy("category"),
    Internship.aggregate<{ _id: string; n: number }>([{ $match: liveFilter() }, { $group: { _id: "$category", n: { $sum: 1 } } }]),
  ]);
  const isStudent = user?.role === "student";
  const { saved: savedIds, match } = await studentMatcher(isStudent ? user!.id : null);
  const showCounts = liveCount >= MIN_ROLES_TO_SHOW_COUNT;
  const countBy = new Map(catCounts.map((c) => [c._id, c.n]));
  countBy.set("Healthcare", expandFields(["Healthcare"]).reduce((n, c) => n + (countBy.get(c) ?? 0), 0));

  return (
    <main id="main">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:pb-24 lg:pt-20">
          <div>
            <h1 className="font-display text-[44px] font-extrabold leading-[0.98] tracking-[-0.045em] text-ink sm:text-[64px] lg:text-[76px]">
              Find the internship that starts everything.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
              Paid internships and healthcare externships in Jersey City and Hudson County, from verified companies — and a clear answer on every application you send.
            </p>

            <form action="/internships" className="mt-9 flex max-w-2xl flex-col gap-2 rounded-panel border border-line bg-paper-raised p-2 shadow-lift sm:flex-row sm:items-center" role="search">
              <SearchSuggest placeholder="Role, skill or company" className="px-3" />
              <span className="hidden h-8 w-px bg-line sm:block" />
              <label className="flex items-center gap-2.5 px-3 sm:w-48">
                <MapPin size={20} className="shrink-0 text-ink-muted" />
                <span className="sr-only">City</span>
                <input name="location" placeholder="City or remote" className="h-12 w-full bg-transparent text-[16px] outline-none placeholder:text-ink-muted/80" />
              </label>
              <button type="submit" className={buttonClass("primary", "lg", "sm:px-7")}>
                Search
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
              <span>Popular:</span>
              {["Medical assistant", "Phlebotomy", "Medical billing", "Marketing"].map((t) => (
                <Link key={t} href={`/internships?q=${encodeURIComponent(t)}`} className="rounded-full border border-line px-3 py-1 text-ink-soft hover:border-ink/40 hover:text-ink">
                  {t}
                </Link>
              ))}
              <Link href="/internships?mode=remote" className="rounded-full border border-line px-3 py-1 text-ink-soft hover:border-ink/40 hover:text-ink">
                Work from home
              </Link>
            </div>
          </div>

          {/* The route: what applying here feels like */}
          <div className="relative">
            <div className="absolute -right-24 -top-16 h-72 w-72 rounded-full bg-marigold/25 blur-3xl" aria-hidden />
            <div className="relative rounded-[28px] border border-line bg-paper-raised p-6 shadow-lift sm:p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-ink font-display text-lg font-bold text-marigold">S</span>
                <div>
                  <p className="font-display text-lg font-semibold leading-tight">Medical Assistant Extern</p>
                  <p className="text-sm text-ink-muted">Sample clinic · Journal Square, Jersey City</p>
                </div>
              </div>
              <div className="mt-7">
                <RouteTracker status="interview" animate timeline={[{ status: "submitted", at: "2026-11-02T12:00:00Z" }, { status: "viewed", at: "2026-11-03T12:00:00Z" }, { status: "shortlisted", at: "2026-11-06T12:00:00Z" }, { status: "interview", at: "2026-11-09T12:00:00Z" }]} />
              </div>
              <div className="mt-7 rounded-panel bg-paper p-4">
                <p className="text-sm font-semibold text-ink">Interview on Thursday, 11:30 am</p>
                <p className="mt-1 text-sm text-ink-muted">Video call · 30 minutes · Link in your dashboard</p>
              </div>
              <p className="mt-5 text-sm text-ink-muted">Every application shows exactly where it stands. No more sending resumes into silence.</p>
            </div>
          </div>
        </div>
        <div className="border-t border-line bg-paper-raised/60">
          <dl className="mx-auto flex max-w-7xl flex-wrap gap-x-12 gap-y-3 px-4 py-5 text-sm sm:px-6">
            {showCounts ? (
              <>
                <div className="flex items-baseline gap-2">
                  <dt className="sr-only">Open internships</dt>
                  <dd className="font-display text-2xl font-bold">{liveCount.toLocaleString("en-US")}</dd>
                  <span className="text-ink-muted">open roles</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <dt className="sr-only">Verified companies</dt>
                  <dd className="font-display text-2xl font-bold">{companyCount.toLocaleString("en-US")}</dd>
                  <span className="text-ink-muted">verified companies</span>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2 text-ink-muted">
                <BadgeCheck size={18} className="text-sky" /> Every company checked by our team
              </div>
            )}
            <div className="flex items-center gap-2 text-ink-muted">
              <ShieldCheck size={18} className="text-moss" /> Students never pay to apply
            </div>
          </dl>
        </div>
      </section>

      {/* Fresh listings */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-[-0.02em]">Fresh this week</h2>
            <p className="mt-1 text-ink-muted">Newly posted roles, featured ones first.</p>
          </div>
          <Link href="/internships" className="shrink-0 text-[15px] font-semibold text-sky hover:underline">
            View all internships
          </Link>
        </div>
        {fresh.length ? (
          <ListingList>
            {fresh.map((i) => (
              <InternshipRow key={String(i._id)} item={i} saved={savedIds.has(String(i._id))} signedInStudent={isStudent} match={isStudent ? match(i) : undefined} />
            ))}
          </ListingList>
        ) : (
          <EmptyState title="New listings are on their way" body="Companies are setting up right now. Create your profile so we can alert you the moment a match is posted." action={<ButtonLink href="/register">Create a profile</ButtonLink>} />
        )}
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <h2 className="font-display text-3xl font-bold tracking-[-0.02em]">Explore by field</h2>
        <div className="mt-6 flex flex-wrap gap-2.5">
          {categories.map((c) => (
            <Link
              key={c}
              href={`/internships?category=${encodeURIComponent(c)}`}
              className="group inline-flex items-center gap-2 rounded-full border border-line bg-paper-raised px-4 py-2 text-[15px] font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
            >
              {c}
              {showCounts && <span className="ml-1 rounded-full bg-paper-sunk px-2 py-0.5 text-xs font-semibold text-ink-soft group-hover:bg-marigold group-hover:text-ink">{countBy.get(c) ?? 0}</span>}
            </Link>
          ))}
        </div>
      </section>

      {/* How it works — a real sequence */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-[-0.02em] sm:text-4xl">From profile to offer in three steps</h2>
            <p className="mt-3 text-ink-muted">Build your profile once. Every application after that takes about two minutes.</p>
          </div>
          <ol className="grid gap-8 sm:grid-cols-3">
            {[
              { icon: Sparkles, title: "Build your profile", body: "Add skills, projects and a PDF resume. Your profile strength shows exactly what to add next." },
              { icon: BadgeCheck, title: "Apply to verified roles", body: "Every company is checked by our team. Apply with your saved profile or a tailored resume." },
              { icon: MessageSquareText, title: "Hear back, every time", body: "Track each application stop by stop, message employers and get interview invites by email." },
            ].map((s, i) => (
              <li key={s.title} className="relative">
                <span className="font-display text-5xl font-extrabold text-marigold">{i + 1}</span>
                <h3 className="mt-2 font-display text-lg font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Featured companies */}
      {featuredCompanies.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="font-display text-3xl font-bold tracking-[-0.02em]">Companies hiring interns</h2>
            <Link href="/companies" className="text-[15px] font-semibold text-sky hover:underline">
              All companies
            </Link>
          </div>
          <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
            {featuredCompanies.map((c) => (
              <Link key={String(c._id)} href={`/companies/${c.slug}`} className="flex items-center gap-3 rounded-panel p-3 hover:bg-paper-raised">
                <CompanyLogo company={c} size={48} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{c.name}</span>
                  <span className="block truncate text-sm text-ink-muted">{c.tagline || c.industry}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
          <h2 className="font-display text-3xl font-bold tracking-[-0.02em]">Students who started here</h2>
          <div className="mt-8 grid gap-10 md:grid-cols-3">
            {testimonials.map((t) => (
              <figure key={String(t._id)} className="border-l-[3px] border-marigold pl-5">
                <blockquote className="text-[17px] leading-relaxed text-ink">“{t.quote}”</blockquote>
                <figcaption className="mt-4 flex items-center gap-3">
                  <Avatar src={t.photo?.url} name={t.name} size={40} />
                  <span>
                    <span className="block font-semibold">{t.name}</span>
                    <span className="block text-sm text-ink-muted">{t.role}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Employer CTA */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <div className="grid gap-8 overflow-hidden rounded-[28px] bg-ink p-8 text-white sm:p-12 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-[-0.02em] sm:text-4xl">Hiring interns? Post your first role free.</h2>
            <p className="mt-3 max-w-lg text-white/70">Reach students who've already built complete profiles. Shortlist, schedule interviews and message candidates from one pipeline.</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <ButtonLink href="/register?role=employer" size="lg">
              Start hiring
            </ButtonLink>
            <ButtonLink href="/for-employers" size="lg" variant="ghost" className="text-white hover:bg-white/10">
              How it works
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* FAQ teaser */}
      {faqs.length > 0 && (
        <section className="mx-auto max-w-3xl px-4 pt-24 sm:px-6">
          <h2 className="font-display text-3xl font-bold tracking-[-0.02em]">Questions, answered</h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <details key={String(f._id)} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
                  {f.question}
                  <span className="text-xl leading-none text-ink-muted transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink-muted">{f.answer}</p>
              </details>
            ))}
          </div>
          <Link href="/faq" className="mt-4 inline-block text-[15px] font-semibold text-sky hover:underline">
            Read all FAQs
          </Link>
        </section>
      )}
    </main>
  );
}
