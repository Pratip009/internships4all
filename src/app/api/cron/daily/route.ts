import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Internship, StudentProfile, Application, User, Company, Notification, SavedSearch } from "@/lib/models";
import { searchInternships } from "@/lib/queries/internships";
import { sendBatch } from "@/lib/email/batch";
import { notify } from "@/lib/notify";
import { appUrl, escapeRegex, formatStipend } from "@/lib/utils";
import { fmtDay, siteToday } from "@/lib/dates";
import { fieldAndParent } from "@/lib/taxonomy-defaults";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Runs once a day (see vercel.json). Protected by CRON_SECRET.
 * 1. Closes listings whose deadline has passed.
 * 2. Reminds students about saved listings closing within 48 hours.
 * 3. Emails a digest of new matching listings from the last 24 hours.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("Unauthorized", { status: 401 });
  await connectDB();
  const now = new Date();
  const startToday = siteToday();

  // 1. Auto-close expired listings
  const expired = await Internship.find({ status: "published", deadline: { $lt: startToday } }).select("title company applicationsCount").lean();
  if (expired.length) {
    await Internship.updateMany({ _id: { $in: expired.map((e) => e._id) } }, { status: "closed" });
    const owners = await Company.find({ _id: { $in: expired.map((e) => e.company) } }).select("owner").lean();
    const ownerBy = new Map(owners.map((o) => [String(o._id), o.owner]));
    for (const e of expired) {
      const owner = ownerBy.get(String(e.company));
      if (owner)
        await notify({ user: owner, type: "internship_closed", title: `${e.title} has closed`, body: `The deadline passed with ${e.applicationsCount} applicant(s).`, link: "/employer/internships" });
    }
  }

  // 2. Deadline reminders for saved listings
  const soon = new Date(startToday.getTime() + 2 * 86_400_000);
  const closing = await Internship.find({ status: "published", deadline: { $gte: startToday, $lt: soon } }).select("title slug deadline").lean();
  const reminderEmails: Parameters<typeof sendBatch>[0] = [];
  if (closing.length) {
    const ids = closing.map((c) => c._id);
    const profiles = await StudentProfile.find({ saved: { $in: ids } }).select("user saved").lean();
    for (const p of profiles) {
      const applied = new Set((await Application.find({ student: p.user, internship: { $in: ids } }).select("internship").lean()).map((a) => String(a.internship)));
      const pending = closing.filter((c) => p.saved.some((s) => String(s) === String(c._id)) && !applied.has(String(c._id)));
      if (!pending.length) continue;
      await Notification.insertMany(
        pending.map((c) => ({ user: p.user, type: "deadline", title: `Closing soon: ${c.title}`, body: `Applications close ${fmtDay(c.deadline, "short")}.`, link: `/internships/${c.slug}` })),
      );
      const u = await User.findById(p.user).select("email name notificationPrefs status").lean();
      if (u && u.status === "active" && u.notificationPrefs?.emailDeadlineReminders !== false)
        reminderEmails.push({
          to: u.email,
          subject: pending.length === 1 ? `Closing soon: ${pending[0]!.title}` : `${pending.length} saved internships close soon`,
          preview: "Don't miss these deadlines.",
          heading: "Saved internships closing soon",
          blocks: [
            { kind: "facts", rows: pending.map((c) => [c.title, `Closes ${fmtDay(c.deadline, "weekday")}`] as [string, string]) },
            { kind: "button", label: "Review saved internships", href: `${appUrl()}/student/saved` },
          ],
        });
    }
  }

  // 3. New-listing digest
  const since = new Date(now.getTime() - 86_400_000);
  const fresh = await Internship.find({ status: "published", publishedAt: { $gte: since } })
    .select("title slug skills category stipend workMode location company")
    .populate<{ company: { name: string } }>("company", "name")
    .lean();
  const digestEmails: Parameters<typeof sendBatch>[0] = [];
  if (fresh.length) {
    const allSkills = [...new Set(fresh.flatMap((f) => f.skills ?? []))];
    const cats = [...new Set(fresh.flatMap((f) => fieldAndParent(f.category ?? "")).filter(Boolean))];
    const profiles = await StudentProfile.find({
      $or: [{ skills: { $in: allSkills.map((s) => new RegExp(`^${escapeRegex(s)}$`, "i")) } }, { "preferences.categories": { $in: cats } }],
    })
      .select("user skills preferences")
      .limit(5000)
      .lean();
    const users = await User.find({ _id: { $in: profiles.map((p) => p.user) }, status: "active", "notificationPrefs.emailInternshipAlerts": { $ne: false } })
      .select("email name")
      .lean();
    const userBy = new Map(users.map((u) => [String(u._id), u]));
    for (const p of profiles) {
      const u = userBy.get(String(p.user));
      if (!u) continue;
      const skills = new Set((p.skills ?? []).map((s) => s.toLowerCase()));
      const matches = fresh.filter((f) => f.skills?.some((s) => skills.has(s.toLowerCase())) || fieldAndParent(f.category ?? "").some((c) => p.preferences?.categories?.includes(c))).slice(0, 5);
      if (!matches.length) continue;
      digestEmails.push({
        to: u.email,
        subject: `${matches.length} new internship${matches.length > 1 ? "s" : ""} that match your profile`,
        preview: matches.map((m) => m.title).join(", "),
        heading: "New internships for you",
        blocks: [
          { kind: "facts", rows: matches.map((m) => [`${m.title} — ${m.company?.name ?? ""}`, `${formatStipend(m.stipend)} · ${m.workMode === "remote" ? "Remote" : m.location}`] as [string, string]) },
          { kind: "button", label: "See all matches", href: `${appUrl()}/student` },
        ],
      });
    }
  }

  // 4. Saved-search alerts
  const alertEmails: Parameters<typeof sendBatch>[0] = [];
  const searches = await SavedSearch.find().limit(20000).lean();
  const byUser = new Map<string, typeof searches>();
  for (const s of searches) byUser.set(String(s.user), [...(byUser.get(String(s.user)) ?? []), s]);
  const alertUsers = await User.find({ _id: { $in: [...byUser.keys()] }, status: "active" }).select("email notificationPrefs").lean();
  for (const u of alertUsers) {
    const rows: [string, string][] = [];
    let first = "";
    for (const s of byUser.get(String(u._id)) ?? []) {
      const p = new URLSearchParams(s.query);
      const sp = Object.fromEntries([...p.keys()].map((k) => [k, p.getAll(k)]));
      const res = await searchInternships(sp, { publishedAt: { $gt: s.lastSentAt } });
      if (res.total) {
        first ||= s.query;
        rows.push([s.name, `${res.total} new: ${res.items.slice(0, 3).map((i) => i.title).join(", ")}`]);
        await Notification.create({ user: u._id, type: "saved_search", title: `${res.total} new for “${s.name}”`, link: `/internships?${s.query}` });
      }
      await SavedSearch.updateOne({ _id: s._id }, { lastSentAt: now });
    }
    if (rows.length && u.notificationPrefs?.emailInternshipAlerts !== false)
      alertEmails.push({
        to: u.email,
        subject: "New internships for your alerts",
        preview: rows.map((r) => r[0]).join(", "),
        heading: "New internships for your alerts",
        blocks: [{ kind: "facts", rows }, { kind: "button", label: "See them", href: rows.length === 1 ? `${appUrl()}/internships?${first}` : `${appUrl()}/student/alerts` }],
      });
  }

  const [reminders, digests, alerts] = [await sendBatch(reminderEmails), await sendBatch(digestEmails), await sendBatch(alertEmails)];
  return NextResponse.json({ closed: expired.length, reminders, digests, alerts });
}
