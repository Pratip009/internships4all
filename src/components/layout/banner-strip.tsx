import Link from "next/link";
import { connectDB } from "@/lib/db";
import { Banner } from "@/lib/models";
import { getSettings } from "@/lib/settings";

export async function BannerStrip() {
  await connectDB();
  const [banner, settings] = await Promise.all([Banner.findOne({ active: true }).sort({ order: 1, createdAt: -1 }).lean(), getSettings()]);
  if (settings.maintenanceMessage)
    return <div className="bg-rose px-4 py-2 text-center text-sm font-medium text-white">{settings.maintenanceMessage}</div>;
  if (!banner) return null;
  return (
    <div className="bg-ink px-4 py-2 text-center text-sm text-white">
      {banner.message}
      {banner.link && (
        <Link href={banner.link} className="ml-2 font-semibold text-marigold underline-offset-4 hover:underline">
          {banner.linkLabel || "Learn more"}
        </Link>
      )}
    </div>
  );
}
