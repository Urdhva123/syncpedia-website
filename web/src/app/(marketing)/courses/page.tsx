import type { Metadata } from "next";
import { CoursesCatalog } from "@/components/courses/CoursesCatalog";
import { MajorProgramsSection } from "@/components/home/MajorProgramsSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";

export const metadata: Metadata = {
  title: "Courses",
  description: "Explore Syncpedia courses in design, development, marketing, and more.",
};

export default function CoursesPage() {
  return (
    <main id="top" className="courses-page">
      <section className="section roadmap-section cream-section courses-hero-roadmap" id="roadmap">
        <div className="section-heading centered reveal visible">
          <p className="script-label">Your roadmap</p>
          <h1>
            Start today, and look where
            <br />
            you can stand in four years
          </h1>
          <p>One course is a decision. Four years of steady practice is a career.</p>
        </div>
        <div className="roadmap-track">
          <article className="roadmap-step orange reveal visible">
            <strong className="roadmap-year">2026</strong>
            <span className="roadmap-dot" aria-hidden="true" />
            <h3>Begin without waiting</h3>
            <p>
              Pick one path and finish your first project. You do not need to feel ready. You need to
              start and keep showing up.
            </p>
          </article>
          <article className="roadmap-step green reveal visible">
            <strong className="roadmap-year">2027</strong>
            <span className="roadmap-dot" aria-hidden="true" />
            <h3>Build proof of skill</h3>
            <p>
              Your portfolio speaks before you do. Real builds, reviewed by mentors, turn what you
              learned into work people trust.
            </p>
          </article>
          <article className="roadmap-step blue reveal visible">
            <strong className="roadmap-year">2028</strong>
            <span className="roadmap-dot" aria-hidden="true" />
            <h3>Get paid for it</h3>
            <p>
              Interviews stop feeling like tests. You talk about problems you have actually solved,
              and the right role finds you.
            </p>
          </article>
          <article className="roadmap-step brown reveal visible">
            <strong className="roadmap-year">2029</strong>
            <span className="roadmap-dot" aria-hidden="true" />
            <h3>Lead and lift others</h3>
            <p>
              You mentor the person who is exactly where you started. That is when the skill becomes
              something bigger than a job.
            </p>
          </article>
        </div>
        <div className="courses-hero-edge" aria-hidden="true" />
      </section>

      <MajorProgramsSection />

      <CoursesCatalog />

      <TestimonialsSection />
    </main>
  );
}
