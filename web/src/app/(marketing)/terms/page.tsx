import type { Metadata } from "next";
import { makePolicyMetadata, PolicyPage } from "@/components/site/PolicyPage";

export const metadata: Metadata = makePolicyMetadata(
  "Terms & Conditions",
  "Terms that govern use of Syncpedia courses and services.",
);

export default function TermsPage() {
  return (
    <PolicyPage
      title="Terms & Conditions"
      description="By using Syncpedia websites and services, you agree to these terms."
    >
      <p>
        Syncpedia provides educational courses and related services. Course access is granted after
        successful enrollment and payment where applicable. Content is for personal learning unless
        otherwise agreed in writing.
      </p>
      <p>
        You are responsible for keeping account credentials secure and for using the platform in a
        lawful, respectful way. We may update these terms; continued use means you accept the current
        version.
      </p>
      <p>
        Full legacy policy text continues to be refined in this Next.js app. For questions, email
        hr@syncpedia.in.
      </p>
    </PolicyPage>
  );
}
