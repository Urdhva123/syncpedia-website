/** Curated videos + mock MCQs keyed by level id. Applied onto taxonomy levels. */

export type DesignationDef = {
  title: string;
  packageInr: string;
  years?: string;
};

export type VideoDef = {
  id: string;
  title: string;
  youtubeId: string;
  minutes?: number;
};

export type MockQuestionDef = {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
};

export type MockTestDef = {
  id: string;
  title: string;
  passScore: number;
  questions: MockQuestionDef[];
};

function v(id: string, title: string, youtubeId: string, minutes?: number): VideoDef {
  return { id, title, youtubeId, minutes };
}

function q(id: string, prompt: string, options: string[], correctIndex: number): MockQuestionDef {
  return { id, prompt, options, correctIndex };
}

function mock(
  id: string,
  title: string,
  questions: MockQuestionDef[],
  passScore = 70,
): MockTestDef {
  return { id, title, passScore, questions };
}

/** Shared starter videos used across foundations-style levels. */
const VID = {
  html: v("vid-html", "HTML & CSS crash course", "mU6anWqZJcc", 90),
  js: v("vid-js", "JavaScript fundamentals", "W6NZfCO5SIk", 180),
  git: v("vid-git", "Git & GitHub for beginners", "RGOj5yH7evk", 60),
  react: v("vid-react", "React in one video", "bMknfKXIFA8", 120),
  node: v("vid-node", "Node.js crash course", "fBNz5xF-Kx4", 90),
  sql: v("vid-sql", "SQL for beginners", "HXV3zeQKqGY", 180),
  python: v("vid-py", "Python for beginners", "rfscVS0vtbw", 240),
  ml: v("vid-ml", "Machine learning basics", "GwIo3gNZIjE", 90),
  figma: v("vid-figma", "Figma UI design basics", "FTFaQWZBqQ8", 60),
  docker: v("vid-docker", "Docker tutorial", "fqMOX6JJhGo", 120),
  aws: v("vid-aws", "AWS cloud essentials", "ulprqHHWlng", 90),
  cyber: v("vid-cyber", "Cyber security intro", "inWWhr5tnEA", 60),
  seo: v("vid-seo", "SEO & digital marketing basics", "xsVTqzrgm1o", 45),
  android: v("vid-android", "Android Kotlin starter", "F9UC9DY-vIU", 120),
  ba: v("vid-ba", "Business analysis basics", "QY8dJh1y-8g", 40),
  system: v("vid-sys", "System design primer", "UzLMhqg3_Wc", 60),
  dsa: v("vid-dsa", "DSA interview warm-up", "8hly31xKli0", 90),
  powerbi: v("vid-pbi", "Power BI for beginners", "AGrl-H87pRU", 90),
};

function mcqBasics(prefix: string, topic: string): MockTestDef {
  return mock(`${prefix}-mock`, `${topic} — foundations mock`, [
    q(`${prefix}-q1`, `Which practice helps most when starting ${topic}?`, [
      "Skipping fundamentals",
      "Building small projects while learning",
      "Only watching videos forever",
      "Avoiding Git",
    ], 1),
    q(`${prefix}-q2`, "What is a good first portfolio habit?", [
      "Hide all code",
      "Push work to GitHub with clear READMEs",
      "Never document anything",
      "Copy without understanding",
    ], 1),
    q(`${prefix}-q3`, "How should you measure progress weekly?", [
      "Only by salary offers",
      "By completed tasks, projects, and mock scores",
      "By social media likes",
      "By course count alone",
    ], 1),
    q(`${prefix}-q4`, "What should you do when stuck for more than 30 minutes?", [
      "Give up the career track",
      "Rubber-duck the problem, search docs, then ask with context",
      "Delete the project",
      "Change tracks immediately",
    ], 1),
  ]);
}

function mcqCore(prefix: string, topic: string): MockTestDef {
  return mock(`${prefix}-mock`, `${topic} — core skills mock`, [
    q(`${prefix}-q1`, `In ${topic}, what matters most for shipping features?`, [
      "Perfect theory before any code",
      "End-to-end working increments with tests",
      "Ignoring requirements",
      "Avoiding feedback",
    ], 1),
    q(`${prefix}-q2`, "Why write automated tests?", [
      "They slow teams down forever",
      "They catch regressions and document expected behavior",
      "They replace product design",
      "They are only for seniors",
    ], 1),
    q(`${prefix}-q3`, "Best way to learn APIs?", [
      "Memorize status codes only",
      "Build a small CRUD service and call it from a client",
      "Skip HTTP entirely",
      "Use only screenshots",
    ], 1),
    q(`${prefix}-q4`, "When is a Syncpedia course most useful on this rung?", [
      "Instead of practice",
      "To close skill gaps while you ship ladder tasks",
      "Only after getting hired",
      "Never",
    ], 1),
  ]);
}

function mcqAdvanced(prefix: string, topic: string): MockTestDef {
  return mock(`${prefix}-mock`, `${topic} — advanced mock`, [
    q(`${prefix}-q1`, "What does production readiness usually include?", [
      "Only UI polish",
      "Deploy, monitoring, docs, and rollback thinking",
      "Skipping security",
      "Hard-coding secrets",
    ], 1),
    q(`${prefix}-q2`, "Why document architecture decisions?", [
      "To fill space",
      "So teammates can understand trade-offs later",
      "Because recruiters never read",
      "It replaces interviews",
    ], 1),
    q(`${prefix}-q3`, "A strong mentor habit is:", [
      "Hoarding knowledge",
      "Reviewing code kindly with clear suggestions",
      "Rewriting everything alone",
      "Avoiding juniors",
    ], 1),
    q(`${prefix}-q4`, "Performance work should start with:", [
      "Random micro-optimizations",
      "Measuring bottlenecks with data",
      "Rewriting the stack immediately",
      "Removing all tests",
    ], 1),
  ]);
}

function mcqJob(prefix: string, topic: string): MockTestDef {
  return mock(`${prefix}-mock`, `${topic} — job-ready mock`, [
    q(`${prefix}-q1`, "A hireable portfolio should show:", [
      "Only course certificates",
      "Live demos, problem statements, and your contribution",
      "Private repos only",
      "Unrelated screenshots",
    ], 1),
    q(`${prefix}-q2`, "Best prep for interviews is:", [
      "Avoid mock interviews",
      "Practice explaining projects + fundamentals out loud",
      "Memorize one script",
      "Skip DSA entirely always",
    ], 1),
    q(`${prefix}-q3`, "When applying to Syncpedia or other roles:", [
      "Send one generic resume everywhere",
      "Tailor highlights to the job description",
      "Hide your GitHub",
      "Ignore package expectations",
    ], 1),
    q(`${prefix}-q4`, "After a rejection you should:", [
      "Stop learning",
      "Note gaps, improve projects, apply again",
      "Argue with recruiters",
      "Delete your profile",
    ], 1),
  ]);
}

export type LevelContentPack = {
  videos: VideoDef[];
  mockTest: MockTestDef;
};

/** Content packs keyed by taxonomy level id. */
export const LEVEL_CONTENT: Record<string, LevelContentPack> = {
  "fs-foundations": { videos: [VID.html, VID.js, VID.git], mockTest: mcqBasics("fs1", "Full-stack foundations") },
  "fs-core": { videos: [VID.react, VID.node, VID.sql], mockTest: mcqCore("fs2", "Full-stack core") },
  "fs-advanced": { videos: [VID.docker, VID.system, VID.git], mockTest: mcqAdvanced("fs3", "Full-stack advanced") },
  "fs-jobready": { videos: [VID.dsa, VID.system], mockTest: mcqJob("fs4", "Full-stack job-ready") },

  "fe-1": { videos: [VID.html, VID.js], mockTest: mcqBasics("fe1", "Frontend foundations") },
  "fe-2": { videos: [VID.react, VID.js], mockTest: mcqCore("fe2", "Frontend core") },
  "fe-3": { videos: [VID.react, VID.figma], mockTest: mcqAdvanced("fe3", "Frontend advanced") },
  "fe-4": { videos: [VID.dsa, VID.react], mockTest: mcqJob("fe4", "Frontend job-ready") },

  "be-1": { videos: [VID.python, VID.sql], mockTest: mcqBasics("be1", "Backend foundations") },
  "be-2": { videos: [VID.node, VID.sql], mockTest: mcqCore("be2", "Backend core") },
  "be-3": { videos: [VID.docker, VID.aws], mockTest: mcqAdvanced("be3", "Backend advanced") },
  "be-4": { videos: [VID.system, VID.dsa], mockTest: mcqJob("be4", "Backend job-ready") },

  "ai-1": { videos: [VID.python, VID.ml], mockTest: mcqBasics("ai1", "AI/ML foundations") },
  "ai-2": { videos: [VID.ml, VID.python], mockTest: mcqCore("ai2", "AI/ML core") },
  "ai-3": { videos: [VID.ml, VID.node], mockTest: mcqAdvanced("ai3", "AI/ML advanced") },
  "ai-4": { videos: [VID.ml, VID.system], mockTest: mcqJob("ai4", "AI/ML job-ready") },

  "da-1": { videos: [VID.sql, VID.python], mockTest: mcqBasics("da1", "Data foundations") },
  "da-2": { videos: [VID.powerbi, VID.sql], mockTest: mcqCore("da2", "Data core") },
  "da-3": { videos: [VID.ml, VID.powerbi], mockTest: mcqAdvanced("da3", "Data advanced") },
  "da-4": { videos: [VID.powerbi, VID.ba], mockTest: mcqJob("da4", "Data job-ready") },

  "ux-1": { videos: [VID.figma], mockTest: mcqBasics("ux1", "UI/UX foundations") },
  "ux-2": { videos: [VID.figma, VID.html], mockTest: mcqCore("ux2", "UI/UX core") },
  "ux-3": { videos: [VID.figma], mockTest: mcqAdvanced("ux3", "UI/UX advanced") },
  "ux-4": { videos: [VID.figma, VID.ba], mockTest: mcqJob("ux4", "UI/UX job-ready") },

  "cd-1": { videos: [VID.git, VID.aws], mockTest: mcqBasics("cd1", "Cloud foundations") },
  "cd-2": { videos: [VID.docker, VID.git], mockTest: mcqCore("cd2", "Cloud/DevOps core") },
  "cd-3": { videos: [VID.docker, VID.aws], mockTest: mcqAdvanced("cd3", "Cloud advanced") },
  "cd-4": { videos: [VID.aws, VID.system], mockTest: mcqJob("cd4", "Cloud job-ready") },

  "cy-1": { videos: [VID.cyber], mockTest: mcqBasics("cy1", "Cyber foundations") },
  "cy-2": { videos: [VID.cyber, VID.git], mockTest: mcqCore("cy2", "Cyber core") },
  "cy-3": { videos: [VID.cyber], mockTest: mcqAdvanced("cy3", "Cyber advanced") },
  "cy-4": { videos: [VID.cyber, VID.ba], mockTest: mcqJob("cy4", "Cyber job-ready") },

  "dm-1": { videos: [VID.seo], mockTest: mcqBasics("dm1", "Marketing foundations") },
  "dm-2": { videos: [VID.seo, VID.figma], mockTest: mcqCore("dm2", "Marketing core") },
  "dm-3": { videos: [VID.seo, VID.ba], mockTest: mcqAdvanced("dm3", "Marketing advanced") },
  "dm-4": { videos: [VID.seo, VID.ba], mockTest: mcqJob("dm4", "Marketing job-ready") },

  "mo-1": { videos: [VID.android, VID.git], mockTest: mcqBasics("mo1", "Android foundations") },
  "mo-2": { videos: [VID.android, VID.node], mockTest: mcqCore("mo2", "Android core") },
  "mo-3": { videos: [VID.android, VID.figma], mockTest: mcqAdvanced("mo3", "Android advanced") },
  "mo-4": { videos: [VID.android, VID.dsa], mockTest: mcqJob("mo4", "Android job-ready") },

  "ba-1": { videos: [VID.ba], mockTest: mcqBasics("ba1", "BA foundations") },
  "ba-2": { videos: [VID.ba, VID.sql], mockTest: mcqCore("ba2", "BA core") },
  "ba-3": { videos: [VID.ba, VID.powerbi], mockTest: mcqAdvanced("ba3", "BA advanced") },
  "ba-4": { videos: [VID.ba, VID.system], mockTest: mcqJob("ba4", "BA job-ready") },
};

export function contentForLevel(levelId: string): LevelContentPack {
  const pack = LEVEL_CONTENT[levelId];
  if (pack) return pack;
  return {
    videos: [VID.git],
    mockTest: mcqBasics(levelId, "Career"),
  };
}
