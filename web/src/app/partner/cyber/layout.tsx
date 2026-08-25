import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/styles/partner-cyber.css";

export const metadata: Metadata = {
  title: "Cybersecurity & Ethical Hacking Industry Partnership | Syncpedia",
  description:
    "Syncpedia Technologies industry partnership program: cybersecurity, ethical hacking, hybrid internship, and campus talent development for engineering colleges.",
};

export default function CyberPartnershipLayout({ children }: { children: ReactNode }) {
  return <div className="pcy">{children}</div>;
}
