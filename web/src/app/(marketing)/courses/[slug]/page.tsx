import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CourseDetailView } from "@/components/courses/CourseDetailView";
import { MajorProgramDetailView } from "@/components/courses/MajorProgramDetailView";
import { COURSES, getCourse, relatedCourses } from "@/data/courses";
import { getMajorProgramStage } from "@/data/major-programs";

type Props = { params: Promise<{ slug: string }> };

/** Old / short slugs → Cybersecurity + CEHP combo page. */
const REDIRECT_TO_COMBO: Record<string, string> = {
  cybersecurity: "/courses/cybersecurity-ethical-hacking-pro#track-foundation",
  cehp: "/courses/cybersecurity-ethical-hacking-pro#track-cehp",
  "cyber-security": "/courses/cybersecurity-ethical-hacking-pro#track-foundation",
  "ethical-hacking": "/courses/cybersecurity-ethical-hacking-pro#track-cehp",
  "cybersecurity-ethical-hacking-pro-stage1": "/courses/cybersecurity-ethical-hacking-pro#track-foundation",
  "cybersecurity-ethical-hacking-pro-stage2": "/courses/cybersecurity-ethical-hacking-pro#track-cehp",
};

/** Always allow unknown slugs at runtime (redirect aliases, payment slugs, etc.). */
export const dynamicParams = true;

export function generateStaticParams() {
  const courseSlugs = COURSES.map((c) => c.slug);
  const aliasSlugs = Object.keys(REDIRECT_TO_COMBO);
  return Array.from(new Set([...courseSlugs, ...aliasSlugs])).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (REDIRECT_TO_COMBO[slug]) {
    return {
      title: "Cybersecurity & Ethical Hacking",
      description: "SYNCPedia Foundation Level Cybersecurity Program and CEHP ethical hacking special programs.",
    };
  }
  const stage = getMajorProgramStage(slug);
  if (stage) {
    return {
      title: stage.program.title,
      description: `${stage.program.title} · ${stage.program.tagline}`,
    };
  }
  const course = getCourse(slug);
  if (!course) return { title: "Course" };
  return {
    title: course.title,
    description: `${course.title} · ${course.blurb}`,
  };
}

export default async function CourseDetailPage({ params }: Props) {
  const { slug } = await params;
  const combo = REDIRECT_TO_COMBO[slug];
  if (combo) redirect(combo);

  const stage = getMajorProgramStage(slug);
  if (stage) {
    const related = relatedCourses(slug, 3);
    return (
      <main id="top" className="detail-page major-detail-page">
        <MajorProgramDetailView
          program={stage.program}
          related={related}
          initialCurriculumId={stage.initialCurriculumId}
          landOnDetail={stage.landOnDetail || stage.program.curricula.length === 1}
        />
      </main>
    );
  }
  const course = getCourse(slug);
  if (!course) notFound();
  return (
    <main id="top" className="detail-page">
      <CourseDetailView course={course} related={relatedCourses(slug, 3)} />
    </main>
  );
}
