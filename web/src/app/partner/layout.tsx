import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/styles/partner.css";

export const metadata: Metadata = {
  title: "AI Cybersecurity Research Partnership | Syncpedia Technologies",
  description:
    "An industry research partnership between Syncpedia Technologies and engineering colleges, preparing students for the AI era through cybersecurity, ethical hacking, and secure software engineering.",
  metadataBase: new URL("https://partner.syncpedia.in"),
  openGraph: {
    title: "AI Cybersecurity Research Partnership",
    description:
      "Industry research partnership for colleges: AI cybersecurity, ethical hacking, and secure software engineering.",
    url: "https://partner.syncpedia.in",
    siteName: "Syncpedia Technologies",
    type: "website",
  },
};

export default function PartnerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="partner-site">
      {/* Shared page gutter. every section inherits the same left/right edges */}
      <div className="p-shell">{children}</div>
    </div>
  );
}
