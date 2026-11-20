import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { format } from "date-fns";
import { connectDB } from "@/lib/db";
import { Post } from "@/lib/models";
import { EmptyState } from "@/components/ui/empty";

export const metadata: Metadata = { title: "Career guides", description: "Practical advice on resumes, interviews and landing your first internship." };

export default async function Blog() {
  await connectDB();
  const posts = await Post.find({ published: true }).sort({ publishedAt: -1 }).limit(50).select("title slug excerpt cover publishedAt readMinutes tags").lean();
  const [lead, ...rest] = posts;
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-4xl font-bold tracking-[-0.03em]">Career guides</h1>
      <p className="mt-2 max-w-xl text-ink-muted">Straight answers on resumes, interviews and getting your first offer.</p>
      {!lead ? (
        <div className="mt-10">
          <EmptyState title="Guides are on the way" body="Our first articles will be here soon." />
        </div>
      ) : (
        <>
          <Link href={`/blog/${lead.slug}`} className="group mt-10 grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-center">
            {lead.cover?.url ? (
              <Image src={lead.cover.url} alt="" width={900} height={560} className="aspect-[16/10] w-full rounded-panel object-cover" />
            ) : (
              <div className="flex aspect-[16/10] items-end rounded-panel bg-ink p-8">
                <span className="font-display text-3xl font-bold text-marigold">{lead.tags?.[0] ?? "Guide"}</span>
              </div>
            )}
            <div>
              <h2 className="font-display text-3xl font-bold leading-tight tracking-[-0.02em] group-hover:underline group-hover:decoration-marigold group-hover:decoration-4 group-hover:underline-offset-4">{lead.title}</h2>
              <p className="mt-3 text-ink-soft">{lead.excerpt}</p>
              <p className="mt-4 text-sm text-ink-muted">
                {lead.publishedAt && format(lead.publishedAt, "d MMM yyyy")} · {lead.readMinutes} min read
              </p>
            </div>
          </Link>
          <ul className="mt-14 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((p) => (
              <li key={String(p._id)}>
                <Link href={`/blog/${p.slug}`} className="group block">
                  <h3 className="font-display text-xl font-semibold leading-snug group-hover:underline group-hover:decoration-marigold group-hover:decoration-[3px] group-hover:underline-offset-4">{p.title}</h3>
                  <p className="mt-2 line-clamp-3 text-[15px] text-ink-muted">{p.excerpt}</p>
                  <p className="mt-3 text-sm text-ink-muted">{p.readMinutes} min read</p>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
