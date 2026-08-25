"use client";

import { ScatteredImagePicker } from "@/components/partner/ScatteredImagePicker";

/** Real partner assets - not reused as hero columns. */
const IMAGES = [
  "/assets/partner/training-session.png",
  "/assets/partner/office-collab-1.png",
  "/assets/partner/training-whiteboard.png",
  "/assets/partner/office-pair.png",
  "/assets/partner/office-huddle-1.png",
  "/assets/partner/mentors-board.jpg",
  "/assets/partner/office-session-1.png",
  "/assets/partner/panel-event.png",
];

const LABELS = [
  "Training",
  "Collaboration",
  "Mentoring",
  "Labs",
  "Teamwork",
  "Briefing",
  "Session",
  "Campus",
];

/** Partner page gallery - thin wrapper around ScatteredImagePicker. */
export function PartnerMotionReel() {
  return (
    <ScatteredImagePicker
      images={IMAGES}
      labels={LABELS}
      autoPlay
      interval={1000}
      mode="sequential"
      height={420}
    />
  );
}
