import { Suspense } from "react";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { NewsletterPopup } from "@/components/site/NewsletterPopup";
import { VisitAttribution } from "@/components/site/VisitAttribution";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <VisitAttribution />
      </Suspense>
      <SiteHeader />
      {children}
      <SiteFooter />
      <NewsletterPopup />
    </>
  );
}
