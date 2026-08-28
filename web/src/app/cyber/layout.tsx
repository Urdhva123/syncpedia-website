import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { Montserrat } from "next/font/google";
import { CyberShell } from "@/components/cybersync/CyberShell";
import { cyberBaseFromHeaders } from "@/lib/cybersync/paths";
import "@/styles/cybersync.css";
import "@/styles/cybersync-northumbria.css";
import "@/styles/cybersync-bw-lock.css";
import "@/styles/cybersync-p1-glass.css";
import "@/styles/cybersync-p2-gold.css";

/**
 * Northumbria London uses commercial "Azo Sans".
 * Montserrat is the closest free geometric sans for this init theme.
 */
const cyberSans = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cs-nu",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CyberSync — Monthly Cybersecurity Challenge",
    template: "%s | CyberSync",
  },
  description:
    "CyberSync monthly cybersecurity challenge, leaderboard, scholarships, and 14-week professional cohort for students across Telangana and Andhra Pradesh. By Syncpedia.",
  metadataBase: new URL("https://cyber.syncpedia.in"),
  openGraph: {
    title: "CyberSync by Syncpedia",
    description:
      "Prove you can think like a security professional. Monthly challenge · college leaderboard · scholarships · 14-week cohort.",
    url: "https://cyber.syncpedia.in",
    siteName: "CyberSync",
    type: "website",
    images: [{ url: "/assets/brand/mark-orange-on-black.png", width: 500, height: 500, alt: "Syncpedia" }],
  },
  icons: {
    icon: "/assets/brand/mark-orange-on-black.png",
    apple: "/assets/brand/mark-orange-on-black.png",
  },
  other: {
    "theme-color": "#000000",
  },
};

export default async function CyberLayout({ children }: { children: ReactNode }) {
  const h = await headers();
  const base = cyberBaseFromHeaders(h);
  return (
    <div className={`${cyberSans.variable} ${cyberSans.className} cs-nu-font`}>
      <CyberShell base={base}>{children}</CyberShell>
    </div>
  );
}
