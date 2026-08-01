import type { Metadata } from "next";
import { FakeStudentPortal } from "@/components/honey/FakeStudentPortal";

export const metadata: Metadata = {
  title: "Student Portal",
  robots: { index: false, follow: false, nocache: true },
};

/** Decoy student desk for scanners — not the real students.syncpedia.in portal. */
export default function HoneyStudentPage() {
  return <FakeStudentPortal />;
}
