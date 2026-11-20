import type { Metadata } from "next";
import Link from "next/link";
import { formatDistanceToNowStrict } from "date-fns";
import { Report, Internship, Application, Company, User } from "@/lib/models";
import { PageHeader } from "@/components/layout/dash-shell";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { Tabs } from "../search-bar";
import { ReportActions } from "./report-actions";

export const metadata: Metadata = { title: "Reports" };

export default async function Reports({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const status = sp.status ?? "open";
  const reports = await Report.find({ status }).sort({ createdAt: status === "open" ? 1 : -1 }).limit(100).lean();
  const ids = (t: string) => reports.filter((r) => r.targetType === t).map((r) => r.target);
  const [ints, apps, cos, reporters] = await Promise.all([
    Internship.find({ _id: { $in: ids("internship") } }).select("title status").lean(),
    Application.find({ _id: { $in: ids("application") } }).select("snapshot.name").lean(),
    Company.find({ _id: { $in: ids("company") } }).select("name").lean(),
    User.find({ _id: { $in: reports.map((r) => r.reporter) } }).select("name email role").lean(),
  ]);
  const label = new Map<string, { text: string; href: string }>([
    ...ints.map((i) => [String(i._id), { text: i.title, href: `/admin/internships/${i._id}` }] as const),
    ...apps.map((a) => [String(a._id), { text: `Application from ${a.snapshot?.name}`, href: `/admin/applications/${a._id}` }] as const),
    ...cos.map((c) => [String(c._id), { text: c.name, href: `/admin/companies/${c._id}` }] as const),
  ]);
  const who = new Map(reporters.map((u) => [String(u._id), u]));
  const [open, resolved, dismissed] = await Promise.all(["open", "resolved", "dismissed"].map((s) => Report.countDocuments({ status: s })));

  return (
    <>
      <PageHeader title="Reports" description="Listings, companies and applicants flagged by users. Oldest open reports first." />
      <Tabs current={status} params={sp} tabs={[{ key: "open", label: "Open", n: open }, { key: "resolved", label: "Resolved", n: resolved }, { key: "dismissed", label: "Dismissed", n: dismissed }]} />
      {reports.length ? (
        <ul className="space-y-3">
          {reports.map((r) => {
            const t = label.get(String(r.target));
            const u = who.get(String(r.reporter));
            return (
              <li key={String(r._id)} className="rounded-panel border border-line bg-paper-raised p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <Badge tone="bad">{r.reason}</Badge>
                      <Badge>{r.targetType}</Badge>
                      <span className="text-sm text-ink-muted">{formatDistanceToNowStrict(r.createdAt, { addSuffix: true })}</span>
                    </p>
                    <p className="mt-2 font-semibold">
                      {t ? (
                        <Link href={t.href} className="hover:underline">
                          {t.text}
                        </Link>
                      ) : (
                        <span className="text-ink-muted">Deleted item</span>
                      )}
                    </p>
                    {r.details && <p className="mt-1 whitespace-pre-line text-[15px] text-ink-soft">{r.details}</p>}
                    <p className="mt-2 text-sm text-ink-muted">
                      Reported by {u ? `${u.name} (${u.role}, ${u.email})` : "a deleted user"}
                    </p>
                    {r.resolution && <p className="mt-1 text-sm">Resolution: {r.resolution}</p>}
                  </div>
                  {r.status === "open" && <ReportActions id={String(r._id)} />}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title={status === "open" ? "No open reports" : "Nothing here"} body={status === "open" ? "When users flag something, it lands here." : undefined} />
      )}
    </>
  );
}
