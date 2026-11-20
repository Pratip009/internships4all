import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ArrowLeft } from "lucide-react";
import { connectDB } from "@/lib/db";
import { Post } from "@/lib/models";
import { Markdown } from "@/components/ui/markdown";
import { ButtonLink } from "@/components/ui/button";

async function load(slug: string) {
  await connectDB();
  return Post.findOne({ slug, published: true }).lean();
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await load((await params).slug);
  return p ? { title: p.title, description: p.excerpt } : { title: "Article not found" };
}

export default async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const p = await load((await params).slug);
  if (!p) notFound();
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} /> Career guides
      </Link>
      <h1 className="mt-6 font-display text-[40px] font-bold leading-[1.08] tracking-[-0.03em]">{p.title}</h1>
      <p className="mt-4 text-sm text-ink-muted">
        {p.publishedAt && format(p.publishedAt, "d MMMM yyyy")} · {p.readMinutes} min read
      </p>
      {p.cover?.url && <Image src={p.cover.url} alt="" width={1200} height={700} className="mt-8 w-full rounded-panel" priority />}
      <Markdown source={p.body} className="mt-10" />
      <div className="mt-16 rounded-panel bg-ink p-8 text-white">
        <p className="font-display text-2xl font-bold">Ready to put this into practice?</p>
        <ButtonLink href="/internships" className="mt-5">
          Browse internships
        </ButtonLink>
      </div>
    </main>
  );
}
