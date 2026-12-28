import Link from "next/link";

/** The Internships4All mark: a "4" that climbs, with an orange dot for the applicant. */
export function BrandMark({ size = 32, dark, className = "" }: { size?: number; dark?: boolean; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className={`shrink-0 ${className}`}>
      <rect width="64" height="64" rx="15" fill={dark ? "#FFFFFF" : "#1A47E5"} />
      <path fill={dark ? "#1A47E5" : "#FFFFFF"} fillRule="evenodd" d="M34 13H43V35H49V43H43V51H34V43H13V35.5Z M22.6 35H34V23.2Z" />
      <circle cx="17" cy="18.5" r="5" fill="#FF5C39" />
    </svg>
  );
}

export function Brand({ className = "", light, size = "md" }: { className?: string; light?: boolean; size?: "md" | "lg" }) {
  const markSize = size === "lg" ? 40 : 32;
  return (
    <Link href="/" aria-label="Internships4all home" className={`group inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark size={markSize} dark={light} className="transition-transform duration-300 group-hover:-rotate-6" />
      <span className={`font-display font-extrabold tracking-[-0.035em] ${size === "lg" ? "text-[26px]" : "text-[21px]"} ${light ? "text-white" : "text-ink"}`}>
        Internships<span className="text-marigold">4</span>all
      </span>
    </Link>
  );
}
