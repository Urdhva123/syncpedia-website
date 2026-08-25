import type { Metadata } from "next";
import { FinalCta } from "@/components/home/FinalCta";
import { ReviewCardsSection } from "@/components/home/ReviewCardsSection";
import { StudentReels } from "@/components/home/StudentReels";

export const metadata: Metadata = {
  title: "Testimonials",
  description:
    "Hear from Syncpedia learners: student reels, success stories, and real career outcomes.",
};

/**
 * Layout order is fixed:
 * 1) Student videos (4-col grid) — grows when Admin adds Instagram reels
 * 2) Written reviews — always stays below the video section
 * 3) Final CTA
 */
export default function TestimonyPage() {
  return (
    <main id="top" className="testimony-page">
      <StudentReels layout="grid" />
      <ReviewCardsSection />
      <FinalCta />
    </main>
  );
}
