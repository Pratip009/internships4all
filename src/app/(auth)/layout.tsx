import { Brand } from "@/components/layout/brand";
import { RouteTracker } from "@/components/ui/route-tracker";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(420px,0.9fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Brand />
        <main id="main" className="flex flex-1 items-center py-10">
          <div className="mx-auto w-full max-w-[420px]">{children}</div>
        </main>
      </div>
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-marigold/20 blur-3xl" aria-hidden />
        <p className="relative max-w-md font-display text-[40px] font-bold leading-[1.05] tracking-[-0.03em]">Know where every application stands.</p>
        <div className="relative rounded-panel bg-white/[0.06] p-6 ring-1 ring-white/10 [&_*]:!text-white/90 [&_.bg-line]:!bg-white/20 [&_.bg-paper-raised]:!bg-ink">
          <p className="mb-5 text-sm text-white/70">Product Design Intern · Shortlisted</p>
          <RouteTracker status="shortlisted" timeline={[{ status: "submitted" }, { status: "viewed" }, { status: "shortlisted" }]} />
        </div>
        <p className="relative text-sm text-white/50">Verified companies. Stipends shown upfront. Never a fee to apply.</p>
      </aside>
    </div>
  );
}
