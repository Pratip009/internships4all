import { expandFields } from "./taxonomy-defaults";

/**
 * How well a student fits a listing, 0–100. Deterministic and cheap, so it can run on every list render.
 *   Skills 60 · work mode & location 15 · field preference 10 · profile readiness 15
 */
export type MatchStudent = {
  skills?: string[] | null;
  preferences?: { workModes?: string[] | null; locations?: string[] | null; categories?: string[] | null } | null;
  location?: string | null;
  completion?: number | null;
  hasResume?: boolean;
  resumeText?: string | null;
};
export type MatchListing = { skills?: string[] | null; workMode?: string | null; location?: string | null; category?: string | null };
export type MatchResult = { score: number; matched: string[]; missing: string[]; label: "Strong" | "Good" | "Fair" | "Low" };

const norm = (s: string) => s.toLowerCase().replace(/\.js$/, "").replace(/[^a-z0-9+#]/g, "");

export function computeMatch(st: MatchStudent, li: MatchListing): MatchResult {
  const want = (li.skills ?? []).filter(Boolean);
  const have = new Set((st.skills ?? []).map(norm));
  const resume = (st.resumeText ?? "").toLowerCase();
  const matched: string[] = [];
  const missing: string[] = [];
  for (const s of want) {
    const n = norm(s);
    // A skill counts if it's on the profile, or (for employers ranking) mentioned in the resume text.
    if (have.has(n) || [...have].some((h) => h.length > 2 && (h.includes(n) || n.includes(h))) || (resume && n.length > 1 && resume.includes(s.toLowerCase()))) matched.push(s);
    else missing.push(s);
  }
  const skillPart = want.length ? (matched.length / want.length) * 60 : 40;

  let place = 7;
  const modes = st.preferences?.workModes ?? [];
  const locs = [...(st.preferences?.locations ?? []), st.location ?? ""].filter(Boolean).map((l) => l.toLowerCase());
  if (li.workMode === "remote") place = 15;
  else if (locs.some((l) => (li.location ?? "").toLowerCase().includes(l.split(",")[0]!.trim()))) place = 15;
  else if (modes.length && li.workMode && !modes.includes(li.workMode)) place = 2;

  const cats = expandFields(st.preferences?.categories ?? []);
  const field = !cats.length ? 6 : cats.includes(li.category ?? "") ? 10 : 2;
  const ready = Math.min(15, ((st.completion ?? 0) / 100) * 10 + (st.hasResume ? 5 : 0));

  const score = Math.round(Math.max(0, Math.min(100, skillPart + place + field + ready)));
  return { score, matched, missing, label: score >= 80 ? "Strong" : score >= 60 ? "Good" : score >= 40 ? "Fair" : "Low" };
}
