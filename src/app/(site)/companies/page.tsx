import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Search } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Company, Internship } from "@/lib/models";
import { liveFilter } from "@/lib/queries/internships";
import { CompanyLogo } from "@/components/ui/avatar";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty";
import { escapeRegex, toInt } from "@/lib/utils";

export const metadata: Metadata = { title: "Companies hiring interns" };

export default async function Companies({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  await connectDB();
  const page = toInt(sp.page, 1);
  const filter = { verificationStatus: "approved", suspended: false, ...(sp.q && { name: new RegExp(escapeRegex(sp.q.slice(0, 60)), "i") }) };
  const [companies, total] = await Promise.all([
    Company.find(filter).sort({ featured: -1, name: 1 }).skip((page - 1) * 24).limit(24).select("name slug logo tagline industry location").lean(),
    Company.countDocuments(filter),
  ]);
  const counts = await Internship.aggregate<{ _id: unknown; n: number }>([{ $match: { ...liveFilter(), company: { $in: companies.map((c) => c._id) } } }, { $group: { _id: "$company", n: { $sum: 1 } } }]);
  const countBy = new Map(counts.map((c) => [String(c._id), c.n]));
  return (
    <main id="main" className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-4xl font-bold tracking-[-0.03em]">Companies</h1>
      <p className="mt-2 text-ink-muted">Every company here has been verified by our team.</p>
      <form className="mt-6 flex max-w-md items-center gap-2 rounded-field border border-line bg-paper-raised px-3.5 focus-within:border-sky" role="search">
        <Search size={18} className="text-ink-muted" />
        <input name="q" defaultValue={sp.q} placeholder="Search companies" aria-label="Search companies" className="h-11 w-full bg-transparent outline-none" />
      </form>
      {companies.length ? (
        <ul className="mt-8 grid gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
          {companies.map((c) => (
            <li key={String(c._id)}>
              <Link href={`/companies/${c.slug}`} className="flex items-center gap-4 rounded-panel p-3 hover:bg-paper-raised">
                <CompanyLogo company={c} size={52} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <span className="truncate">{c.name}</span> <BadgeCheck size={15} className="shrink-0 text-sky" />
                  </span>
                  <span className="block truncate text-sm text-ink-muted">{c.tagline || [c.industry, c.location].filter(Boolean).join(" · ")}</span>
                  <span className="mt-0.5 block text-sm font-medium text-moss">{countBy.get(String(c._id)) ?? 0} open internship{countBy.get(String(c._id)) === 1 ? "" : "s"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8">
          <EmptyState title="No companies found" body="Try a different name." />
        </div>
      )}
      <Pagination page={page} pages={Math.ceil(total / 24)} basePath="/companies" params={sp} />
    </main>
  );
}
