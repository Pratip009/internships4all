import "server-only";
import { StudentProfile, User } from "@/lib/models";
import { profileCompletion } from "@/lib/profile";

/** Records a listing view; called from the listing page for signed-in students. */
export async function recordView(userId: string, internshipId: string) {
  await StudentProfile.updateOne({ user: userId }, { $pull: { recentlyViewed: { internship: internshipId } } });
  await StudentProfile.updateOne(
    { user: userId },
    { $push: { recentlyViewed: { $each: [{ internship: internshipId, at: new Date() }], $position: 0, $slice: 12 } } },
  );
}

export async function refreshCompletion(userId: string) {
  const [profile, user] = await Promise.all([StudentProfile.findOne({ user: userId }), User.findById(userId).select("image")]);
  if (!profile) return;
  profile.completion = profileCompletion(profile.toObject(), Boolean(user?.image)).percent;
  await profile.save();
}

import { analyseResume } from "@/lib/resume/process";

/** Reads a resume and stores the draft import + feedback. Never throws. */
export async function runResumeAnalysis(userId: string, buf: Buffer) {
  try {
    const r = await analyseResume(buf);
    await StudentProfile.updateOne(
      { user: userId },
      { "resume.text": r.text, resumeImport: { status: "ready", source: r.source, parsed: r.parsed, feedback: r.feedback, error: "", at: new Date() } },
    );
  } catch (e) {
    await StudentProfile.updateOne(
      { user: userId },
      { resumeImport: { status: "failed", source: "", parsed: null, feedback: null, error: e instanceof Error ? e.message.slice(0, 300) : "We couldn't read this resume.", at: new Date() } },
    );
  }
}
