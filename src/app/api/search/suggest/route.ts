import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Internship, Company } from "@/lib/models";
import { liveFilter } from "@/lib/queries/internships";
import { getTaxonomy } from "@/lib/taxonomy";
import { escapeRegex } from "@/lib/utils";

export const runtime = "nodejs";

type Item = { type: "role" | "skill" | "field" | "company"; label: string; href?: string };

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 40);
  if (q.length < 2) return NextResponse.json({ items: [] });
  await connectDB();
  const starts = new RegExp(`^${escapeRegex(q)}`, "i");
  const contains = new RegExp(escapeRegex(q), "i");
  const [titles, skills, companies, fields] = await Promise.all([
    Internship.aggregate<{ _id: string; n: number }>([{ $match: { ...liveFilter(), title: contains } }, { $group: { _id: "$title", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 5 }]),
    Internship.aggregate<{ _id: string; n: number }>([{ $match: { ...liveFilter(), skills: starts } }, { $unwind: "$skills" }, { $match: { skills: starts } }, { $group: { _id: "$skills", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 4 }]),
    Company.find({ name: contains, verificationStatus: "approved", suspended: false }).select("name slug").limit(3).lean(),
    getTaxonomy("category"),
  ]);
  const items: Item[] = [
    ...titles.map((t) => ({ type: "role" as const, label: t._id })),
    ...skills.map((s) => ({ type: "skill" as const, label: s._id })),
    ...fields.filter((f) => contains.test(f)).slice(0, 2).map((f) => ({ type: "field" as const, label: f, href: `/internships?category=${encodeURIComponent(f)}` })),
    ...companies.map((c) => ({ type: "company" as const, label: c.name, href: `/companies/${c.slug}` })),
  ];
  const seen = new Set<string>();
  return NextResponse.json(
    { items: items.filter((i) => !seen.has(i.label.toLowerCase()) && seen.add(i.label.toLowerCase())).slice(0, 10) },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } },
  );
}
