import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { Internship, Company } from "@/lib/models";
import { PageHeader } from "@/components/layout/dash-shell";
import { CompanyLogo } from "@/components/ui/avatar";
import { ListingStatus } from "@/components/ui/status";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty";
import { SearchBar, Tabs } from "../search-bar";
import { ModerationButtons } from "./moderation";
import { escapeRegex, toInt } from "@/lib/utils";

export const metadata: Metadata = { title: "Internships" };

export default async function AdminInternships({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const page = toInt(sp.page, 1);
  const filter: Record<string, unknown> = {};
  if (sp.status === "featured") filter.featured = true;
  else if (sp.status === "expired") Object.assign(filter, { status: "published", deadline: { $lt: new Date(new Date().setHours(0, 0, 0, 0)) } });
  else if (sp.status) filter.status = sp.status;
  if (sp.q) {
    const rx = new RegExp(escapeRegex(sp.q.slice(0, 60)), "i");
    const cos = await Company.find({ name: rx }).select("_id").limit(200).lean();
    filter.$or = [{ title: rx }, { skills: rx }, { company: { $in: cos.map((c) => c._id) } }];
  }
  const counts = await Internship.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]);
  const c = Object.fromEntries(counts.map((x) => [x._id, x.n])) as Record<string, number>;
  const [list, total, featured] = await Promise.all([
    Internship.find(filter)
      .sort(sp.status === "pending" ? { updatedAt: 1 } : { createdAt: -1 })
      .skip((page - 1) * 25)
      .limit(25)
      .select("title slug status featured applicationsCount views deadline createdAt company")
      .populate<{ company: { name: string; logo?: { url?: string }; verificationStatus: string } }>("company", "name logo verificationStatus")
      .lean(),
    Internship.countDocuments(filter),
    Internship.countDocuments({ featured: true }),
  ]);
  return (
    <>
      <PageHeader title="Internships" description="Review new listings, feature the best ones and remove anything that breaks the rules." />
      <Tabs
        current={sp.status ?? ""}
        params={sp}
        tabs={[
          { key: "", label: "All", n: Object.values(c).reduce((a, b) => a + b, 0) },
          { key: "pending", label: "To review", n: c.pending ?? 0 },
          { key: "published", label: "Live", n: c.published ?? 0 },
          { key: "expired", label: "Past deadline" },
          { key: "closed", label: "Closed", n: c.closed ?? 0 },
          { key: "rejected", label: "Rejected", n: c.rejected ?? 0 },
          { key: "draft", label: "Drafts", n: c.draft ?? 0 },
          { key: "featured", label: "Featured", n: featured },
        ]}
      />
      <SearchBar placeholder="Title, skill or company" params={sp} />
      {list.length ? (
        <ul className="divide-y divide-line rounded-panel border border-line bg-paper-raised">
          {list.map((i) => (
            <li key={String(i._id)} className="flex flex-col gap-3 px-4 py-3.5 md:flex-row md:items-center">
              <Link href={`/admin/internships/${i._id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <CompanyLogo company={i.company} size={40} />
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-semibold hover:underline">{i.title}</span>
                    {i.featured && <Badge tone="warn">Featured</Badge>}
                  </span>
                  <span className="block truncate text-sm text-ink-muted">
                    {i.company?.name}
                    {i.company?.verificationStatus !== "approved" && " (unverified)"} · {i.applicationsCount} applicants · {i.views} views · closes {format(i.deadline, "d MMM")}
                  </span>
                </span>
              </Link>
              <ListingStatus status={i.status} />
              <ModerationButtons id={String(i._id)} status={i.status} featured={i.featured} compact />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Nothing here" body={sp.status === "pending" ? "No listings are waiting for review." : undefined} />
      )}
      <Pagination page={page} pages={Math.ceil(total / 25)} basePath="/admin/internships" params={sp} />
    </>
  );
}
