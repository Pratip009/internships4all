import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { getCurrentUser } from "@/lib/session";
import { Application, Company, StudentProfile } from "@/lib/models";
import { signedResumeUrl } from "@/lib/cloudinary";

export const runtime = "nodejs";

/**
 * Streams a private resume after checking who's asking.
 *   ?application=<id>  the resume attached to an application
 *   ?student=<userId>  a student's current profile resume
 *   &download=1        save instead of preview
 */
export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me) return new NextResponse("Sign in to view this file.", { status: 401 });
  const url = new URL(req.url);
  const appId = url.searchParams.get("application");
  const studentId = url.searchParams.get("student");
  const download = url.searchParams.get("download") === "1";

  let file: { publicId?: string | null; name?: string | null } | null = null;

  if (appId && isValidObjectId(appId)) {
    const app = await Application.findById(appId).select("student company resume snapshot").lean();
    if (app) {
      const owner = String(app.student) === me.id;
      const employer = me.role === "employer" && (await Company.exists({ _id: app.company, owner: me.id }));
      if (owner || employer || me.role === "admin") file = { publicId: app.resume?.publicId, name: app.resume?.name || `${app.snapshot?.name ?? "resume"}.pdf` };
    }
  } else if (studentId && isValidObjectId(studentId)) {
    const owner = studentId === me.id;
    let employer = false;
    if (me.role === "employer") {
      const company = await Company.findOne({ owner: me.id }).select("_id").lean();
      employer = Boolean(company && (await Application.exists({ student: studentId, company: company._id })));
    }
    if (owner || employer || me.role === "admin") {
      const p = await StudentProfile.findOne({ user: studentId }).select("resume").lean();
      file = { publicId: p?.resume?.publicId, name: p?.resume?.name };
    }
  }

  if (!file?.publicId) return new NextResponse("File not found.", { status: 404 });

  const upstream = await fetch(signedResumeUrl(file.publicId));
  if (!upstream.ok || !upstream.body) return new NextResponse("File not available.", { status: 502 });
  const safeName = (file.name || "resume.pdf").replace(/[^\w.\- ]+/g, "_").replace(/(\.pdf)?$/i, ".pdf");
  return new NextResponse(upstream.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
