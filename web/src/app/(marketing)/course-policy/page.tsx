import type { Metadata } from "next";
import { makePolicyMetadata, PolicyPage } from "@/components/site/PolicyPage";

export const metadata: Metadata = makePolicyMetadata(
  "Course Policy",
  "Attendance, access, and certificate guidelines for Syncpedia courses.",
);

export default function CoursePolicyPage() {
  return (
    <PolicyPage
      title="Course Policy"
      description="How course access, certificates, and learner expectations work."
    >
      <p>
        Enrolled learners receive access to course materials as described at checkout. Certificates
        are awarded on successful completion of pathway requirements.
      </p>
      <p>Questions about access or certificates: hr@syncpedia.in.</p>
    </PolicyPage>
  );
}
