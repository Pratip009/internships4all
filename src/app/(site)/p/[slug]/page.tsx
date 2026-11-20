import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { Page } from "@/lib/models";
import { Markdown } from "@/components/ui/markdown";

async function load(slug: string) {
  await connectDB();
  return Page.findOne({ slug, published: true }).lean();
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await load((await params).slug);
  return { title: p?.title ?? "Page not found" };
}

export default async function StaticPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await load((await params).slug);
  if (!p) notFound();
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-4xl font-bold tracking-[-0.03em]">{p.title}</h1>
      <p className="mt-2 text-sm text-ink-muted">Last updated {p.updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
      <Markdown source={p.body} className="mt-8" />
    </main>
  );
}
