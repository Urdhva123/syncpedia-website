import type { Metadata } from "next";
import { makePolicyMetadata, PolicyPage } from "@/components/site/PolicyPage";

export const metadata: Metadata = makePolicyMetadata(
  "Privacy Policy",
  "How Syncpedia collects and uses personal information.",
);

export default function PrivacyPage() {
  return (
    <PolicyPage
      title="Privacy Policy"
      description="We respect your privacy and only collect what we need to run Syncpedia."
    >
      <p>
        We may collect name, email, phone, and course interest when you contact us, apply for a role,
        or enroll. Payment details are processed by our payment partner - we do not store full card
        numbers on Syncpedia servers.
      </p>
      <p>
        Data is used for admissions follow-up, account access, support, and improving our services.
        Contact hr@syncpedia.in for privacy requests.
      </p>
    </PolicyPage>
  );
}
