import { ButtonLink } from "@/components/ui/button";
import { RouteTracker } from "@/components/ui/route-tracker";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6">
      <p className="font-display text-7xl font-extrabold tracking-tight text-ink">404</p>
      <h1 className="mt-3 font-display text-2xl font-bold">This page took a different route</h1>
      <p className="mt-2 text-ink-muted">The link may be old, or the listing may have closed.</p>
      <div className="my-8 max-w-sm opacity-70">
        <RouteTracker status="withdrawn" timeline={[{ status: "viewed" }]} compact />
      </div>
      <div className="flex gap-2">
        <ButtonLink href="/internships">Browse internships</ButtonLink>
        <ButtonLink href="/" variant="ghost">
          Go home
        </ButtonLink>
      </div>
    </main>
  );
}
