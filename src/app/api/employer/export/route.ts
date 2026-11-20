import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { getCurrentUser } from "@/lib/session";
import { Company, Internship, Application } from "@/lib/models";
import { STATUS_META, type ApplicationStatus } from "@/lib/constants";

export const runtime = "nodejs";

const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralise spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (me?.role !== "employer") return new NextResponse("Forbidden", { status: 403 });
  const id = new URL(req.url).searchParams.get("internship") ?? "";
  if (!isValidObjectId(id)) return new NextResponse("Not found", { status: 404 });
  const company = await Company.findOne({ owner: me.id }).select("_id").lean();
  const listing = company && (await Internship.findOne({ _id: id, company: company._id }).select("title slug").lean());
  if (!listing) return new NextResponse("Not found", { status: 404 });
  const apps = await Application.find({ internship: listing._id }).sort({ createdAt: 1 }).lean();
  const header = ["Name", "Email", "Phone", "College", "Location", "Skills", "Status", "Rating", "Applied on", "Cover letter", ...new Set(apps.flatMap((a) => a.answers.map((x) => x.prompt ?? "")))];
  const prompts = header.slice(10);
  const lines = [header.map(cell).join(",")];
  for (const a of apps) {
    lines.push(
      [
        a.snapshot?.name, a.snapshot?.email, a.snapshot?.phone, a.snapshot?.college, a.snapshot?.location, (a.snapshot?.skills ?? []).join("; "),
        STATUS_META[a.status as ApplicationStatus]?.label ?? a.status, a.rating, a.createdAt.toISOString().slice(0, 10), a.coverLetter,
        ...prompts.map((p) => a.answers.find((x) => x.prompt === p)?.answer ?? ""),
      ]
        .map(cell)
        .join(","),
    );
  }
  return new NextResponse("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${listing.slug}-applicants.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
