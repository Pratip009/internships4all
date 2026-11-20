import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/utils";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/student", "/employer", "/admin", "/settings", "/notifications", "/onboarding", "/dashboard"] },
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
