import type { Metadata } from "next";
import { makePolicyMetadata, PolicyPage } from "@/components/site/PolicyPage";

export const metadata: Metadata = makePolicyMetadata(
  "Refunds",
  "Syncpedia refund policy for course enrollments.",
);

export default function RefundsPage() {
  return (
    <PolicyPage
      title="Refund Policy"
      description="Clear expectations around course payments and refunds."
    >
      <p>
        Refund eligibility depends on the course offer and timing of your request. Contact
        admissions promptly with your payment reference if you need help.
      </p>
      <p>Email hr@syncpedia.in or call 9032452123 for refund queries.</p>
    </PolicyPage>
  );
}
