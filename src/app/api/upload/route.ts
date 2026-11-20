import { NextResponse, after } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { uploadBuffer, destroyAsset, sniff, type UploadKind } from "@/lib/cloudinary";
import { rateLimit } from "@/lib/rate-limit";
import { MAX_IMAGE_BYTES, MAX_RESUME_BYTES } from "@/lib/constants";
import { User, StudentProfile, Company, Application } from "@/lib/models";
import { refreshCompletion, runResumeAnalysis } from "@/lib/student-service";

export const runtime = "nodejs";

const ALLOWED: Record<UploadKind, string[]> = {
  avatar: ["student", "employer", "admin"],
  resume: ["student"],
  logo: ["employer"],
  content: ["admin"],
};

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?.role) return NextResponse.json({ error: "Sign in to upload files." }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Upload a file." }, { status: 400 });
  }
  const kind = String(form.get("kind") ?? "") as UploadKind;
  const purpose = String(form.get("purpose") ?? "profile"); // "profile" | "application"
  const file = form.get("file");
  if (!(kind in ALLOWED) || !ALLOWED[kind].includes(me.role)) return NextResponse.json({ error: "You can't upload that here." }, { status: 403 });
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });

  const max = kind === "resume" ? MAX_RESUME_BYTES : MAX_IMAGE_BYTES;
  if (file.size > max) return NextResponse.json({ error: `Files must be ${Math.round(max / 1024 / 1024)} MB or smaller.` }, { status: 413 });
  if (!(await rateLimit(`upload:${me.id}`, 40, 3600))) return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429 });

  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (kind === "resume" && type !== "pdf") return NextResponse.json({ error: "Upload your resume as a PDF." }, { status: 415 });
  if (kind !== "resume" && !type?.match(/png|jpg|webp/)) return NextResponse.json({ error: "Upload a JPG, PNG or WebP image." }, { status: 415 });

  try {
    const res = await uploadBuffer(buf, kind, me.id);
    const stored = { url: res.secure_url, publicId: res.public_id, name: file.name.slice(0, 120), bytes: res.bytes };

    if (kind === "avatar") {
      const prev = await User.findById(me.id).select("imagePublicId");
      await User.updateOne({ _id: me.id }, { image: stored.url, imagePublicId: stored.publicId });
      if (prev?.imagePublicId) await destroyAsset(prev.imagePublicId, "avatar");
      if (me.role === "student") await refreshCompletion(me.id);
    }
    if (kind === "resume" && purpose === "profile") {
      const profile = await StudentProfile.findOne({ user: me.id }).select("resume");
      const prevId = profile?.resume?.publicId;
      await StudentProfile.updateOne(
        { user: me.id },
        { resume: { ...stored, uploadedAt: new Date(), text: "" }, resumeImport: { status: "pending", source: "", parsed: null, feedback: null, error: "", at: new Date() } },
        { upsert: true },
      );
      // Read the resume after responding, so the upload feels instant.
      const userId = me.id;
      after(() => runResumeAnalysis(userId, buf));
      if (prevId && !(await Application.exists({ "resume.publicId": prevId }))) await destroyAsset(prevId, "resume");
      await refreshCompletion(me.id);
    }
    if (kind === "logo") {
      const company = await Company.findOne({ owner: me.id }).select("logo");
      if (!company) {
        await destroyAsset(stored.publicId, "logo");
        return NextResponse.json({ error: "Save your company details before adding a logo." }, { status: 400 });
      }
      const prevId = company.logo?.publicId;
      company.set("logo", stored);
      await company.save();
      if (prevId) await destroyAsset(prevId, "logo");
    }
    return NextResponse.json(stored);
  } catch (e) {
    console.error("[upload]", e);
    return NextResponse.json({ error: "Upload failed. Check your connection and try again." }, { status: 500 });
  }
}
