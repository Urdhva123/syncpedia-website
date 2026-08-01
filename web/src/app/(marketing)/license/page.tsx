import type { Metadata } from "next";
import { makePolicyMetadata, PolicyPage } from "@/components/site/PolicyPage";

export const metadata: Metadata = makePolicyMetadata(
  "License",
  "Content license for Syncpedia learning materials.",
);

export default function LicensePage() {
  return (
    <PolicyPage
      title="License"
      description="Syncpedia content is licensed for personal learning use."
    >
      <p>
        Course materials remain Syncpedia property. Sharing, reselling, or redistributing course
        content without written permission is not allowed.
      </p>
    </PolicyPage>
  );
}
