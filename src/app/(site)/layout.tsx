import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { BannerStrip } from "@/components/layout/banner-strip";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BannerStrip />
      <SiteHeader />
      {children}
      <SiteFooter />
    </>
  );
}
