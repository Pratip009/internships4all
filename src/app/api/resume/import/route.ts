import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { StudentProfile } from "@/lib/models";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Polled by the profile page while a resume is being read. */
export async function GET() {
  const me = await getCurrentUser();
  if (me?.role !== "student") return NextResponse.json({ status: "none" }, { status: 401 });
  const p = await StudentProfile.findOne({ user: me.id }).select("resumeImport").lean();
  const ri = p?.resumeImport;
  // A stuck "pending" (e.g. the server restarted mid-way) is reported as failed after 3 minutes.
  if (ri?.status === "pending" && ri.at && Date.now() - new Date(ri.at).getTime() > 180_000)
    return NextResponse.json({ status: "failed", error: "Reading your resume took too long. Try “Scan again”." }, { headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(ri ?? { status: "none" }, { headers: { "Cache-Control": "no-store" } });
}
