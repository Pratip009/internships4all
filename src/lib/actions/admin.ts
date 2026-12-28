"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import {
  User, StudentProfile, Company, Internship, Application, Report, Taxonomy, Banner, Testimonial, Faq, Page, Post, Settings,
} from "@/lib/models";
import { ActionError, actionUser } from "@/lib/session";
import { notify } from "@/lib/notify";
import { deleteUserCascade, deleteCompanyCascade } from "@/lib/cascade";
import { alertMatchingStudents } from "@/lib/internship-service";
import { invalid, reqStr, str, optUrl, type ActionState } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { safe } from "./_safe";

const admin = () => actionUser("admin");
const oid = (id: string) => {
  if (!isValidObjectId(id)) throw new ActionError("Not found.");
  return id;
};

/* ---------- Users ---------- */

export async function setUserStatusAction(userId: string, status: "active" | "blocked", reason = ""): Promise<ActionState> {
  return safe(async () => {
    const me = await admin();
    if (userId === me.id) throw new ActionError("You can't block yourself.");
    const user = await User.findById(oid(userId));
    if (!user) throw new ActionError("User not found.");
    if (user.role === "admin") throw new ActionError("Admins can't be blocked here.");
    user.status = status;
    user.blockedReason = status === "blocked" ? reason.slice(0, 300) : "";
    await user.save();
    revalidatePath("/admin/students");
    revalidatePath("/admin/companies");
    return { ok: true, message: status === "blocked" ? "Account blocked. They've been signed out." : "Account unblocked." };
  });
}

export async function deleteUserAction(userId: string): Promise<ActionState> {
  const res = await safe(async () => {
    const me = await admin();
    if (userId === me.id) throw new ActionError("You can't delete yourself.");
    const user = await User.findById(oid(userId)).select("role");
    if (user?.role === "admin") throw new ActionError("Admins can't be deleted here.");
    await deleteUserCascade(userId);
  });
  if (res.ok) redirect("/admin/students?deleted=1");
  return res;
}

const studentEditSchema = z.object({
  name: reqStr("Name", 120),
  headline: str(140).default(""),
  phone: str(20).default(""),
  location: str(120).default(""),
  college: str(160).default(""),
});

export async function adminUpdateStudentAction(userId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = studentEditSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return invalid(parsed.error);
  return safe(async () => {
    await admin();
    const { name, ...rest } = parsed.data;
    await User.updateOne({ _id: oid(userId), role: "student" }, { name });
    await StudentProfile.updateOne({ user: userId }, { $set: rest }, { upsert: true });
    revalidatePath(`/admin/students/${userId}`);
    return { ok: true, message: "Student updated." };
  });
}

/* ---------- Companies ---------- */

export async function verifyCompanyAction(companyId: string, decision: "approved" | "rejected", note = ""): Promise<ActionState> {
  return safe(async () => {
    await admin();
    const company = await Company.findById(oid(companyId));
    if (!company) throw new ActionError("Company not found.");
    if (decision === "rejected" && !note.trim()) throw new ActionError("Tell the company what to fix.");
    company.verificationStatus = decision;
    company.verificationNote = note.slice(0, 500);
    company.verifiedAt = decision === "approved" ? new Date() : undefined;
    await company.save();
    await notify({
      user: company.owner,
      type: "company_verification",
      title: decision === "approved" ? "Your company is verified" : "Your company verification needs changes",
      body: decision === "approved" ? "You can now publish internships." : note,
      link: decision === "approved" ? "/employer/internships" : "/employer/company",
      email: { subject: decision === "approved" ? `${company.name} is verified` : `Action needed: ${company.name} verification` },
    });
    revalidatePath("/admin/companies");
    return { ok: true, message: decision === "approved" ? "Company approved." : "Company asked for changes." };
  });
}

export async function setCompanySuspendedAction(companyId: string, suspended: boolean): Promise<ActionState> {
  return safe(async () => {
    await admin();
    const company = await Company.findByIdAndUpdate(oid(companyId), { suspended }, { new: true });
    if (!company) throw new ActionError("Company not found.");
    if (suspended) {
      await Internship.updateMany({ company: company._id, status: { $in: ["published", "pending"] } }, { status: "closed", moderationNote: "Closed because the company was suspended." });
    }
    await User.updateOne({ _id: company.owner }, { status: suspended ? "blocked" : "active", blockedReason: suspended ? "Company suspended" : "" });
    revalidatePath(`/admin/companies/${companyId}`);
    return { ok: true, message: suspended ? "Company suspended and its listings closed." : "Company reactivated. Listings stay closed until the employer reopens them." };
  });
}

export async function toggleFeaturedCompanyAction(companyId: string): Promise<ActionState> {
  return safe(async () => {
    await admin();
    const c = await Company.findById(oid(companyId));
    if (!c) throw new ActionError("Company not found.");
    c.featured = !c.featured;
    await c.save();
    revalidatePath("/admin/companies");
    return { ok: true, message: c.featured ? "Featured on the homepage." : "Removed from featured." };
  });
}

const companyEditSchema = z.object({
  name: reqStr("Name", 120),
  tagline: str(140).default(""),
  description: str(4000).default(""),
  website: optUrl,
  industry: str(80).default(""),
  size: str(20).default(""),
  location: str(120).default(""),
  contactEmail: str(254).default(""),
  contactPhone: str(20).default(""),
});

export async function adminUpdateCompanyAction(companyId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = companyEditSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return invalid(parsed.error);
  return safe(async () => {
    await admin();
    await Company.updateOne({ _id: oid(companyId) }, parsed.data);
    revalidatePath(`/admin/companies/${companyId}`);
    return { ok: true, message: "Company updated." };
  });
}

export async function deleteCompanyAction(companyId: string): Promise<ActionState> {
  const res = await safe(async () => {
    await admin();
    await deleteCompanyCascade(oid(companyId));
  });
  if (res.ok) redirect("/admin/companies?deleted=1");
  return res;
}

/* ---------- Internships ---------- */

export async function moderateInternshipAction(internshipId: string, decision: "published" | "rejected" | "closed", note = ""): Promise<ActionState> {
  return safe(async () => {
    await admin();
    const doc = await Internship.findById(oid(internshipId)).populate<{ company: { owner: unknown; name: string } }>("company", "owner name");
    if (!doc) throw new ActionError("Listing not found.");
    if (decision !== "published" && !note.trim()) throw new ActionError("Add a reason the employer will see.");
    if (decision === "published" && doc.stipend?.paid && doc.stipend.period !== "hour") throw new ActionError("This listing has no US hourly pay yet. Ask the employer to update it first.");
    doc.status = decision;
    doc.moderationNote = note.slice(0, 500);
    if (decision === "published") doc.publishedAt ??= new Date();
    await doc.save();
    if (decision === "published") alertMatchingStudents(String(doc._id)).catch(console.error);
    await notify({
      user: doc.company.owner as never,
      type: "internship_moderation",
      title: decision === "published" ? `Approved: ${doc.title} is live` : decision === "rejected" ? `Changes needed: ${doc.title}` : `Removed: ${doc.title}`,
      body: note || undefined,
      link: `/employer/internships/${doc._id}/edit`,
      email: { subject: decision === "published" ? `${doc.title} is live` : `Update on your listing: ${doc.title}` },
    });
    revalidatePath("/admin/internships");
    return { ok: true, message: decision === "published" ? "Approved and published." : decision === "rejected" ? "Rejected — the employer was told why." : "Listing removed." };
  });
}

export async function toggleFeaturedInternshipAction(internshipId: string): Promise<ActionState> {
  return safe(async () => {
    await admin();
    const doc = await Internship.findById(oid(internshipId));
    if (!doc) throw new ActionError("Listing not found.");
    doc.featured = !doc.featured;
    await doc.save();
    revalidatePath("/admin/internships");
    return { ok: true, message: doc.featured ? "Featured." : "Unfeatured." };
  });
}

export async function adminDeleteInternshipAction(internshipId: string): Promise<ActionState> {
  return safe(async () => {
    await admin();
    const doc = await Internship.findById(oid(internshipId));
    if (!doc) throw new ActionError("Listing not found.");
    if (await Application.exists({ internship: doc._id })) {
      doc.status = "closed";
      doc.moderationNote = "Removed by an admin.";
      await doc.save();
      return { ok: true, message: "Listing has applications, so it was closed and hidden instead of deleted." };
    }
    await doc.deleteOne();
    revalidatePath("/admin/internships");
    return { ok: true, message: "Listing deleted." };
  });
}

/* ---------- Reports ---------- */

export async function resolveReportAction(reportId: string, status: "resolved" | "dismissed", resolution = ""): Promise<ActionState> {
  return safe(async () => {
    await admin();
    const r = await Report.findByIdAndUpdate(oid(reportId), { status, resolution: resolution.slice(0, 500) }, { new: true });
    if (!r) throw new ActionError("Report not found.");
    await notify({
      user: r.reporter,
      type: "report_update",
      title: status === "resolved" ? "We acted on your report" : "We reviewed your report",
      body: resolution || (status === "resolved" ? "Thanks for helping keep listings safe." : "We didn't find a policy violation this time."),
    });
    revalidatePath("/admin/reports");
    return { ok: true, message: status === "resolved" ? "Marked resolved." : "Dismissed." };
  });
}

/* ---------- Taxonomy ---------- */

export async function addTaxonomyAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const kind = z.enum(["category", "industry", "location"]).safeParse(fd.get("kind"));
  const name = reqStr("Name", 80).safeParse(fd.get("name"));
  if (!kind.success || !name.success) return { ok: false, error: "Enter a name." };
  return safe(async () => {
    await admin();
    const count = await Taxonomy.countDocuments({ kind: kind.data });
    await Taxonomy.create({ kind: kind.data, name: name.data, slug: slugify(name.data), order: count });
    revalidatePath("/admin/taxonomy");
    return { ok: true, message: `Added "${name.data}".` };
  });
}

export async function toggleTaxonomyAction(id: string): Promise<ActionState> {
  return safe(async () => {
    await admin();
    const t = await Taxonomy.findById(oid(id));
    if (!t) throw new ActionError("Not found.");
    t.active = !t.active;
    await t.save();
    revalidatePath("/admin/taxonomy");
    return { ok: true };
  });
}

export async function deleteTaxonomyAction(id: string): Promise<ActionState> {
  return safe(async () => {
    await admin();
    await Taxonomy.deleteOne({ _id: oid(id) });
    revalidatePath("/admin/taxonomy");
    return { ok: true };
  });
}

export async function seedTaxonomyAction(): Promise<ActionState> {
  return safe(async () => {
    await admin();
    const { DEFAULT_TAXONOMY } = await import("@/lib/taxonomy");
    for (const [kind, names] of Object.entries(DEFAULT_TAXONOMY)) {
      for (const [i, name] of names.entries()) {
        await Taxonomy.updateOne({ kind, slug: slugify(name) }, { $setOnInsert: { kind, name, slug: slugify(name), order: i } }, { upsert: true });
      }
    }
    revalidatePath("/admin/taxonomy");
    return { ok: true, message: "Defaults imported." };
  });
}

/* ---------- Content ---------- */

const contentSchemas = {
  banner: z.object({ message: reqStr("Message", 200), linkLabel: str(40).default(""), link: str(300).default(""), order: z.coerce.number().int().default(0) }),
  testimonial: z.object({ name: reqStr("Name", 80), role: str(120).default(""), quote: reqStr("Quote", 600), order: z.coerce.number().int().default(0), photoUrl: str(400).default("") }),
  faq: z.object({ question: reqStr("Question", 300), answer: reqStr("Answer", 3000), audience: z.enum(["all", "student", "employer"]).default("all"), order: z.coerce.number().int().default(0) }),
  page: z.object({ title: reqStr("Title", 160), slug: reqStr("URL slug", 80), body: z.string().max(50000).default("") }),
  post: z.object({ title: reqStr("Title", 160), slug: str(80).default(""), excerpt: str(300).default(""), body: z.string().max(50000).default(""), tags: str(200).default(""), coverUrl: str(400).default("") }),
};
type ContentKind = keyof typeof contentSchemas;
const MODELS = { banner: Banner, testimonial: Testimonial, faq: Faq, page: Page, post: Post } as const;

export async function saveContentAction(kind: ContentKind, id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  const schema = contentSchemas[kind];
  if (!schema) return { ok: false, error: "Unknown content type." };
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return invalid(parsed.error);
  const active = fd.get("active") === "on";
  const res = await safe(async () => {
    const me = await admin();
    const data: Record<string, unknown> = { ...parsed.data };
    if (kind === "page") {
      data.slug = slugify(String(data.slug));
      data.published = active;
    } else if (kind === "post") {
      data.slug = slugify(String(data.slug || data.title));
      data.tags = String(data.tags).split(",").map((t) => t.trim()).filter(Boolean).slice(0, 8);
      data.readMinutes = Math.max(1, Math.round(String(data.body).split(/\s+/).length / 220));
      data.cover = { url: data.coverUrl };
      delete data.coverUrl;
      data.published = active;
      if (active) data.publishedAt = new Date();
      data.author = me.id;
    } else if (kind === "testimonial") {
      data.photo = { url: data.photoUrl };
      delete data.photoUrl;
      data.active = active;
    } else {
      data.active = active;
    }
    const Model = MODELS[kind] as unknown as typeof Banner;
    if (id) {
      if (kind === "post") {
        const existing = await Post.findById(oid(id)).select("publishedAt").lean();
        if (existing?.publishedAt) delete data.publishedAt;
      }
      await Model.updateOne({ _id: oid(id) }, data);
    } else await Model.create(data);
    revalidatePath("/", "layout");
  });
  if (res.ok) redirect(`/admin/content?tab=${kind}&saved=1`);
  return res;
}

export async function deleteContentAction(kind: ContentKind, id: string): Promise<ActionState> {
  return safe(async () => {
    await admin();
    const Model = MODELS[kind] as unknown as typeof Banner;
    if (!Model) throw new ActionError("Unknown content type.");
    await Model.deleteOne({ _id: oid(id) });
    revalidatePath("/admin/content");
    return { ok: true, message: "Deleted." };
  });
}

/* ---------- Settings ---------- */

export async function saveSettingsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return safe(async () => {
    await admin();
    const flag = (k: string) => fd.get(k) === "on";
    await Settings.updateOne(
      { key: "global" },
      {
        requireInternshipApproval: flag("requireInternshipApproval"),
        autoApproveVerifiedCompanies: flag("autoApproveVerifiedCompanies"),
        allowStudentSignups: flag("allowStudentSignups"),
        allowEmployerSignups: flag("allowEmployerSignups"),
        supportEmail: String(fd.get("supportEmail") ?? "").trim().slice(0, 254),
        maintenanceMessage: String(fd.get("maintenanceMessage") ?? "").trim().slice(0, 300),
      },
      { upsert: true },
    );
    revalidatePath("/", "layout");
    return { ok: true, message: "Settings saved." };
  });
}

const adminInternshipSchema = z.object({
  title: reqStr("Title", 120),
  summary: str(240).default(""),
  description: z.string().trim().min(20).max(8000),
  category: str(80).default(""),
  location: str(120).default(""),
  deadline: z.string().min(1),
});

export async function adminUpdateInternshipAction(internshipId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = adminInternshipSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return invalid(parsed.error);
  return safe(async () => {
    await admin();
    const deadline = new Date(parsed.data.deadline);
    if (Number.isNaN(deadline.getTime())) return { ok: false, fieldErrors: { deadline: "Enter a valid date." } };
    await Internship.updateOne({ _id: oid(internshipId) }, { ...parsed.data, deadline });
    revalidatePath(`/admin/internships/${internshipId}`);
    return { ok: true, message: "Listing updated." };
  });
}
