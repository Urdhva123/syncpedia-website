import type { Metadata } from "next";
import { FakeAdminPortal } from "@/components/honey/FakeAdminPortal";

export const metadata: Metadata = {
  title: "Admin Console",
  robots: { index: false, follow: false, nocache: true },
};

/** Decoy admin desk for scanners — not the real admin.syncpedia.in portal. */
export default function HoneyAdminPage() {
  return <FakeAdminPortal />;
}
