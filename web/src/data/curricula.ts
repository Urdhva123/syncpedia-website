/** Curriculum PDF catalog — files live in web/content/curricula (not public). */
export type CurriculumPdf = {
  slug: string;
  file: string;
  title: string;
};

export const CURRICULUM_PDFS: CurriculumPdf[] = [
  {
    slug: "artificial-intelligence",
    file: "artificial-intelligence.pdf",
    title: "Artificial Intelligence & Applied Machine Learning",
  },
  {
    slug: "data-analysis",
    file: "data-analysis.pdf",
    title: "Data Analysis",
  },
  {
    slug: "full-stack-web",
    file: "full-stack-web.pdf",
    title: "Full-Stack Web Development",
  },
  {
    slug: "digital-marketing",
    file: "digital-marketing.pdf",
    title: "Digital Marketing",
  },
  {
    slug: "chatbot-development",
    file: "generative-agentic-ai.pdf",
    title: "Generative AI + Agentic AI",
  },
];

const BY_SLUG = Object.fromEntries(CURRICULUM_PDFS.map((c) => [c.slug, c])) as Record<
  string,
  CurriculumPdf
>;

export function getCurriculumPdf(slug: string): CurriculumPdf | undefined {
  return BY_SLUG[slug];
}

export function hasCurriculumPdf(slug: string): boolean {
  return Boolean(BY_SLUG[slug]);
}
