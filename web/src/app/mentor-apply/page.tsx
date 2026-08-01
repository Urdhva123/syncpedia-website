import type { Metadata } from "next";
import { MentorApplyForm } from "@/components/mentors/MentorApplyForm";

export const metadata: Metadata = {
  title: "Join as Mentor",
  description: "Apply to mentor learners at Syncpedia. Guided application — our team will follow up.",
  robots: { index: true, follow: true },
};

export default function MentorApplyPage() {
  return <MentorApplyForm />;
}
