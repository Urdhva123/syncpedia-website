import type { Metadata } from "next";
import { makePolicyMetadata, PolicyPage } from "@/components/site/PolicyPage";

export const metadata: Metadata = makePolicyMetadata(
  "Payments",
  "How Syncpedia accepts payments for courses.",
);

export default function PaymentsPage() {
  return (
    <PolicyPage
      title="Payments"
      description="Secure checkout for Syncpedia course enrollments."
    >
      <p>
        Course fees are listed on each course page. Payments are processed through our secure payment
        partner. After a successful payment, enrollment is confirmed on your student dashboard.
      </p>
      <p>For payment issues, contact hr@syncpedia.in with your order details.</p>
    </PolicyPage>
  );
}
