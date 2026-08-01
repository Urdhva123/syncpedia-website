import { COURSES, type Course } from "./courses";
import { JOBS, type Job } from "./jobs";

export type RoadmapRole = {
  level: string;
  title: string;
  years: string;
  packageInr: string;
  focus: string;
};

export type RoadmapPath = {
  id: string;
  title: string;
  tagline: string;
  keywords: string[];
  relatedTrackIds?: string[];
  courseSlugs: string[];
  certifications: string[];
  dailyTasks: string[];
  roles: RoadmapRole[];
  howYouGetThere: string[];
  jobKeywords: string[];
};

export type BuiltRoadmap = {
  query: string;
  path: RoadmapPath;
  courses: Course[];
  relatedJobs: Job[];
};

export const ROADMAP_PATHS: RoadmapPath[] = [
  {
    id: "full-stack",
    title: "Full-Stack Developer",
    tagline: "Ship real products from UI to database.",
    keywords: [
      "full stack",
      "fullstack",
      "web developer",
      "web development",
      "react",
      "node",
      "frontend",
      "backend",
      "javascript",
      "mern",
    ],
    relatedTrackIds: ["frontend", "backend", "cloud-devops", "mobile"],
    courseSlugs: ["full-stack-web", "python-programming", "dsa-python", "devops"],
    certifications: [
      "Syncpedia Full-Stack Professional Certificate",
      "Git & GitHub workflow badge",
      "Live deployment project certificate",
    ],
    dailyTasks: [
      "1 hour HTML/CSS or React practice",
      "Solve 2 DSA problems",
      "Push one Git commit to your portfolio repo",
      "Read one API / backend concept note",
    ],
    roles: [
      { level: "Intern", title: "Web Dev Intern", years: "Year 0–1", packageInr: "₹8k–₹20k / mo", focus: "Ship UI tickets + learn Git" },
      { level: "Junior", title: "Junior Full-Stack", years: "Year 1–2", packageInr: "₹3.5L–₹6L / yr", focus: "Own small features end-to-end" },
      { level: "Mid", title: "Full-Stack Engineer", years: "Year 2–4", packageInr: "₹8L–₹15L / yr", focus: "Design APIs + mentor juniors" },
      { level: "Senior", title: "Senior / Lead Engineer", years: "Year 4+", packageInr: "₹18L–₹35L+ / yr", focus: "Architecture + hiring bar" },
    ],
    howYouGetThere: [
      "Finish Syncpedia full-stack + DSA path with portfolio projects",
      "Publish 2 live apps (auth, CRUD, deploy)",
      "Apply to internships, then convert with proof of work",
      "Keep a weekly build log and mock interviews",
    ],
    jobKeywords: ["developer", "full", "stack", "web", "internship", "bda"],
  },
  {
    id: "ai-ml",
    title: "AI / ML Engineer",
    tagline: "Build models that learn and ship to production.",
    keywords: [
      "ai",
      "artificial intelligence",
      "machine learning",
      "ml",
      "deep learning",
      "genai",
      "data scientist",
      "llm",
    ],
    courseSlugs: ["artificial-intelligence", "machine-learning", "python-programming", "data-science"],
    certifications: [
      "Syncpedia AI & Applied ML Certificate",
      "ML project portfolio review badge",
      "Industry capstone completion",
    ],
    dailyTasks: [
      "Practice Python + NumPy for 45 minutes",
      "Train or evaluate one small model notebook",
      "Write 5 lines explaining a metric you used",
      "Skim one research / industry ML article",
    ],
    roles: [
      { level: "Intern", title: "ML Intern", years: "Year 0–1", packageInr: "₹10k–₹25k / mo", focus: "Clean data + baseline models" },
      { level: "Junior", title: "Junior ML Engineer", years: "Year 1–2", packageInr: "₹5L–₹9L / yr", focus: "Feature pipelines + eval" },
      { level: "Mid", title: "ML Engineer", years: "Year 2–4", packageInr: "₹12L–₹22L / yr", focus: "Production models" },
      { level: "Senior", title: "Senior AI Engineer", years: "Year 4+", packageInr: "₹25L–₹45L+ / yr", focus: "System design + GenAI products" },
    ],
    howYouGetThere: [
      "Complete AI + ML courses with a public GitHub portfolio",
      "Ship one end-to-end ML demo (data → model → API)",
      "Target ML internships and Syncpedia partner openings",
      "Practice system design for ML and interview cases",
    ],
    jobKeywords: ["ai", "ml", "data", "intern", "engineer"],
  },
  {
    id: "data",
    title: "Data Analyst / Scientist",
    tagline: "Turn raw data into decisions leaders trust.",
    keywords: [
      "data analyst",
      "data analysis",
      "data science",
      "analytics",
      "power bi",
      "sql",
      "business analyst",
      "bi",
    ],
    courseSlugs: ["data-analysis", "data-science", "data-science-analytics", "business-analysis", "python-programming"],
    certifications: [
      "Syncpedia Data Analysis Certificate",
      "Power BI storytelling badge",
      "SQL + analytics capstone",
    ],
    dailyTasks: [
      "Write 3 SQL queries on a practice dataset",
      "Build or refine one chart in Power BI / Excel",
      "Document one insight in plain English",
      "Review one business KPI case",
    ],
    roles: [
      { level: "Intern", title: "Analytics Intern", years: "Year 0–1", packageInr: "₹8k–₹18k / mo", focus: "Reports + SQL basics" },
      { level: "Junior", title: "Junior Data Analyst", years: "Year 1–2", packageInr: "₹3.5L–₹7L / yr", focus: "Dashboards + stakeholder asks" },
      { level: "Mid", title: "Data Analyst / Scientist", years: "Year 2–4", packageInr: "₹8L–₹16L / yr", focus: "Predictive + experiments" },
      { level: "Senior", title: "Lead Analytics", years: "Year 4+", packageInr: "₹18L–₹30L+ / yr", focus: "Strategy + team leadership" },
    ],
    howYouGetThere: [
      "Finish data analysis + science tracks with a dashboard portfolio",
      "Publish 2 case studies with clear business outcomes",
      "Apply for analyst internships and Syncpedia seats",
      "Practice explaining insights to non-technical managers",
    ],
    jobKeywords: ["data", "analyst", "analytics", "intern", "hr"],
  },
  {
    id: "ui-ux",
    title: "UI / UX Designer",
    tagline: "Design products people understand and love.",
    keywords: ["ui", "ux", "ui/ux", "product design", "figma", "designer", "design", "graphic"],
    courseSlugs: ["ui-ux-design", "graphic-design"],
    certifications: [
      "Syncpedia UI/UX Design Certificate",
      "Figma prototype review badge",
      "Portfolio critique completion",
    ],
    dailyTasks: [
      "Redesign one screen from a real app",
      "30 minutes Figma component practice",
      "Write one usability observation",
      "Study one design system pattern",
    ],
    roles: [
      { level: "Intern", title: "Design Intern", years: "Year 0–1", packageInr: "₹8k–₹20k / mo", focus: "Wireframes + assets" },
      { level: "Junior", title: "Junior Product Designer", years: "Year 1–2", packageInr: "₹4L–₹7L / yr", focus: "Flows + UI polish" },
      { level: "Mid", title: "Product Designer", years: "Year 2–4", packageInr: "₹9L–₹18L / yr", focus: "Research to ship" },
      { level: "Senior", title: "Senior / Design Lead", years: "Year 4+", packageInr: "₹20L–₹40L+ / yr", focus: "Systems + mentoring" },
    ],
    howYouGetThere: [
      "Complete UI/UX + graphic design with 3 case studies",
      "Run usability tests on your own prototypes",
      "Apply to design internships with a sharp portfolio site",
      "Keep a weekly design critique habit",
    ],
    jobKeywords: ["design", "intern", "hr", "bda"],
  },
  {
    id: "cloud-devops",
    title: "Cloud / DevOps Engineer",
    tagline: "Automate delivery and run reliable cloud systems.",
    keywords: ["cloud", "devops", "aws", "kubernetes", "docker", "sre", "infrastructure"],
    courseSlugs: ["cloud-computing", "aws", "devops"],
    certifications: [
      "Syncpedia Cloud Computing Certificate",
      "AWS fundamentals path badge",
      "CI/CD pipeline project certificate",
    ],
    dailyTasks: [
      "Practice one AWS / cloud console lab",
      "Write or fix a Dockerfile",
      "Sketch one CI/CD pipeline step",
      "Read one reliability / monitoring note",
    ],
    roles: [
      { level: "Intern", title: "Cloud Intern", years: "Year 0–1", packageInr: "₹10k–₹22k / mo", focus: "Labs + tickets" },
      { level: "Junior", title: "Junior DevOps", years: "Year 1–2", packageInr: "₹5L–₹9L / yr", focus: "Pipelines + Docker" },
      { level: "Mid", title: "DevOps / Cloud Engineer", years: "Year 2–4", packageInr: "₹12L–₹22L / yr", focus: "K8s + IaC" },
      { level: "Senior", title: "Senior SRE / Cloud Lead", years: "Year 4+", packageInr: "₹25L–₹45L+ / yr", focus: "Platform + reliability" },
    ],
    howYouGetThere: [
      "Finish cloud + AWS + DevOps with a deployable project",
      "Document infra as code in a public repo",
      "Target cloud internships and Syncpedia tech seats",
      "Practice incident write-ups and system diagrams",
    ],
    jobKeywords: ["cloud", "devops", "intern", "engineer"],
  },
  {
    id: "cyber",
    title: "Cyber Security Specialist",
    tagline: "Find weaknesses before attackers do.",
    keywords: ["cyber", "security", "ethical hacking", "infosec", "penetration", "network security"],
    courseSlugs: ["cybersecurity-ethical-hacking-pro"],
    certifications: [
      "Syncpedia Cyber Security Certificate",
      "Ethical hacking lab badge",
      "Security fundamentals assessment",
    ],
    dailyTasks: [
      "Complete one security lab challenge",
      "Review one CVE / threat note",
      "Practice networking fundamentals 30 min",
      "Document one hardening checklist item",
    ],
    roles: [
      { level: "Intern", title: "Security Intern", years: "Year 0–1", packageInr: "₹8k–₹20k / mo", focus: "Monitoring + labs" },
      { level: "Junior", title: "Junior Security Analyst", years: "Year 1–2", packageInr: "₹4L–₹8L / yr", focus: "Alerts + audits" },
      { level: "Mid", title: "Security Engineer", years: "Year 2–4", packageInr: "₹10L–₹20L / yr", focus: "Pentest + hardening" },
      { level: "Senior", title: "Senior / Security Lead", years: "Year 4+", packageInr: "₹22L–₹40L+ / yr", focus: "Program + risk" },
    ],
    howYouGetThere: [
      "Complete cyber + ethical hacking with lab write-ups",
      "Build a small home lab and document findings",
      "Apply to security internships with proof of practice",
      "Stay current on threats with a weekly digest habit",
    ],
    jobKeywords: ["security", "cyber", "intern"],
  },
  {
    id: "digital-marketing",
    title: "Digital Marketing Professional",
    tagline: "Grow brands with content, ads, and measurable funnels.",
    keywords: ["digital marketing", "marketing", "seo", "social media", "growth", "performance marketing"],
    courseSlugs: ["digital-marketing", "graphic-design", "business-analysis"],
    certifications: [
      "Syncpedia Digital Marketing Certificate",
      "Campaign analytics badge",
      "Growth project completion",
    ],
    dailyTasks: [
      "Write one piece of short-form content",
      "Review one campaign metric dashboard",
      "Sketch one funnel improvement",
      "Study one competitor landing page",
    ],
    roles: [
      { level: "Intern", title: "Marketing Intern", years: "Year 0–1", packageInr: "₹8k–₹18k / mo", focus: "Content + reporting" },
      { level: "Junior", title: "Junior Growth Marketer", years: "Year 1–2", packageInr: "₹3.5L–₹6L / yr", focus: "Campaigns + SEO basics" },
      { level: "Mid", title: "Digital Marketing Manager", years: "Year 2–4", packageInr: "₹8L–₹15L / yr", focus: "Budget + channel mix" },
      { level: "Senior", title: "Growth Lead", years: "Year 4+", packageInr: "₹18L–₹30L+ / yr", focus: "Strategy + team" },
    ],
    howYouGetThere: [
      "Finish digital marketing with a live campaign case study",
      "Show before/after metrics in your portfolio",
      "Apply to Syncpedia BDA / growth roles and partner openings",
      "Practice storytelling with data every week",
    ],
    jobKeywords: ["bda", "marketing", "business", "hr", "intern"],
  },
  {
    id: "mobile",
    title: "Android / Mobile Developer",
    tagline: "Build apps people install and keep using.",
    keywords: ["android", "mobile", "kotlin", "app development", "flutter"],
    courseSlugs: ["android-development", "java-programming", "ui-ux-design"],
    certifications: [
      "Syncpedia Android Development Certificate",
      "Play Store publish checklist badge",
      "App architecture project review",
    ],
    dailyTasks: [
      "Build or polish one Android screen",
      "Practice Kotlin for 40 minutes",
      "Fix one bug or write one unit test",
      "Review one Material Design pattern",
    ],
    roles: [
      { level: "Intern", title: "Android Intern", years: "Year 0–1", packageInr: "₹8k–₹20k / mo", focus: "UI tickets" },
      { level: "Junior", title: "Junior Android Dev", years: "Year 1–2", packageInr: "₹4L–₹8L / yr", focus: "Features + APIs" },
      { level: "Mid", title: "Android Engineer", years: "Year 2–4", packageInr: "₹10L–₹18L / yr", focus: "Architecture" },
      { level: "Senior", title: "Senior Mobile Lead", years: "Year 4+", packageInr: "₹20L–₹35L+ / yr", focus: "Team + quality bar" },
    ],
    howYouGetThere: [
      "Ship one Play Store–ready app from the Syncpedia path",
      "Document architecture decisions in your README",
      "Apply to mobile internships with APK / demo video",
      "Practice interview coding in Kotlin weekly",
    ],
    jobKeywords: ["android", "mobile", "developer", "intern"],
  },
];

function scorePath(path: RoadmapPath, needle: string): number {
  const q = needle.toLowerCase().trim();
  if (!q) return 0;
  let score = 0;
  if (path.title.toLowerCase().includes(q)) score += 12;
  if (path.tagline.toLowerCase().includes(q)) score += 4;
  for (const kw of path.keywords) {
    if (q.includes(kw) || kw.includes(q)) score += 8;
    const parts = q.split(/\s+/);
    for (const p of parts) {
      if (p.length > 2 && (kw.includes(p) || p.includes(kw))) score += 3;
    }
  }
  return score;
}

export function matchRoadmapPath(query: string): RoadmapPath {
  const q = query.trim();
  if (!q) return ROADMAP_PATHS[0];
  let best = ROADMAP_PATHS[0];
  let bestScore = -1;
  for (const path of ROADMAP_PATHS) {
    const s = scorePath(path, q);
    if (s > bestScore) {
      bestScore = s;
      best = path;
    }
  }
  // Also try matching course titles directly
  if (bestScore < 3) {
    const courseHit = COURSES.find((c) => {
      const hay = `${c.title} ${c.field} ${c.topic} ${c.blurb}`.toLowerCase();
      return hay.includes(q.toLowerCase()) || q.toLowerCase().split(/\s+/).some((p) => p.length > 2 && hay.includes(p));
    });
    if (courseHit) {
      const bySlug = ROADMAP_PATHS.find((p) => p.courseSlugs.includes(courseHit.slug));
      if (bySlug) return bySlug;
    }
  }
  return best;
}

export function relatedJobsForPath(path: RoadmapPath, jobs: Job[] = JOBS): Job[] {
  const keys = path.jobKeywords.map((k) => k.toLowerCase());
  const scored = jobs.map((job) => {
    const hay = `${job.title} ${job.type} ${job.about} ${(job.highlights || []).join(" ")}`.toLowerCase();
    const score = keys.reduce((acc, k) => acc + (hay.includes(k) ? 2 : 0), 0);
    return { job, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const matched = scored.filter((s) => s.score > 0).map((s) => s.job);
  return (matched.length ? matched : jobs).slice(0, 4);
}

export function buildRoadmap(query: string, jobs: Job[] = JOBS): BuiltRoadmap {
  const path = matchRoadmapPath(query || "full stack");
  const courses = path.courseSlugs
    .map((slug) => COURSES.find((c) => c.slug === slug))
    .filter((c): c is Course => Boolean(c));
  return {
    query: query.trim() || path.title,
    path,
    courses,
    relatedJobs: relatedJobsForPath(path, jobs),
  };
}

export const ROADMAP_SUGGESTIONS = [
  "Full-stack developer",
  "AI / Machine learning",
  "Data analyst",
  "UI/UX design",
  "Cloud & DevOps",
  "Cyber security",
  "Digital marketing",
  "Android developer",
  "Backend developer",
  "Business analyst",
];
