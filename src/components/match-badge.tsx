import { cn } from "@/lib/utils";

export function MatchBadge({ score, className }: { score: number; className?: string }) {
  const tone = score >= 80 ? "bg-moss-soft text-moss" : score >= 60 ? "bg-sky-soft text-sky" : score >= 40 ? "bg-marigold-soft text-[#7A5B00]" : "bg-paper-sunk text-ink-muted";
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-semibold", tone, className)} title="How well your profile fits this internship">
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
        <circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
        <circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray={`${(score / 100) * 28.3} 28.3`} transform="rotate(-90 6 6)" strokeLinecap="round" />
      </svg>
      {score}% match
    </span>
  );
}
