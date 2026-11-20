import Link from "next/link";

/** The Internships4all mark: a "4" drawn as a route that ends at a marigold stop. */
export function BrandMark({ size = 32, dark, className = "" }: { size?: number; dark?: boolean; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className={`shrink-0 ${className}`}>
      <rect width="64" height="64" rx="17" fill={dark ? "#26365F" : "#16213E"} />
      <path d="M35 13 L12.5 39.5 H38 M35 13 V51.5" fill="none" stroke="#fff" strokeWidth="7.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="49.5" cy="39.5" r="5.6" fill="#F2B705" />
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
