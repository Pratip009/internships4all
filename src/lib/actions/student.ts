"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { StudentProfile, Internship, Application, User, Company } from "@/lib/models";
import { ActionError, actionUser } from "@/lib/session";
import { profileCompletion } from "@/lib/profile";
import { notify } from "@/lib/notify";
import { destroyAsset, signedResumeUrl } from "@/lib/cloudinary";
import { runResumeAnalysis } from "@/lib/student-service";
import { extractPdfText } from "@/lib/resume/extract";
import { parsedResumeSchema } from "@/lib/resume/schema";
import { computeMatch } from "@/lib/match";
import { rateLimit } from "@/lib/rate-limit";
import { invalid, optUrl, reqStr, str, jsonField, type ActionState } from "@/lib/validation";
import { appUrl } from "@/lib/utils";
import { safe } from "./_safe";

const year = z.coerce.number().int().min(1950).max(2100).optional().or(z.literal("").transform(() => undefined));
const cleanList = (max: number, each = 60) =>
  z.array(z.string().trim().min(1).max(each)).max(max).transform((a) => [...new Map(a.map((s) => [s.toLowerCase(), s])).values()]);

const profileSchema = z.object({
  headline: str(140).default(""),
  about: str(2000).default(""),
  phone: z.string().trim().max(20).regex(/^[+\d\s()-]*$/, "Use digits, spaces and + only.").default(""),
  location: str(120).default(""),
  college: str(160).default(""),
  graduationYear: year,
  skills: cleanList(40),
  achievements: z.array(str(300)).max(20).default([]),
  links: z.object({ linkedin: optUrl, github: optUrl, portfolio: optUrl }),
  education: z
    .array(
      z.object({
        institution: reqStr("Institution", 160),
        degree: reqStr("Degree", 120),
        field: str(120).default(""),
        startYear: year,
        endYear: year,
        grade: str(40).default(""),
      }),
    )
    .max(10),
  experience: z
    .array(
      z.object({
        title: reqStr("Role", 120),
        company: reqStr("Company", 120),
        startDate: str(20).default(""),
        endDate: str(20).default(""),
        current: z.boolean().default(false),
        description: str(1500).default(""),
      }),
    )
    .max(15),
  projects: z.array(z.object({ title: reqStr("Project title", 120), link: optUrl, description: str(1500).default("") })).max(15),
  certifications: z
    .array(z.object({ name: reqStr("Certification", 160), issuer: str(120).default(""), year, link: optUrl }))
    .max(20),
  preferences: z.object({
    workModes: z.array(z.enum(["remote", "onsite", "hybrid"])).max(3).default([]),
    locations: cleanList(10),
    categories: cleanList(10, 80),
  }),
});

export type ProfileInput = z.input<typeof profileSchema>;

export async function saveProfileAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = profileSchema.safeParse(jsonField(fd, "payload", {}));
  if (!parsed.success) return invalid(parsed.error);
  return safe(async () => {
    const me = await actionUser("student");
    const profile = await StudentProfile.findOneAndUpdate({ user: me.id }, { $set: parsed.data }, { upsert: true, new: true });
    const { percent } = profileCompletion(profile.toObject(), Boolean(me.image));
    profile.completion = percent;
    await profile.save();
    revalidatePath("/student");
    return { ok: true, message: "Profile saved.", data: { completion: percent } };
  });
}

export async function removeResumeAction(): Promise<ActionState> {
  return safe(async () => {
    const me = await actionUser("student");
    const profile = await StudentProfile.findOne({ user: me.id });
    if (!profile?.resume?.publicId) return { ok: true };
    // Applications keep pointing at the file, so only delete it from storage if no application uses it.
    const inUse = await Application.exists({ student: me.id, "resume.publicId": profile.resume.publicId });
    if (!inUse) await destroyAsset(profile.resume.publicId, "resume");
    profile.set("resume", { url: "", publicId: "", name: "", bytes: 0, uploadedAt: undefined });
    profile.completion = profileCompletion(profile.toObject(), Boolean(me.image)).percent;
    await profile.save();
    revalidatePath("/student/profile");
    return { ok: true, message: "Resume removed." };
  });
}

export async function toggleSaveAction(internshipId: string): Promise<{ saved: boolean; error?: string }> {
  try {
    const me = await actionUser("student");
    if (!isValidObjectId(internshipId)) return { saved: false, error: "Listing not found." };
    await connectDB();
    const profile = await StudentProfile.findOne({ user: me.id }).select("saved");
    const has = profile?.saved?.some((id) => String(id) === internshipId);
    await StudentProfile.updateOne(
      { user: me.id },
      has ? { $pull: { saved: internshipId } } : { $addToSet: { saved: internshipId } },
      { upsert: true },
    );
    revalidatePath("/student/saved");
    return { saved: !has };
  } catch (e) {
    return { saved: false, error: e instanceof ActionError ? e.message : "Sign in as a student to save listings." };
  }
}

export async function applyAction(internshipId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  let applicationId = "";
  const res = await safe(async () => {
    const me = await actionUser("student");
    if (!me.emailVerified) throw new ActionError("Confirm your email before applying.");
    if (!isValidObjectId(internshipId)) throw new ActionError("Listing not found.");

    const internship = await Internship.findById(internshipId);
    if (!internship || internship.status !== "published") throw new ActionError("This internship is no longer accepting applications.");
    const endOfDeadline = new Date(internship.deadline);
    endOfDeadline.setHours(23, 59, 59, 999);
    if (endOfDeadline < new Date()) throw new ActionError("The deadline for this internship has passed.");
    if (await Application.exists({ internship: internship._id, student: me.id })) throw new ActionError("You've already applied to this internship.");

    const profile = await StudentProfile.findOne({ user: me.id }).select("+resume.text").lean();
    const resumeChoice = String(fd.get("resumeChoice") ?? "profile");
    let resume: { url: string; publicId: string; name: string; custom: boolean };
    if (resumeChoice === "custom") {
      const publicId = String(fd.get("customResumePublicId") ?? "");
      const url = String(fd.get("customResumeUrl") ?? "");
      const name = String(fd.get("customResumeName") ?? "Resume.pdf").slice(0, 120);
      // The upload route stores files under a folder named after the uploader, so this proves ownership.
      if (!publicId.startsWith(`internships4all/resumes/${me.id}/`) || !url.startsWith("https://res.cloudinary.com/"))
        return { ok: false, fieldErrors: { resume: "Upload a PDF resume for this application." } };
      resume = { url, publicId, name, custom: true };
    } else {
      if (!profile?.resume?.url) return { ok: false, fieldErrors: { resume: "Your profile has no resume yet. Upload one for this application." } };
      resume = { url: profile.resume.url, publicId: profile.resume.publicId ?? "", name: profile.resume.name || "Resume.pdf", custom: false };
    }

    const coverLetter = String(fd.get("coverLetter") ?? "").trim().slice(0, 4000);
    const fieldErrors: Record<string, string> = {};
    const answers = internship.questions.map((q) => {
      const answer = String(fd.get(`q_${q._id}`) ?? "").trim().slice(0, 3000);
      if (q.required && !answer) fieldErrors[`q_${q._id}`] = "This question needs an answer.";
      return { questionId: String(q._id), prompt: q.prompt, answer };
    });
    if (Object.keys(fieldErrors).length) return { ok: false, error: "Answer the required questions.", fieldErrors };

    const match = computeMatch(
      { skills: profile?.skills ?? [], preferences: profile?.preferences, location: profile?.location, completion: profile?.completion, hasResume: true },
      internship,
    );
    const app = await Application.create({
      matchScore: match.score,
      resumeText: resume.custom ? "" : profile?.resume?.text ?? "",
      internship: internship._id,
      company: internship.company,
      student: me.id,
      resume,
      coverLetter,
      answers,
      snapshot: {
        name: me.name,
        email: me.email,
        phone: profile?.phone ?? "",
        headline: profile?.headline ?? "",
        college: profile?.college ?? "",
        skills: profile?.skills ?? [],
        location: profile?.location ?? "",
      },
      status: "submitted",
      timeline: [{ status: "submitted", at: new Date() }],
    });
    applicationId = String(app._id);
    if (resume.custom) {
      // Make tailored resumes searchable by the employer too.
      const appId = app._id, pid = resume.publicId;
      after(async () => {
        try {
          const r = await fetch(signedResumeUrl(pid));
          if (r.ok) await Application.updateOne({ _id: appId }, { resumeText: await extractPdfText(Buffer.from(await r.arrayBuffer())) });
        } catch (e) {
          console.error("[apply] resume text extraction failed", e);
        }
      });
    }
    await Internship.updateOne({ _id: internship._id }, { $inc: { applicationsCount: 1 } });

    const company = await Company.findById(internship.company).select("owner name").lean();
    await Promise.all([
      notify({
        user: me.id,
        type: "application_submitted",
        title: `Application sent to ${company?.name ?? "the company"}`,
        body: `You applied for ${internship.title}. We'll let you know when the status changes.`,
        link: `/student/applications/${app._id}`,
        email: {
          pref: "emailStatusUpdates",
          subject: `Application received: ${internship.title}`,
          blocks: [
            { kind: "p", text: `Your application for ${internship.title} at ${company?.name ?? "the company"} was submitted.` },
            { kind: "facts", rows: [["Role", internship.title], ["Company", company?.name ?? ""], ["Status", "Applied"]] },
            { kind: "button", label: "Track this application", href: `${appUrl()}/student/applications/${app._id}` },
          ],
        },
      }),
      company &&
        notify({
          user: company.owner,
          type: "new_application",
          title: `New applicant for ${internship.title}`,
          body: `${me.name} just applied.`,
          link: `/employer/applications/${app._id}`,
          email: { pref: "emailNewApplications", subject: `New applicant: ${me.name} for ${internship.title}` },
        }),
    ]);
  });
  if (res.ok && applicationId) redirect(`/student/applications/${applicationId}?applied=1`);
  return res;
}

export async function withdrawAction(applicationId: string): Promise<ActionState> {
  return safe(async () => {
    const me = await actionUser("student");
    const app = await Application.findOne({ _id: applicationId, student: me.id }).populate<{ internship: { title: string } }>("internship", "title");
    if (!app) throw new ActionError("Application not found.");
    if (["hired", "rejected", "withdrawn"].includes(app.status)) throw new ActionError("This application can't be withdrawn now.");
    app.status = "withdrawn";
    app.timeline.push({ status: "withdrawn", at: new Date() });
    await app.save();
    const company = await Company.findById(app.company).select("owner").lean();
    if (company)
      await notify({
        user: company.owner,
        type: "application_withdrawn",
        title: `${app.snapshot?.name ?? "A candidate"} withdrew their application`,
        body: app.internship.title,
        link: `/employer/applications/${app._id}`,
      });
    revalidatePath(`/student/applications/${applicationId}`);
    return { ok: true, message: "Application withdrawn." };
  });
}


/* ---------- Resume auto-fill ---------- */

const IMPORT_SECTIONS = ["basics", "links", "skills", "education", "experience", "projects", "certifications", "achievements"] as const;
type ImportSection = (typeof IMPORT_SECTIONS)[number];

/**
 * Merge the reviewed resume data into the profile.
 * Basics only fill empty fields unless `overwrite` is on; lists are appended without duplicates.
 */
export async function applyResumeImportAction(sections: string[], overwrite: boolean): Promise<ActionState> {
  return safe(async () => {
    const me = await actionUser("student");
    const profile = await StudentProfile.findOne({ user: me.id });
    if (!profile || profile.resumeImport?.status !== "ready") throw new ActionError("There's nothing to import. Upload your resume first.");
    const r = parsedResumeSchema.parse(profile.resumeImport.parsed ?? {});
    const want = new Set(sections.filter((x): x is ImportSection => (IMPORT_SECTIONS as readonly string[]).includes(x)));
    const fill = (cur: string | null | undefined, next: string) => (next && (overwrite || !cur) ? next : cur ?? "");
    const key = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, "");
    const mergeBy = <T,>(existing: T[], incoming: T[], k: (x: T) => string) => {
      const seen = new Set(existing.map(k));
      return [...existing, ...incoming.filter((x) => !seen.has(k(x)) && seen.add(k(x)))];
    };

    if (want.has("basics")) {
      profile.headline = fill(profile.headline, r.headline);
      profile.about = fill(profile.about, r.about);
      profile.phone = fill(profile.phone, r.phone.replace(/[^\d+\s()-]/g, "").slice(0, 20));
      profile.location = fill(profile.location, r.location);
      if (!profile.college || overwrite) profile.college = r.education[0]?.institution ?? profile.college;
      const grad = r.education.map((e) => e.endYear).filter(Boolean).sort().pop();
      if (grad && (!profile.graduationYear || overwrite)) profile.graduationYear = grad;
    }
    if (want.has("links")) {
      const L = profile.links ?? { linkedin: "", github: "", portfolio: "" };
      profile.set("links", { linkedin: fill(L.linkedin, r.links.linkedin), github: fill(L.github, r.links.github), portfolio: fill(L.portfolio, r.links.portfolio) });
    }
    if (want.has("skills")) profile.skills = mergeBy(profile.skills ?? [], r.skills, key).slice(0, 40);
    if (want.has("achievements")) profile.achievements = mergeBy(profile.achievements ?? [], r.achievements, key).slice(0, 20);
    if (want.has("education")) profile.set("education", mergeBy(profile.toObject().education ?? [], r.education as never[], (e: { institution: string; degree: string }) => key(e.institution + e.degree)).slice(0, 10));
    if (want.has("experience"))
      profile.set("experience", mergeBy(profile.toObject().experience ?? [], r.experience.map((e) => ({ ...e, startDate: e.startDate ?? "", endDate: e.endDate ?? "" })) as never[], (e: { title: string; company: string }) => key(e.title + e.company)).slice(0, 15));
    if (want.has("projects")) profile.set("projects", mergeBy(profile.toObject().projects ?? [], r.projects as never[], (p: { title: string }) => key(p.title)).slice(0, 15));
    if (want.has("certifications")) profile.set("certifications", mergeBy(profile.toObject().certifications ?? [], r.certifications as never[], (c: { name: string }) => key(c.name)).slice(0, 20));

    profile.set("resumeImport.status", "applied");
    profile.set("resumeImport.appliedAt", new Date());
    profile.completion = profileCompletion(profile.toObject(), Boolean(me.image)).percent;
    await profile.save();
    revalidatePath("/student/profile");
    revalidatePath("/student");
    return { ok: true, message: `Imported into your profile. You're now ${profile.completion}% complete.` };
  });
}

export async function dismissResumeImportAction(): Promise<ActionState> {
  return safe(async () => {
    const me = await actionUser("student");
    await StudentProfile.updateOne({ user: me.id }, { "resumeImport.status": "dismissed" });
    revalidatePath("/student/profile");
  });
}

/** Re-read the current resume (e.g. after adding an AI key, or if the first attempt failed). */
export async function rescanResumeAction(): Promise<ActionState> {
  return safe(async () => {
    const me = await actionUser("student");
    if (!(await rateLimit(`rescan:${me.id}`, 5, 3600))) throw new ActionError("You've scanned a lot recently. Try again in an hour.");
    const p = await StudentProfile.findOne({ user: me.id }).select("resume");
    if (!p?.resume?.publicId) throw new ActionError("Upload a resume first.");
    const res = await fetch(signedResumeUrl(p.resume.publicId));
    if (!res.ok) throw new ActionError("We couldn't open your resume file. Upload it again.");
    const buf = Buffer.from(await res.arrayBuffer());
    await StudentProfile.updateOne({ user: me.id }, { "resumeImport.status": "pending", "resumeImport.at": new Date(), "resumeImport.error": "" });
    after(() => runResumeAnalysis(me.id, buf));
    return { ok: true };
  });
}
