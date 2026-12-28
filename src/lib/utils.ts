import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** The public site address. On Vercel, a missing or leftover localhost value falls back to the production domain. */
export const appUrl = () => {
  const set = process.env.NEXT_PUBLIC_APP_URL;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = vercel && (!set || set.includes("localhost")) ? `https://${vercel}` : set || "http://localhost:3000";
  return url.replace(/\/$/, "");
};
export const appName = () => process.env.NEXT_PUBLIC_APP_NAME ?? "Internships4all";

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function uniqueSuffix() {
  return Math.random().toString(36).slice(2, 7);
}

export function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function formatStipend(s?: { paid?: boolean; min?: number; max?: number; period?: string } | null) {
  if (!s || !s.paid) return "Unpaid";
  // Listings saved before the move to US hourly pay hold rupee amounts, so never show those as dollars.
  if (s.period !== "hour") return "Pay to be confirmed";
  const fmt = (n: number) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
  const per = "/hour";
  if (s.min && s.max && s.max !== s.min) return `${fmt(s.min)}–${fmt(s.max)}${per}`;
  if (s.min || s.max) return `${fmt((s.min || s.max)!)}${per}`;
  return "Paid";
}

export function initials(name?: string | null) {
  if (!name) return "?";
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
}

/** Convert mongoose lean docs (ObjectIds, Dates) into plain JSON-safe values for client components. */
export function serialize<T>(doc: T): T {
  return JSON.parse(JSON.stringify(doc));
}

export function toInt(v: unknown, fallback: number) {
  const n = Number.parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function safeRedirectPath(p: unknown, fallback = "/dashboard") {
  const s = typeof p === "string" ? p : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : fallback;
}
