export const dynamic = "force-dynamic";
export const revalidate = 3600;

import type { MetadataRoute } from "next";
import { connectDB } from "@/lib/db";
import { Internship, Company, Post } from "@/lib/models";
import { liveFilter } from "@/lib/queries/internships";
import { appUrl } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  await connectDB();
  const [ints, cos, posts] = await Promise.all([
    Internship.find(liveFilter()).select("slug updatedAt").limit(5000).lean(),
    Company.find({ verificationStatus: "approved", suspended: false }).select("slug updatedAt").limit(5000).lean(),
    Post.find({ published: true }).select("slug updatedAt").lean(),
  ]);
  return [
    ...["", "/internships", "/companies", "/blog", "/faq", "/for-employers", "/es", "/es/empleadores", "/es/registro"].map((p) => ({ url: base + p, changeFrequency: "daily" as const })),
    ...ints.map((i) => ({ url: `${base}/internships/${i.slug}`, lastModified: i.updatedAt })),
    ...cos.map((c) => ({ url: `${base}/companies/${c.slug}`, lastModified: c.updatedAt })),
    ...posts.map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
