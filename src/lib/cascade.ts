import "server-only";
import { connectDB } from "@/lib/db";
import { User, StudentProfile, Company, Application, Internship, Notification, Token, Message, SavedSearch } from "@/lib/models";
import { destroyAsset } from "@/lib/cloudinary";
import { slugify, uniqueSuffix } from "@/lib/utils";

/** Removes a user and everything that belongs to them. Shared with the admin panel. */
export async function deleteUserCascade(userId: string) {
  await connectDB();
  const user = await User.findById(userId);
  if (!user) return;
  if (user.role === "student") {
    const profile = await StudentProfile.findOne({ user: userId });
    if (profile?.resume?.publicId) await destroyAsset(profile.resume.publicId, "resume");
    const apps = await Application.find({ student: userId }).select("resume internship");
    for (const a of apps) {
      if (a.resume?.custom && a.resume.publicId) await destroyAsset(a.resume.publicId, "resume");
      await Internship.updateOne({ _id: a.internship, applicationsCount: { $gt: 0 } }, { $inc: { applicationsCount: -1 } });
    }
    const ids = apps.map((a) => a._id);
    await Message.deleteMany({ application: { $in: ids } });
    await Application.deleteMany({ student: userId });
    await StudentProfile.deleteOne({ user: userId });
  }
  if (user.role === "employer") {
    const company = await Company.findOne({ owner: userId });
    if (company) await deleteCompanyCascade(String(company._id));
  }
  if (user.imagePublicId) await destroyAsset(user.imagePublicId, "avatar");
  await Notification.deleteMany({ user: userId });
  await SavedSearch.deleteMany({ user: userId });
  await Token.deleteMany({ user: userId });
  await User.deleteOne({ _id: userId });
}

export async function deleteCompanyCascade(companyId: string) {
  const company = await Company.findById(companyId);
  if (!company) return;
  const apps = await Application.find({ company: companyId }).select("resume");
  for (const a of apps) if (a.resume?.custom && a.resume.publicId) await destroyAsset(a.resume.publicId, "resume");
  await Message.deleteMany({ application: { $in: apps.map((a) => a._id) } });
  await Application.deleteMany({ company: companyId });
  await Internship.deleteMany({ company: companyId });
  if (company.logo?.publicId) await destroyAsset(company.logo.publicId, "logo");
  await Company.deleteOne({ _id: companyId });
}

export async function ensureCompanySlug(name: string, excludeId?: string) {
  const base = slugify(name) || "company";
  let slug = base;
  while (await Company.exists({ slug, ...(excludeId && { _id: { $ne: excludeId } }) })) slug = `${base}-${uniqueSuffix()}`;
  return slug;
}
