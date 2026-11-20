import "server-only";
import { StudentProfile } from "@/lib/models";
import { computeMatch, type MatchListing, type MatchStudent } from "@/lib/match";

/** Loads what the match score needs for a student, once per request. */
export async function studentMatcher(userId: string | null | undefined) {
  if (!userId) return { saved: new Set<string>(), match: (_: MatchListing) => undefined };
  const p = await StudentProfile.findOne({ user: userId }).select("skills preferences location completion resume.url saved").lean();
  const st: MatchStudent = { skills: p?.skills, preferences: p?.preferences, location: p?.location, completion: p?.completion, hasResume: Boolean(p?.resume?.url) };
  return { saved: new Set((p?.saved ?? []).map(String)), match: (l: MatchListing) => computeMatch(st, l), profile: p };
}
