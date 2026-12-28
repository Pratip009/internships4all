import "server-only";
import { Internship, StudentProfile, Notification, Company } from "@/lib/models";
import { escapeRegex, slugify, uniqueSuffix } from "@/lib/utils";
import { fieldAndParent } from "@/lib/taxonomy-defaults";

export async function uniqueInternshipSlug(title: string, companyName: string, excludeId?: string) {
  const base = slugify(`${title} ${companyName}`) || "internship";
  let slug = base;
  while (await Internship.exists({ slug, ...(excludeId && { _id: { $ne: excludeId } }) })) slug = `${base}-${uniqueSuffix()}`;
  return slug;
}

/** In-app alerts for students whose skills or preferred categories match a newly published listing. */
export async function alertMatchingStudents(internshipId: string) {
  const i = await Internship.findById(internshipId).select("title slug skills category company alertsSentAt status").lean();
  if (!i || i.status !== "published" || i.alertsSentAt) return;
  await Internship.updateOne({ _id: i._id }, { alertsSentAt: new Date() });
  const company = await Company.findById(i.company).select("name").lean();
  const or = [];
  if (i.skills?.length) or.push({ skills: { $in: i.skills.map((s) => new RegExp(`^${escapeRegex(s)}$`, "i")) } });
  if (i.category) or.push({ "preferences.categories": { $in: fieldAndParent(i.category) } });
  if (!or.length) return;
  const students = await StudentProfile.find({ $or: or }).select("user").limit(1000).lean();
  if (!students.length) return;
  await Notification.insertMany(
    students.map((s) => ({
      user: s.user,
      type: "internship_alert",
      title: `New match: ${i.title}`,
      body: `${company?.name ?? "A company"} posted an internship that fits your profile.`,
      link: `/internships/${i.slug}`,
    })),
    { ordered: false },
  );
}
