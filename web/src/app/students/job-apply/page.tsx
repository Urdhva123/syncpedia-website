import type { Metadata } from "next";
import { Suspense } from "react";
import { JobApplyClient } from "@/components/students/JobApplyClient";

export const metadata: Metadata = {
  title: "Job Application",
  robots: { index: false, follow: false },
};

export default function JobApplyPage() {
  return (
    <Suspense fallback={<p style={{ padding: 40 }}>Loading…</p>}>
      <JobApplyClient />
    </Suspense>
  );
}
