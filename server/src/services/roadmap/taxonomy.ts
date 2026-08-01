/** Career roadmap taxonomy — source of truth for match + ladder APIs. */

import {
  contentForLevel,
  type DesignationDef,
  type MockTestDef,
  type VideoDef,
} from "./taxonomy-content.js";

export type SelfLevel = "beginner" | "some" | "advanced";

export type { DesignationDef, MockTestDef, VideoDef };

export type RoadmapTaskDef = {
  id: string;
  title: string;
  /** Skip recommending this task if student already purchased these courses */
  skipIfPurchasedSlugs?: string[];
};

export type RoadmapLevelDef = {
  id: string;
  title: string;
  order: number;
  description: string;
  jobTitles: string[];
  packageInr: string;
  designations: DesignationDef[];
  skills: string[];
  tasks: RoadmapTaskDef[];
  courseSlugs: string[];
  videos: VideoDef[];
  mockTest: MockTestDef;
};

export type RoadmapTrackDef = {
  id: string;
  title: string;
  tagline: string;
  keywords: string[];
  relatedTrackIds: string[];
  levels: RoadmapLevelDef[];
};

function yearsForOrder(order: number): string {
  if (order <= 1) return "0–1 yr";
  if (order === 2) return "1–2 yrs";
  if (order === 3) return "2–4 yrs";
  return "4+ yrs";
}

function L(
  id: string,
  title: string,
  order: number,
  description: string,
  jobTitles: string[],
  packageInr: string,
  skills: string[],
  tasks: RoadmapTaskDef[],
  courseSlugs: string[],
): RoadmapLevelDef {
  const pack = contentForLevel(id);
  const designations: DesignationDef[] = (jobTitles.length ? jobTitles : [title]).map((t, i) => ({
    title: t,
    packageInr,
    years: yearsForOrder(order + (i > 0 ? 0 : 0)),
  }));
  // Slight package hint variation for second designation when present
  if (designations.length > 1) {
    designations[1] = {
      ...designations[1]!,
      years: yearsForOrder(Math.min(4, order + 1)),
    };
  }
  return {
    id,
    title,
    order,
    description,
    jobTitles,
    packageInr,
    designations,
    skills,
    tasks,
    courseSlugs,
    videos: pack.videos,
    mockTest: pack.mockTest,
  };
}

export const ROADMAP_TRACKS: RoadmapTrackDef[] = [
  {
    id: "full-stack",
    title: "Full-Stack Developer",
    tagline: "Ship real products from UI to database.",
    keywords: ["full stack", "fullstack", "web developer", "mern", "react", "node", "javascript"],
    relatedTrackIds: ["frontend", "backend", "cloud-devops", "mobile"],
    levels: [
      L(
        "fs-foundations",
        "Foundations",
        1,
        "HTML, CSS, JS basics and Git — your first pages and repos.",
        ["Web Intern", "Junior Frontend Trainee"],
        "₹8k–₹18k / mo",
        ["HTML/CSS", "JavaScript basics", "Git/GitHub"],
        [
          { id: "fs-t1", title: "Build a responsive landing page" },
          { id: "fs-t2", title: "Complete JS fundamentals exercises" },
          { id: "fs-t3", title: "Push 5 commits to a public GitHub repo" },
        ],
        ["full-stack-web", "python-programming"],
      ),
      L(
        "fs-core",
        "Core Skills",
        2,
        "React + Node APIs + databases — own small features end-to-end.",
        ["Junior Full-Stack", "Associate Engineer"],
        "₹3.5L–₹6L / yr",
        ["React", "Node/Express", "SQL or MongoDB", "REST APIs"],
        [
          { id: "fs-t4", title: "Ship a CRUD app with auth", skipIfPurchasedSlugs: ["full-stack-web"] },
          { id: "fs-t5", title: "Write API tests for 3 endpoints" },
          { id: "fs-t6", title: "Solve 20 DSA problems", skipIfPurchasedSlugs: ["dsa-python"] },
        ],
        ["full-stack-web", "dsa-python"],
      ),
      L(
        "fs-advanced",
        "Advanced",
        3,
        "Architecture, performance, and mentoring juniors.",
        ["Full-Stack Engineer", "Product Engineer"],
        "₹8L–₹15L / yr",
        ["System design basics", "CI/CD", "Code reviews"],
        [
          { id: "fs-t7", title: "Deploy a production-ready app" },
          { id: "fs-t8", title: "Add CI pipeline (lint + test)", skipIfPurchasedSlugs: ["devops"] },
          { id: "fs-t9", title: "Document architecture decisions in a README" },
        ],
        ["devops", "full-stack-web"],
      ),
      L(
        "fs-jobready",
        "Job-ready",
        4,
        "Portfolio, interviews, and conversion-ready internships.",
        ["Senior Engineer track", "Lead Engineer (later)"],
        "₹18L–₹35L+ / yr",
        ["Interview prep", "Portfolio polish", "System design"],
        [
          { id: "fs-t10", title: "Publish 2 live portfolio projects" },
          { id: "fs-t11", title: "Complete 5 mock interviews" },
          { id: "fs-t12", title: "Apply to 10 roles with tailored resumes" },
        ],
        ["full-stack-web", "dsa-python"],
      ),
    ],
  },
  {
    id: "frontend",
    title: "Frontend Developer",
    tagline: "Craft fast, accessible interfaces users love.",
    keywords: ["frontend", "front end", "react", "ui", "css", "javascript"],
    relatedTrackIds: ["full-stack", "ui-ux", "mobile"],
    levels: [
      L("fe-1", "Foundations", 1, "Semantic HTML, modern CSS, JS DOM.", ["UI Intern"], "₹8k–₹16k / mo", ["HTML", "CSS", "JS"], [{ id: "fe-t1", title: "Clone 2 product landing pages" }], ["full-stack-web", "ui-ux-design"]),
      L("fe-2", "Core Skills", 2, "React components, state, routing.", ["Junior Frontend"], "₹3.5L–₹6L / yr", ["React", "TypeScript basics"], [{ id: "fe-t2", title: "Build a multi-page React app" }], ["full-stack-web"]),
      L("fe-3", "Advanced", 3, "Performance, a11y, design systems.", ["Frontend Engineer"], "₹8L–₹14L / yr", ["Performance", "a11y"], [{ id: "fe-t3", title: "Ship a design-system component set" }], ["ui-ux-design", "full-stack-web"]),
      L("fe-4", "Job-ready", 4, "Portfolio + interview loops.", ["Senior Frontend"], "₹16L–₹30L+ / yr", ["Interviews"], [{ id: "fe-t4", title: "Publish a polished portfolio site" }], ["full-stack-web"]),
    ],
  },
  {
    id: "backend",
    title: "Backend Developer",
    tagline: "APIs, data, and reliable services.",
    keywords: ["backend", "api", "node", "java", "python", "server"],
    relatedTrackIds: ["full-stack", "cloud-devops"],
    levels: [
      L("be-1", "Foundations", 1, "Language + HTTP + SQL basics.", ["Backend Intern"], "₹10k–₹20k / mo", ["Python or Java", "SQL"], [{ id: "be-t1", title: "Build a REST API with CRUD" }], ["python-programming", "java-programming"]),
      L("be-2", "Core Skills", 2, "Auth, databases, caching.", ["Junior Backend"], "₹4L–₹7L / yr", ["Auth", "DB design"], [{ id: "be-t2", title: "Add JWT auth + role checks" }], ["full-stack-web", "python-programming"]),
      L("be-3", "Advanced", 3, "Scaling, queues, observability.", ["Backend Engineer"], "₹10L–₹18L / yr", ["Caching", "Queues"], [{ id: "be-t3", title: "Add logging + health checks" }], ["devops", "cloud-computing"]),
      L("be-4", "Job-ready", 4, "System design + interviews.", ["Senior Backend"], "₹20L–₹40L+ / yr", ["System design"], [{ id: "be-t4", title: "Write 3 system-design case notes" }], ["dsa-python"]),
    ],
  },
  {
    id: "ai-ml",
    title: "AI / ML Engineer",
    tagline: "Build models that learn and ship to production.",
    keywords: ["ai", "ml", "machine learning", "deep learning", "genai", "llm", "data scientist"],
    relatedTrackIds: ["data", "full-stack"],
    levels: [
      L("ai-1", "Foundations", 1, "Python + math intuition for ML.", ["ML Intern"], "₹10k–₹25k / mo", ["Python", "NumPy"], [{ id: "ai-t1", title: "Complete Python + NumPy labs" }], ["python-programming", "machine-learning"]),
      L("ai-2", "Core Skills", 2, "Supervised models + evaluation.", ["Junior ML Engineer"], "₹5L–₹9L / yr", ["scikit-learn", "Metrics"], [{ id: "ai-t2", title: "Train and evaluate 3 baseline models" }], ["machine-learning", "data-science"]),
      L("ai-3", "Advanced", 3, "Pipelines, deployment, GenAI apps.", ["ML Engineer"], "₹12L–₹22L / yr", ["Pipelines", "APIs"], [{ id: "ai-t3", title: "Deploy a model behind an API" }], ["artificial-intelligence", "machine-learning"]),
      L("ai-4", "Job-ready", 4, "Portfolio + ML system design.", ["Senior AI Engineer"], "₹25L–₹45L+ / yr", ["GenAI products"], [{ id: "ai-t4", title: "Ship one end-to-end GenAI demo" }], ["artificial-intelligence"]),
    ],
  },
  {
    id: "data",
    title: "Data Analyst / Scientist",
    tagline: "Turn raw data into decisions leaders trust.",
    keywords: ["data analyst", "data science", "analytics", "power bi", "sql", "bi"],
    relatedTrackIds: ["ai-ml", "business"],
    levels: [
      L("da-1", "Foundations", 1, "Spreadsheets, SQL, clean data.", ["Analytics Intern"], "₹8k–₹18k / mo", ["SQL", "Excel"], [{ id: "da-t1", title: "Write 20 SQL practice queries" }], ["data-analysis", "python-programming"]),
      L("da-2", "Core Skills", 2, "Dashboards and storytelling.", ["Junior Data Analyst"], "₹3.5L–₹7L / yr", ["Power BI", "Python"], [{ id: "da-t2", title: "Publish one Power BI dashboard" }], ["data-analysis", "data-science"]),
      L("da-3", "Advanced", 3, "Experiments and predictive basics.", ["Data Analyst"], "₹8L–₹16L / yr", ["Stats", "ML basics"], [{ id: "da-t3", title: "Run an A/B style case study" }], ["data-science-analytics"]),
      L("da-4", "Job-ready", 4, "Stakeholder communication.", ["Lead Analytics"], "₹18L–₹30L+ / yr", ["Storytelling"], [{ id: "da-t4", title: "Present 2 insight case studies" }], ["business-analysis", "data-analysis"]),
    ],
  },
  {
    id: "ui-ux",
    title: "UI / UX Designer",
    tagline: "Design products people understand and love.",
    keywords: ["ui", "ux", "figma", "product design", "designer"],
    relatedTrackIds: ["frontend", "digital-marketing"],
    levels: [
      L("ux-1", "Foundations", 1, "Research basics and wireframes.", ["Design Intern"], "₹8k–₹20k / mo", ["Wireframes", "Personas"], [{ id: "ux-t1", title: "Wireframe a 5-screen flow" }], ["ui-ux-design"]),
      L("ux-2", "Core Skills", 2, "Figma UI and prototypes.", ["Junior Designer"], "₹4L–₹7L / yr", ["Figma", "Prototyping"], [{ id: "ux-t2", title: "Ship a clickable Figma prototype" }], ["ui-ux-design", "graphic-design"]),
      L("ux-3", "Advanced", 3, "Design systems and testing.", ["Product Designer"], "₹9L–₹18L / yr", ["Design systems"], [{ id: "ux-t3", title: "Run one usability test" }], ["ui-ux-design"]),
      L("ux-4", "Job-ready", 4, "Case-study portfolio.", ["Senior Designer"], "₹20L–₹40L+ / yr", ["Portfolio"], [{ id: "ux-t4", title: "Publish 3 case studies" }], ["ui-ux-design", "graphic-design"]),
    ],
  },
  {
    id: "cloud-devops",
    title: "Cloud / DevOps Engineer",
    tagline: "Automate delivery and run reliable cloud systems.",
    keywords: ["cloud", "devops", "aws", "docker", "kubernetes", "sre"],
    relatedTrackIds: ["backend", "full-stack", "cyber"],
    levels: [
      L("cd-1", "Foundations", 1, "Linux, Git, cloud basics.", ["Cloud Intern"], "₹10k–₹22k / mo", ["Linux", "Git"], [{ id: "cd-t1", title: "Complete a cloud console lab" }], ["cloud-computing", "aws"]),
      L("cd-2", "Core Skills", 2, "Docker + CI pipelines.", ["Junior DevOps"], "₹5L–₹9L / yr", ["Docker", "CI/CD"], [{ id: "cd-t2", title: "Containerize and deploy an app" }], ["devops", "aws"]),
      L("cd-3", "Advanced", 3, "K8s and IaC.", ["DevOps Engineer"], "₹12L–₹22L / yr", ["Kubernetes", "IaC"], [{ id: "cd-t3", title: "Write a basic K8s deploy manifest" }], ["devops", "cloud-computing"]),
      L("cd-4", "Job-ready", 4, "Reliability practices.", ["SRE / Cloud Lead"], "₹25L–₹45L+ / yr", ["Monitoring"], [{ id: "cd-t4", title: "Write an incident postmortem template" }], ["devops"]),
    ],
  },
  {
    id: "cyber",
    title: "Cyber Security Specialist",
    tagline: "Find weaknesses before attackers do.",
    keywords: ["cyber", "security", "ethical hacking", "infosec", "pentest"],
    relatedTrackIds: ["cloud-devops", "backend"],
    levels: [
      L("cy-1", "Foundations", 1, "Networking + security basics.", ["Security Intern"], "₹8k–₹20k / mo", ["Networking"], [{ id: "cy-t1", title: "Complete one beginner security lab" }], ["cyber-security"]),
      L("cy-2", "Core Skills", 2, "Threats, hardening, tools.", ["Junior Analyst"], "₹4L–₹8L / yr", ["Hardening"], [{ id: "cy-t2", title: "Document a hardening checklist" }], ["cyber-security", "ethical-hacking"]),
      L("cy-3", "Advanced", 3, "Pentest labs and reporting.", ["Security Engineer"], "₹10L–₹20L / yr", ["Pentest"], [{ id: "cy-t3", title: "Write a sample vuln report" }], ["ethical-hacking"]),
      L("cy-4", "Job-ready", 4, "Risk + interview prep.", ["Security Lead"], "₹22L–₹40L+ / yr", ["Risk"], [{ id: "cy-t4", title: "Prepare a security portfolio write-up" }], ["cyber-security"]),
    ],
  },
  {
    id: "digital-marketing",
    title: "Digital Marketing Professional",
    tagline: "Grow brands with content, ads, and funnels.",
    keywords: ["digital marketing", "seo", "social media", "growth", "marketing"],
    relatedTrackIds: ["ui-ux", "business"],
    levels: [
      L("dm-1", "Foundations", 1, "Channels and content basics.", ["Marketing Intern"], "₹8k–₹18k / mo", ["Content"], [{ id: "dm-t1", title: "Write 7 days of short-form content" }], ["digital-marketing"]),
      L("dm-2", "Core Skills", 2, "Campaigns and analytics.", ["Junior Marketer"], "₹3.5L–₹6L / yr", ["Ads", "SEO"], [{ id: "dm-t2", title: "Run a small campaign case study" }], ["digital-marketing", "graphic-design"]),
      L("dm-3", "Advanced", 3, "Funnel ownership.", ["Marketing Manager"], "₹8L–₹15L / yr", ["Funnels"], [{ id: "dm-t3", title: "Map a full acquisition funnel" }], ["digital-marketing", "business-analysis"]),
      L("dm-4", "Job-ready", 4, "Strategy + leadership.", ["Growth Lead"], "₹18L–₹30L+ / yr", ["Strategy"], [{ id: "dm-t4", title: "Present a growth plan with metrics" }], ["digital-marketing"]),
    ],
  },
  {
    id: "mobile",
    title: "Android / Mobile Developer",
    tagline: "Build apps people install and keep using.",
    keywords: ["android", "mobile", "kotlin", "app development", "flutter"],
    relatedTrackIds: ["full-stack", "frontend", "ui-ux"],
    levels: [
      L("mo-1", "Foundations", 1, "Kotlin/Java + Android UI.", ["Android Intern"], "₹8k–₹20k / mo", ["Kotlin"], [{ id: "mo-t1", title: "Build a 3-screen Android app" }], ["android-development", "java-programming"]),
      L("mo-2", "Core Skills", 2, "APIs, storage, navigation.", ["Junior Android"], "₹4L–₹8L / yr", ["APIs"], [{ id: "mo-t2", title: "Connect an app to a REST API" }], ["android-development"]),
      L("mo-3", "Advanced", 3, "Architecture and Play Store.", ["Android Engineer"], "₹10L–₹18L / yr", ["MVVM"], [{ id: "mo-t3", title: "Prepare a Play Store listing draft" }], ["android-development", "ui-ux-design"]),
      L("mo-4", "Job-ready", 4, "Demo video + interviews.", ["Senior Mobile"], "₹20L–₹35L+ / yr", ["Interviews"], [{ id: "mo-t4", title: "Record a 2-minute app demo" }], ["android-development"]),
    ],
  },
  {
    id: "business",
    title: "Business Analyst",
    tagline: "Bridge business needs and tech delivery.",
    keywords: ["business analyst", "ba", "requirements", "product analyst"],
    relatedTrackIds: ["data", "digital-marketing", "full-stack"],
    levels: [
      L("ba-1", "Foundations", 1, "Requirements and process maps.", ["BA Intern"], "₹8k–₹18k / mo", ["BRD basics"], [{ id: "ba-t1", title: "Write a sample BRD for one feature" }], ["business-analysis"]),
      L("ba-2", "Core Skills", 2, "Stakeholders and user stories.", ["Junior BA"], "₹3.5L–₹6L / yr", ["User stories"], [{ id: "ba-t2", title: "Create 10 user stories with ACs" }], ["business-analysis", "data-analysis"]),
      L("ba-3", "Advanced", 3, "Metrics and delivery.", ["Business Analyst"], "₹8L–₹14L / yr", ["KPIs"], [{ id: "ba-t3", title: "Define KPIs for a product area" }], ["business-analysis", "project-management"]),
      L("ba-4", "Job-ready", 4, "Case interviews.", ["Senior BA"], "₹16L–₹28L+ / yr", ["Cases"], [{ id: "ba-t4", title: "Practice 3 BA interview cases" }], ["business-analysis"]),
    ],
  },
];

export function getTrack(id: string): RoadmapTrackDef | undefined {
  return ROADMAP_TRACKS.find((t) => t.id === id);
}

export function getLevel(trackId: string, levelId: string): RoadmapLevelDef | undefined {
  return getTrack(trackId)?.levels.find((l) => l.id === levelId);
}

/** Public mock payload — answers stripped for students. */
export function publicMockTest(level: RoadmapLevelDef) {
  const m = level.mockTest;
  return {
    id: m.id,
    title: m.title,
    passScore: m.passScore,
    questionCount: m.questions.length,
    questions: m.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      options: q.options,
    })),
  };
}

export function gradeMockTest(
  level: RoadmapLevelDef,
  answers: { questionId: string; selectedIndex: number }[],
): { score: number; passed: boolean; correctCount: number; total: number } {
  const map = new Map(answers.map((a) => [a.questionId, a.selectedIndex]));
  let correctCount = 0;
  for (const q of level.mockTest.questions) {
    if (map.get(q.id) === q.correctIndex) correctCount += 1;
  }
  const total = level.mockTest.questions.length || 1;
  const score = Math.round((correctCount / total) * 100);
  return {
    score,
    passed: score >= level.mockTest.passScore,
    correctCount,
    total,
  };
}

export function listTracksSummary() {
  return ROADMAP_TRACKS.map((t) => ({
    id: t.id,
    title: t.title,
    tagline: t.tagline,
    keywords: t.keywords,
    relatedTrackIds: t.relatedTrackIds,
  }));
}

export const ROADMAP_CHAT_SUGGESTIONS = [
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
