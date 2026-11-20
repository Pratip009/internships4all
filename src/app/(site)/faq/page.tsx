import type { Metadata } from "next";
import { connectDB } from "@/lib/db";
import { Faq } from "@/lib/models";
import { EmptyState } from "@/components/ui/empty";

export const metadata: Metadata = { title: "Frequently asked questions" };

export default async function FaqPage() {
  await connectDB();
  const faqs = await Faq.find({ active: true }).sort({ order: 1 }).lean();
  const groups = [
    { key: "student", title: "For students" },
    { key: "employer", title: "For employers" },
    { key: "all", title: "General" },
  ];
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-4xl font-bold tracking-[-0.03em]">Questions, answered</h1>
      {!faqs.length && (
        <div className="mt-8">
          <EmptyState title="No FAQs yet" />
        </div>
      )}
      {groups.map((g) => {
        const list = faqs.filter((f) => f.audience === g.key);
        if (!list.length) return null;
        return (
          <section key={g.key} className="mt-12">
            <h2 className="mb-2 font-display text-xl font-semibold">{g.title}</h2>
            <div className="divide-y divide-line border-y border-line">
              {list.map((f) => (
                <details key={String(f._id)} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                    {f.question}
                    <span className="text-xl leading-none text-ink-muted transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 whitespace-pre-line leading-relaxed text-ink-muted">{f.answer}</p>
                </details>
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
