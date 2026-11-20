import "server-only";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";

let configured = false;
function cfg() {
  if (!configured) {
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      throw new Error("Cloudinary is not configured. Set CLOUDINARY_* in .env.local.");
    }
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

export type UploadKind = "avatar" | "resume" | "logo" | "content";

const FOLDERS: Record<UploadKind, string> = {
  avatar: "internships4all/avatars",
  resume: "internships4all/resumes",
  logo: "internships4all/logos",
  content: "internships4all/content",
};

export async function uploadBuffer(buf: Buffer, kind: UploadKind, ownerId: string): Promise<UploadApiResponse> {
  const c = cfg();
  const isImage = kind !== "resume";
  return new Promise((resolve, reject) => {
    const stream = c.uploader.upload_stream(
      {
        folder: `${FOLDERS[kind]}/${ownerId}`,
        // PDFs are stored as "raw" so they download as-is and are never transformed.
        resource_type: isImage ? "image" : "raw",
        // Resumes are private: only reachable through a signed URL generated after an access check.
        type: isImage ? "upload" : "authenticated",
        overwrite: false,
        unique_filename: true,
        ...(isImage && {
          transformation: [{ width: kind === "content" ? 1600 : 512, height: kind === "content" ? 1000 : 512, crop: "limit" }],
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
        }),
      },
      (err, res) => (err || !res ? reject(err ?? new Error("Upload failed")) : resolve(res)),
    );
    stream.end(buf);
  });
}

export async function destroyAsset(publicId: string | undefined | null, kind: UploadKind) {
  if (!publicId) return;
  try {
    await cfg().uploader.destroy(publicId, {
      resource_type: kind === "resume" ? "raw" : "image",
      type: kind === "resume" ? "authenticated" : "upload",
      invalidate: true,
    });
  } catch (e) {
    console.error("[cloudinary] destroy failed", publicId, e);
  }
}

/** Sniff the real file type from its first bytes — never trust the browser's MIME type. */
export function sniff(buf: Buffer): "pdf" | "png" | "jpg" | "webp" | null {
  if (buf.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  return null;
}

/** Short-lived signed delivery URL for a private resume. */
export function signedResumeUrl(publicId: string) {
  return cfg().url(publicId, {
    resource_type: "raw",
    type: "authenticated",
    sign_url: true,
    secure: true,
  });
}
